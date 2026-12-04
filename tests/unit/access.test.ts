import { bootstrapOwner } from '../../scripts/bootstrap'
import { describe, expect, it, vi } from 'vitest'
import type { CollectionBeforeOperationHook, Payload, PayloadRequest } from 'payload'
import {
  can,
  canChangeGrants,
  canPublish,
  grantsChanged,
  publicationDecision,
  type Principal,
} from '../../src/platform/permissions'
import { protectPublication, publishedRead, resolvePrincipal } from '../../src/cms/access'
import { roles, users } from '../../src/cms/accounts'
import { auditChanges, auditLog } from '../../src/cms/audit'
import { enquiries, publicMedia } from '../../src/cms/content'
import { validRichLinks } from '../../src/cms/fields'

const editor: Principal = { id: 4, owner: false, permissions: new Set(['content.edit']) }
const publisher: Principal = { ...editor, permissions: new Set(['content.edit', 'content.publish']) }
const owner: Principal = { ...editor, owner: true, permissions: new Set() }

describe('publication policy', () => {
  it('limits editors to draft writes, including updates that omit status', () => {
    expect(publicationDecision(editor, { draft: true })).toBe('draft')
    expect(publicationDecision(editor, { status: 'draft' })).toBe('draft')
    expect(publicationDecision(editor, {})).toBe('deny')
    expect(publicationDecision(editor, { draft: true, status: 'published' })).toBe('deny')
    expect(publicationDecision(editor, { status: 'draft', publicationOperation: true })).toBe('deny')
  })
  it('requires both writing and publishing grants or owner status', () => {
    expect(canPublish(null)).toBe(false)
    expect(canPublish({ ...editor, permissions: new Set(['content.publish']) })).toBe(false)
    expect(publicationDecision(publisher, { status: 'published' })).toBe('allow')
    expect(publicationDecision(owner, {})).toBe('allow')
    expect(can(publisher, 'enquiries.read')).toBe(false)
  })
})

function mockRequest(
  opts: {
    authenticated?: boolean
    owner?: boolean
    grants?: string[]
    api?: string
    context?: object
    empty?: boolean
  } = {},
) {
  const account = { id: 4, owner: !!opts.owner, roles: [8] }
  const db = {
    findOne: vi.fn(async () => (opts.empty ? null : account)),
    find: vi.fn(async () => ({ docs: [{ permissions: opts.grants ?? [] }] })),
    sessions: { 10: { db: { execute: vi.fn(async () => undefined) } } },
  }
  const req = {
    user: opts.authenticated
      ? { id: 4, collection: 'users', owner: true, roles: [{ permissions: ['content.publish'] }] }
      : null,
    payload: { db },
    context: opts.context ?? {},
    payloadAPI: opts.api ?? 'REST',
    transactionID: 10,
  } as unknown as PayloadRequest
  return { req, db, account }
}
async function runHook(
  hook: CollectionBeforeOperationHook,
  req: PayloadRequest,
  operation: string,
  args: object,
  overrideAccess = false,
) {
  return hook({
    req,
    operation,
    args,
    overrideAccess,
    context: req.context,
  } as Parameters<CollectionBeforeOperationHook>[0])
}

describe('Payload request-bound access', () => {
  it('resolves stored grants even when auth claims contain higher privileges; revoked roles take effect', async () => {
    const { req, db } = mockRequest({ authenticated: true, grants: ['content.edit'] })
    expect(await resolvePrincipal(req)).toEqual(editor)
    expect(db.find).toHaveBeenCalledWith(expect.objectContaining({ where: { id: { in: [8] } } }))
    db.find.mockResolvedValueOnce({ docs: [] })
    expect(can(await resolvePrincipal(req), 'content.edit')).toBe(false)
  })
  it('limits anonymous reads to current published documents including explicit draft queries', async () => {
    const { req } = mockRequest()
    expect(await publishedRead({ req })).toEqual({ _status: { equals: 'published' } })
    const args = { draft: true }
    await runHook(protectPublication, req, 'read', args)
    expect(args.draft).toBe(false)
  })
  it('preserves production copy on an explicit draft edit; blocks implicit writes and version restore', async () => {
    const { req } = mockRequest({ authenticated: true, grants: ['content.edit'] })
    const args = { draft: false, data: { _status: 'draft' } }
    await runHook(protectPublication, req, 'update', args)
    expect(args.draft).toBe(true)
    await expect(
      runHook(protectPublication, req, 'update', { data: { title: 'Changed' } }),
    ).rejects.toMatchObject({ status: 403 })
    await expect(runHook(protectPublication, req, 'restoreVersion', {})).rejects.toMatchObject({
      status: 403,
    })
  })
  it('honours an explicit seed override only on a trusted Local API call', async () => {
    const args = { data: { _status: 'published' } }
    const remote = mockRequest({ context: { seedContent: true } })
    await expect(runHook(protectPublication, remote.req, 'create', args, true)).rejects.toMatchObject({
      status: 403,
    })
    const local = mockRequest({ api: 'local', context: { seedContent: true } })
    await expect(runHook(protectPublication, local.req, 'create', args, false)).rejects.toMatchObject({
      status: 403,
    })
    await runHook(protectPublication, local.req, 'create', args, true)
  })
})

const guardUsers = users.hooks!.beforeOperation![0]
describe('protected accounts', () => {
  it('rejects public registration even when Payload overrides collection access', async () => {
    const { req } = mockRequest({ empty: true, context: { bootstrapOwner: true } })
    await expect(
      runHook(guardUsers, req, 'create', { data: { owner: true } }, true),
    ).rejects.toMatchObject({ status: 403 })
  })
  it('allows initial owner creation exactly once in a locked Local API transaction', async () => {
    const { req, db, account } = mockRequest({
      empty: true,
      api: 'local',
      context: { bootstrapOwner: true },
    })
    const args = { data: { owner: true } }
    await runHook(guardUsers, req, 'create', args, true)
    expect(db.sessions[10].db.execute).toHaveBeenCalledOnce()
    db.findOne.mockResolvedValueOnce(account)
    await expect(runHook(guardUsers, req, 'create', args, true)).rejects.toMatchObject({ status: 403 })
  })
  it('rejects owner and role escalation, own-grant changes and deletion of the remaining owner', async () => {
    const ordinary = mockRequest({ authenticated: true }).req
    for (const data of [{ owner: true }, { roles: [9] }]) {
      await expect(runHook(guardUsers, ordinary, 'update', { id: 4, data })).rejects.toMatchObject({
        status: 403,
      })
    }
    const administrator = mockRequest({ authenticated: true, owner: true }).req
    await expect(
      runHook(guardUsers, administrator, 'update', { id: 4, data: { owner: false } }),
    ).rejects.toMatchObject({ status: 403 })
    await expect(runHook(guardUsers, administrator, 'delete', { id: 4 })).rejects.toMatchObject({
      status: 403,
    })
    await runHook(guardUsers, administrator, 'update', { id: 5, data: { roles: [9] } })
    expect(canChangeGrants(owner, '4')).toBe(false)
    expect(grantsChanged({ owner: false, roles: [9, { id: 8 }] }, { roles: ['8', 9] })).toBe(false)
  })
})

it('rejects unsafe links throughout nested Lexical content', () => {
  const withLink = (url: string) => ({
    root: { children: [{ type: 'paragraph', children: [{ type: 'link', fields: { url } }] }] },
  })
  expect(validRichLinks(withLink('/contact'))).toBe(true)
  expect(validRichLinks(withLink('javascript:void(0)'))).toBe(false)
})

describe('separation of public and staff data', () => {
  it('allows public media reads and denies private reads, direct submissions and audit mutations', async () => {
    const { req } = mockRequest()
    expect(await publicMedia.access!.read!({ req })).toBe(true)
    for (const collection of [users, roles, enquiries, auditLog]) {
      expect(await collection.access!.read!({ req })).toBe(false)
    }
    expect(await enquiries.access!.create!({ req })).toBe(false)
    const admin = mockRequest({ authenticated: true, owner: true }).req
    for (const operation of ['create', 'update', 'delete'] as const) {
      expect(await auditLog.access![operation]!({ req: admin })).toBe(false)
    }
  })
  it('records only metadata for an enquiry in the same Payload request', async () => {
    const { req } = mockRequest({ authenticated: true })
    const create = vi.fn()
    req.payload.create = create
    const afterChange = auditChanges.afterChange![0]
    await afterChange({
      req,
      operation: 'create',
      collection: { slug: 'enquiries' },
      doc: { id: 41, name: 'Example Test', email: 'example@example.test', message: 'Private message' },
    } as Parameters<typeof afterChange>[0])
    expect(create).toHaveBeenCalledWith({
      req,
      overrideAccess: true,
      depth: 0,
      collection: 'audit-log',
      data: {
        action: 'create',
        collection: 'enquiries',
        documentId: '41',
        actor: '4',
        timestamp: expect.any(String),
      },
    })
  })
})

describe('operator bootstrap', () => {
  function fakePayload(total: number, matching: boolean) {
    const create = vi.fn()
    const count = vi.fn(async () => ({ totalDocs: total }))
    const find = vi.fn(async () => ({ docs: matching ? [{ owner: true }] : [] }))
    return { payload: { create, count, find } as unknown as Payload, create, count, find }
  }
  it('uses trusted provisioning only on an empty database', async () => {
    const { payload, create } = fakePayload(0, false)
    await expect(
      bootstrapOwner(payload, ' OWNER@EXAMPLE.TEST ', 'test fixture credential'),
    ).resolves.toBe('created')
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        collection: 'users',
        overrideAccess: true,
        context: { bootstrapOwner: true },
        data: expect.objectContaining({ email: 'owner@example.test', owner: true }),
      }),
    )
  })
  it('avoids resetting credentials for existing owners and refuses an occupied database', async () => {
    const matching = fakePayload(2, true)
    await expect(bootstrapOwner(matching.payload, 'owner@example.test', 'changed-input')).resolves.toBe(
      'already-exists',
    )
    expect(matching.create).not.toHaveBeenCalled()
    const occupied = fakePayload(1, false)
    await expect(
      bootstrapOwner(occupied.payload, 'other@example.test', 'test fixture credential'),
    ).rejects.toThrow('Accounts already exist')
    expect(occupied.create).not.toHaveBeenCalled()
  })
  it('recognizes a concurrent successful bootstrap of the same address', async () => {
    const same = fakePayload(1, true)
    same.count.mockResolvedValueOnce({ totalDocs: 0 })
    same.create.mockRejectedValueOnce(new Error('Concurrent write'))
    await expect(
      bootstrapOwner(same.payload, 'owner@example.test', 'test fixture credential'),
    ).resolves.toBe('already-exists')
  })
})

it('checks password length on account creation, changes and resets, while preserving unrelated edits', async () => {
  const guard = users.hooks!.beforeOperation![1]
  const { req } = mockRequest({ authenticated: true })
  for (const operation of ['create', 'update', 'resetPassword']) {
    for (const password of ['too short', 'a'.repeat(129), ' '.repeat(40), '💡'.repeat(6)]) {
      await expect(runHook(guard, req, operation, { data: { password } })).rejects.toMatchObject({
        status: 400,
      })
    }
    await runHook(guard, req, operation, { data: { password: '💡'.repeat(12) } })
  }
  await runHook(guard, req, 'update', { data: { name: 'Updated profile', password: '' } })
  await runHook(guard, req, 'update', { data: { name: 'Updated profile' } })
})
