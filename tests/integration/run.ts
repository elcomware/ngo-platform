import 'dotenv/config'
import assert, { AssertionError } from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import type { PostgresAdapter } from '@payloadcms/db-postgres'
import {
  APIError,
  Forbidden,
  getPayload,
  handleEndpoints,
  NotFound,
  type Payload,
  type Where,
} from 'payload'
import { loadPageWorkspace, parsePageFilters } from '../../src/admin/pages-model'
import type { Branding } from '../../src/payload-types'
import { verifyPasswordSessions, verifyPublicForms } from './http'

class IntegrationFailure extends Error {}

const prefix = `integration-${randomUUID()}`
const editorEmail = `${prefix}-editor@example.test`
const editorPassword = randomBytes(32).toString('hex')
const draftSlug = `${prefix}-draft`
const publicSlug = `${prefix}-public`

function describeFailure(error: unknown): string {
  if (error instanceof APIError) return `Payload returned status ${error.status}`
  if (error instanceof AssertionError) {
    if (typeof error.actual === 'number' && typeof error.expected === 'number') {
      return `expected ${error.expected}, received ${error.actual}`
    }
    return 'assertion failed'
  }
  return 'unexpected error'
}

async function check<T>(name: string, operation: () => Promise<T>): Promise<T> {
  try {
    const result = await operation()
    console.log(`PASS ${name}`)
    return result
  } catch (error) {
    throw new IntegrationFailure(`${name} (${describeFailure(error)})`)
  }
}

function rest(payload: Payload, path: string, data?: object, token?: string) {
  const headers = new Headers({ Origin: payload.config.serverURL })
  if (data) headers.set('Content-Type', 'application/json')
  if (token) headers.set('Authorization', `Bearer ${token}`)
  return handleEndpoints({
    config: payload.config,
    request: new Request(`${payload.config.serverURL}${payload.config.routes.api}${path}`, {
      method: data ? 'POST' : 'GET',
      headers,
      body: data ? JSON.stringify(data) : undefined,
    }),
  })
}

async function checkEmptyInstallation(payload: Payload) {
  await check('a migrated installation has no default accounts', async () => {
    assert.equal((await payload.count({ collection: 'users', overrideAccess: true })).totalDocs, 0)
  })
  await check('the public first-register endpoint cannot bootstrap an owner', async () => {
    const response = await rest(payload, '/users/first-register', {
      name: 'Synthetic first-register request',
      email: editorEmail,
      password: editorPassword,
      owner: true,
    })
    assert.equal(response.status, 403)
    assert.equal((await payload.count({ collection: 'users', overrideAccess: true })).totalDocs, 0)
  })
}

async function checkBootstrappedInstallation(payload: Payload) {
  const owner = await check('an explicitly provisioned owner exists', async () => {
    const email = process.env.BOOTSTRAP_EMAIL?.trim().toLowerCase()
    const where: Where = { owner: { equals: true }, ...(email ? { email: { equals: email } } : {}) }
    const result = await payload.find({ collection: 'users', overrideAccess: true, depth: 0, where, limit: 1 })
    assert.ok(result.docs[0]?.owner)
    return result.docs[0]
  })
  const asOwner = { user: owner, overrideAccess: false, depth: 0 } as const
  const publicAccess = { overrideAccess: false, depth: 0 } as const
  const fixtureUsers: number[] = []
  let originalBranding: Pick<Branding, 'preset' | 'primaryColor'> | undefined
  const knownPages = { slug: { in: [draftSlug, publicSlug] } }
  const accountDetails = { name: 'Synthetic editor', email: editorEmail, password: editorPassword }
  const enquiryDetails = {
    name: 'Synthetic correspondent',
    email: `${prefix}-enquiry@example.test`,
    message: 'Synthetic private message',
    kind: 'contact',
    consent: true,
  } as const

  try {
    await check('anonymous account creation is forbidden', async () => {
      assert.equal((await rest(payload, '/users', { ...accountDetails, owner: true })).status, 403)
    })
    const role = await check('the owner creates a least-privilege editor role', async () => {
      return payload.create({
        ...asOwner, collection: 'roles',
        data: { name: 'Synthetic editor role', slug: `${prefix}-editor`, permissions: ['content.edit'] },
      })
    })
    const editor = await check('the owner assigns a role to a named editor', async () => {
      const user = await payload.create({
        ...asOwner, collection: 'users', data: { ...accountDetails, roles: [role.id] },
      })
      fixtureUsers.push(user.id)
      assert.equal(Boolean(user.owner), false)
      assert.deepEqual(user.roles, [role.id])
      return user
    })
    const asEditor = { user: editor, overrideAccess: false, depth: 0 } as const
    const token = await check('the editor authenticates with its own credentials', async () => {
      const result = await payload.login({ collection: 'users', data: { email: editorEmail, password: editorPassword } })
      assert.ok(result.token)
      return result.token
    })

    await check('CiviCRM gateway rejects anonymous and ungranted editor access', async () => {
      const { GET: getConstituents } = await import('../../src/app/api/integrations/civicrm/route')
      const base = payload.config.serverURL + '/api/integrations/civicrm'
      const anonymous = await getConstituents(new Request(base + '?resource=status'))
      assert.equal(anonymous.status, 403)
      const withoutGrant = await getConstituents(new Request(base + '?resource=contacts', {
        headers: { Authorization: 'Bearer ' + token },
      }))
      assert.equal(withoutGrant.status, 403)
      const withoutInspectGrant = await getConstituents(new Request(base + '?resource=status', {
        headers: { Authorization: 'Bearer ' + token },
      }))
      assert.equal(withoutInspectGrant.status, 403)
    })

    const draft = await check('the editor saves and reads a draft', async () => {
      const page = await payload.create({
        ...asEditor, collection: 'pages', draft: true,
        data: { slug: draftSlug, title: 'Synthetic draft', _status: 'draft' },
      })
      const visible = await payload.findByID({ ...asEditor, collection: 'pages', id: page.id, draft: true })
      assert.equal(visible._status, 'draft')
      return page
    })
    const published = await check('the owner can create a published page', async () => {
      return payload.create({
        ...asOwner, collection: 'pages',
        data: { slug: publicSlug, title: 'Synthetic published title', _status: 'published' },
      })
    })
    await check('anonymous Local API filters out draft-only content', async () => {
      const result = await payload.find({ ...publicAccess, collection: 'pages', where: knownPages, draft: true })
      assert.deepEqual(result.docs.map(({ id }) => id), [published.id])
      await assert.rejects(
        payload.findByID({ ...publicAccess, collection: 'pages', id: draft.id, draft: true }),
        NotFound,
      )
    })
    await check('anonymous REST draft=true normalises to published reads', async () => {
      const query = new URLSearchParams({ draft: 'true', 'where[slug][equals]': draftSlug })
      const response = await rest(payload, `/pages?${query}`)
      assert.equal(response.status, 200)
      assert.equal((await response.json()).totalDocs, 0)
      assert.equal((await rest(payload, `/pages/${draft.id}?draft=true`)).status, 404)
    })
    await check('the editor cannot publish by setting status or omitting the draft flag', async () => {
      await assert.rejects(payload.update({
        ...asEditor, collection: 'pages', id: draft.id, draft: true, data: { _status: 'published' },
      }), Forbidden)
      await assert.rejects(payload.update({
        ...asEditor, collection: 'pages', id: draft.id, data: { title: 'Implicit publication attempt' },
      }), Forbidden)
    })
    await check('an unpublished edit leaves the existing public title intact', async () => {
      await payload.update({
        ...asEditor, collection: 'pages', id: published.id, draft: true,
        data: { title: 'Synthetic replacement draft', _status: 'draft' },
      })
      const response = await rest(payload, `/pages/${published.id}?draft=true`)
      assert.equal(response.status, 200)
      assert.equal((await response.json()).title, published.title)
      const preview = await payload.findByID({ ...asEditor, collection: 'pages', id: published.id, draft: true })
      assert.equal(preview.title, 'Synthetic replacement draft')
    })

    await check('page workspace shows live copies separately from drafts and protects its data', async () => {
      const all = await loadPageWorkspace(payload, editor, parsePageFilters({ q: prefix }))
      assert.equal(all.totalDocs, 2)
      const pending = all.rows.find(row => row.id === published.id)
      assert.equal(pending?.state, 'changed')
      assert.equal(pending?.liveSlug, publicSlug)
      assert.equal(all.rows.find(row => row.id === draft.id)?.state, 'draft')
      const drafts = await loadPageWorkspace(payload, editor, parsePageFilters({ q: prefix, stage: 'draft' }))
      assert.equal(drafts.totalDocs, 2)
      const liveLatest = await loadPageWorkspace(payload, editor, parsePageFilters({ q: prefix, stage: 'published' }))
      assert.equal(liveLatest.totalDocs, 0)
      await assert.rejects(loadPageWorkspace(payload, null, parsePageFilters({ q: prefix })), Forbidden)
    })

    await check('an editor cannot change their own owner status or role grants', async () => {
      await assert.rejects(payload.update({
        ...asEditor, collection: 'users', id: editor.id, data: { owner: true },
      }), Forbidden)
      await assert.rejects(payload.update({
        ...asEditor, collection: 'users', id: editor.id, data: { roles: [] },
      }), Forbidden)
      const current = await payload.findByID({ ...asOwner, collection: 'users', id: editor.id })
      assert.equal(Boolean(current.owner), false)
      assert.deepEqual(current.roles, [role.id])
    })
    await check('an editor cannot delete an account or update role permissions', async () => {
      await assert.rejects(payload.delete({ ...asEditor, collection: 'users', id: editor.id }), Forbidden)
      await assert.rejects(payload.update({
        ...asEditor, collection: 'roles', id: role.id, data: { permissions: ['content.publish'] },
      }), Forbidden)
    })

    const enquiry = await check('enquiries reject direct anonymous creation and private reads', async () => {
      assert.equal((await rest(payload, '/enquiries', enquiryDetails)).status, 403)
      const privateEnquiry = await payload.create({ collection: 'enquiries', overrideAccess: true, data: enquiryDetails })
      assert.equal((await rest(payload, `/enquiries/${privateEnquiry.id}`)).status, 403)
      assert.equal((await rest(payload, `/enquiries/${privateEnquiry.id}`, undefined, token)).status, 403)
      assert.equal((await payload.findByID({ ...asOwner, collection: 'enquiries', id: privateEnquiry.id })).id, privateEnquiry.id)
      return privateEnquiry
    })
    await check('audit events are private and contain metadata for the editor action', async () => {
      assert.equal((await rest(payload, '/audit-log')).status, 403)
      assert.equal((await rest(payload, '/audit-log', undefined, token)).status, 403)
      const audit = await payload.find({
        ...asOwner, collection: 'audit-log',
        where: { and: [
          { collection: { equals: 'pages' } }, { documentId: { equals: String(draft.id) } },
          { action: { equals: 'create' } },
        ] },
      })
      assert.equal(audit.totalDocs, 1)
      assert.equal(audit.docs[0].actor, String(editor.id))
      assert.ok(Number.isFinite(Date.parse(audit.docs[0].timestamp)))
      assert.equal(JSON.stringify(audit.docs[0]).includes(draft.title), false)
      await assert.rejects(payload.delete({ ...asOwner, collection: 'audit-log', id: audit.docs[0].id }), Forbidden)
    })

    const branding = await check('an editor without the branding grant cannot write the global', async () => {
      const current = await payload.findGlobal({ ...asOwner, slug: 'branding' })
      originalBranding = { preset: current.preset, primaryColor: current.primaryColor ?? null }
      assert.equal((await rest(payload, '/globals/branding', { preset: 'ocean' }, token)).status, 403)
      return current
    })
    await check('a grant change applies to the existing REST session on its next request', async () => {
      await payload.update({
        ...asOwner, collection: 'roles', id: role.id,
        data: { permissions: ['content.edit', 'content.publish', 'branding.manage', 'enquiries.read'] },
      })
      assert.equal((await rest(payload, `/enquiries/${enquiry.id}`, undefined, token)).status, 200)
      await payload.update({ ...asEditor, collection: 'pages', id: draft.id, data: { _status: 'published' } })
      assert.equal((await rest(payload, `/pages/${draft.id}`)).status, 200)
    })
    await check('branding validation rejects unsafe values and valid updates are public', async () => {
      const invalid = await rest(payload, '/globals/branding', { primaryColor: 'not-a-hex-colour' }, token)
      assert.equal(invalid.status, 400)
      const unchanged = await payload.findGlobal({ ...publicAccess, slug: 'branding' })
      assert.equal(unchanged.primaryColor, branding.primaryColor)
      const preset = branding.preset === 'ocean' ? 'earth' : 'ocean'
      try {
        assert.equal((await rest(payload, '/globals/branding', { preset }, token)).status, 200)
        assert.equal((await payload.findGlobal({ ...publicAccess, slug: 'branding' })).preset, preset)
      } finally {
        await payload.updateGlobal({ ...asEditor, slug: 'branding', data: { preset: branding.preset } })
      }
    })
    await check('revoking a grant applies without a new login', async () => {
      await payload.update({ ...asOwner, collection: 'roles', id: role.id, data: { permissions: ['content.edit'] } })
      assert.equal((await rest(payload, `/enquiries/${enquiry.id}`, undefined, token)).status, 403)
      assert.equal((await rest(payload, '/globals/branding', { preset: 'ocean' }, token)).status, 403)
    })

    await check('concurrent owner changes leave a protected owner in the tested pair', async () => {
      const first = await payload.create({
        ...asOwner, collection: 'users', data: {
          ...accountDetails, email: `${prefix}-owner-a@example.test`, name: 'Synthetic owner A', owner: true,
        },
      })
      fixtureUsers.push(first.id)
      const second = await payload.create({
        ...asOwner, collection: 'users', data: {
          ...accountDetails, email: `${prefix}-owner-b@example.test`, name: 'Synthetic owner B', owner: true,
        },
      })
      fixtureUsers.push(second.id)
      await assert.rejects(payload.update({
        ...asOwner, user: first, collection: 'users', id: first.id, data: { owner: false },
      }), Forbidden)
      const outcomes = await Promise.allSettled([
        payload.update({ ...asOwner, user: first, collection: 'users', id: second.id, data: { owner: false } }),
        payload.delete({ ...asOwner, user: second, collection: 'users', id: first.id }),
      ])
      assert.equal(outcomes.filter((outcome) => outcome.status === 'fulfilled').length, 1)
      assert.ok(outcomes.some((outcome) => outcome.status === 'rejected' && outcome.reason instanceof Forbidden))
      const owners = await payload.count({ ...asOwner, collection: 'users', where: {
        and: [{ id: { in: [first.id, second.id] } }, { owner: { equals: true } }],
      } })
      assert.equal(owners.totalDocs, 1)
    })

    const { POST: postContact } = await import('../../src/app/api/contact/route')
    const transport = (request: Request) => new URL(request.url).pathname === '/api/contact'
      ? postContact(request)
      : handleEndpoints({ config: payload.config, request })
    await check('public form route validates requests, persists enquiries and applies the concurrent limit', () =>
      verifyPublicForms(payload.config.serverURL, payload, transport),
    )
    await check('password change and recovery enforce policy and revoke peer sessions', () =>
      verifyPasswordSessions(payload.config.serverURL, payload, owner, transport),
    )
  } finally {
    await check('integration fixtures can be removed without touching the bootstrap owner', async () => {
      if (originalBranding) {
        const current = await payload.findGlobal({ ...asOwner, slug: 'branding' })
        if (current.preset !== originalBranding.preset || (current.primaryColor ?? null) !== originalBranding.primaryColor) {
          await payload.updateGlobal({ ...asOwner, slug: 'branding', data: originalBranding })
        }
      }
      const fixtures = [
        { collection: 'pages', where: knownPages },
        { collection: 'enquiries', where: { email: { equals: enquiryDetails.email } } },
        { collection: 'users', where: { email: { in: [
          editorEmail, `${prefix}-owner-a@example.test`, `${prefix}-owner-b@example.test`,
        ] } } },
        { collection: 'roles', where: { slug: { equals: `${prefix}-editor` } } },
      ] as const
      const auditScope: Where[] = []
      for (const { collection, where } of fixtures) {
        const result = await payload.find({ ...asOwner, collection, where, pagination: false })
        for (const doc of result.docs) {
          if (collection === 'users') fixtureUsers.push(doc.id)
          auditScope.push({ and: [
            { collection: { equals: collection } }, { documentId: { equals: String(doc.id) } },
          ] })
          await payload.delete({ ...asOwner, collection, id: doc.id })
        }
      }
      // A competing owner may already have removed a synthetic user.
      if (fixtureUsers.length) {
        const userIDs = [...new Set(fixtureUsers)].map(String)
        auditScope.push({ actor: { in: userIDs } }, { and: [
          { collection: { equals: 'users' } }, { documentId: { in: userIDs } },
        ] })
      }
      if (auditScope.length) {
        await payload.delete({ collection: 'audit-log', overrideAccess: true, where: { or: auditScope } })
      }
      assert.equal((await payload.findByID({ ...asOwner, collection: 'users', id: owner.id })).owner, true)
    }).catch((error: unknown) => {
      const detail = error instanceof IntegrationFailure ? error.message : describeFailure(error)
      console.error(`Integration cleanup failed. ${detail}. Fixture prefix ${prefix}.`)
      process.exitCode = 1
    })
  }
}

async function main() {
  if (process.env.PAYLOAD_DROP_DATABASE === 'true') {
    throw new IntegrationFailure('Integration tests require PAYLOAD_DROP_DATABASE to be disabled.')
  }
  const { default: configPromise } = await import('../../src/payload.config')
  const config = await configPromise
  config.logger = { options: { level: 'silent' } } as typeof config.logger
  const payload = await getPayload({ config })
  const { pool } = payload.db as typeof payload.db & Pick<PostgresAdapter, 'pool'>
  try {
    if (process.env.INTEGRATION_EXPECT_EMPTY === 'true') await checkEmptyInstallation(payload)
    else await checkBootstrappedInstallation(payload)
  } finally {
    await payload.destroy()
    if (!pool.ending) await pool.end()
  }
}

main().catch((error: unknown) => {
  const detail = error instanceof IntegrationFailure ? error.message : describeFailure(error)
  console.error(`Integration check failed. ${detail}.`)
  process.exitCode = 1
})
