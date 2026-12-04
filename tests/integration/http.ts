import 'dotenv/config'
import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import { pathToFileURL } from 'node:url'
import { getPayload, type Payload, type Where } from 'payload'
import type { User } from '../../src/payload-types'

type Transport = (request: Request) => Promise<Response>
const send: Transport = (request) => fetch(request)

/** Exercise HTTP routing, validation and the durable limiter against the same test database as Payload. */
export async function verifyPublicForms(
  baseURL: string,
  payload: Payload,
  transport: Transport = send,
) {
  const email = `form-${randomUUID()}@example.test`
  const origin = new URL(payload.config.serverURL).origin
  const input = {
    name: 'Form integration',
    email,
    message: 'A fictional integration enquiry.',
    kind: 'contact',
    consent: true,
    website: '',
  }
  const post = (body: string, headers: Record<string, string> = {}, path = '/api/contact') =>
    transport(
      new Request(new URL(path, baseURL), {
        method: 'POST',
        redirect: 'manual',
        headers: { 'content-type': 'application/json', origin, ...headers },
        body,
      }),
    )
  const submit = (values: object = {}) => post(JSON.stringify({ ...input, ...values }))
  const where = { email: { equals: email } }
  try {
    assert.equal(
      (await post(JSON.stringify(input), { origin: 'https://external.example.test' })).status,
      403,
      'cross-origin submission',
    )
    assert.equal((await post(JSON.stringify(input), { origin: '' })).status, 403, 'missing origin')
    assert.equal(
      (await post('', { 'content-type': 'text/plain' })).status,
      415,
      'unsupported content type',
    )
    assert.equal((await post('{')).status, 400, 'malformed JSON')
    assert.equal(
      (await post(JSON.stringify({ ...input, message: 'x'.repeat(17_000) }))).status,
      413,
      'body limit',
    )
    for (const bad of [
      { consent: false },
      { email: 'invalid' },
      { kind: 'other' },
      { website: 'filled' },
      { message: 'short' },
    ]) {
      assert.equal((await submit(bad)).status, 400, 'invalid form input')
    }
    const direct = await post(JSON.stringify(input), {}, '/api/enquiries')
    assert.ok([401, 403].includes(direct.status), 'direct public enquiry creation is denied')
    assert.equal(
      (await payload.count({ collection: 'enquiries', where, overrideAccess: true })).totalDocs,
      0,
      'rejections create no enquiry',
    )
    for (const kind of ['contact', 'volunteer', 'newsletter']) {
      const response = await submit({
        kind,
        email: email.toUpperCase(),
        ...(kind === 'newsletter' ? { message: '' } : {}),
      })
      assert.equal(response.status, 201, `accepted ${kind} enquiry`)
      assert.equal((await response.json()).ok, true)
      assert.match(response.headers.get('cache-control') ?? '', /no-store/)
    }
    // Two slots remain for this canonical address. Parallel writes must consume them once each.
    const responses = await Promise.all([submit(), submit(), submit()])
    assert.deepEqual(responses.map((r) => r.status).sort(), [201, 201, 429])
    const limited = responses.find((r) => r.status === 429)!
    assert.ok(
      Number(limited.headers.get('retry-after')) > 0,
      'rate-limited client receives a retry interval',
    )
    const saved = await payload.find({
      collection: 'enquiries',
      where,
      overrideAccess: true,
      depth: 0,
      limit: 10,
    })
    assert.equal(saved.totalDocs, 5)
    assert.deepEqual([...new Set(saved.docs.map((doc) => doc.kind))].sort(), [
      'contact',
      'newsletter',
      'volunteer',
    ])
    assert.ok(
      saved.docs.every(
        (doc) => doc.email === email && doc.consent === true && doc.message && doc.name === input.name,
      ),
    )
    const visible = await transport(new Request(new URL(`/api/enquiries/${saved.docs[0].id}`, baseURL)))
    assert.ok([401, 403, 404].includes(visible.status), 'public visitors cannot read a stored enquiry')
  } finally {
    await payload.delete({ collection: 'enquiries', where, overrideAccess: true })
  }
}

/** Payload's built-in session rotation should preserve the acting browser and revoke its peer. */
export async function verifyPasswordSessions(
  baseURL: string,
  payload: Payload,
  owner: User,
  transport: Transport = send,
) {
  const email = `sessions-${randomUUID()}@example.test`
  const password = randomBytes(32).toString('hex')
  const nextPassword = randomBytes(32).toString('hex')
  const asOwner = { user: owner, overrideAccess: false, depth: 0 } as const
  const user = await payload.create({
    collection: 'users',
    ...asOwner,
    data: { name: 'Session integration', email, password },
  })
  const request = (path: string, method: string, body?: object, token?: string) =>
    transport(
      new Request(new URL(`/api/users${path}`, baseURL), {
        method,
        redirect: 'manual',
        headers: {
          'content-type': 'application/json',
          origin: payload.config.serverURL,
          ...(token ? { authorization: `Bearer ${token}` } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      }),
    )
  const login = async () => {
    const result = await request('/login', 'POST', { email, password })
    assert.equal(result.status, 200, 'fixture login')
    const data = await result.json()
    assert.ok(typeof data.token === 'string' && data.token.length > 0, 'session token issued')
    return data.token as string
  }
  const me = async (token: string) => {
    const result = await request('/me', 'GET', undefined, token)
    assert.equal(result.status, 200)
    return (await result.json()).user?.id ?? null
  }
  try {
    const first = await login()
    const second = await login()
    assert.equal(await me(first), user.id)
    assert.equal(await me(second), user.id)
    const rejected = await request(`/${user.id}`, 'PATCH', { password: 'short' }, first)
    assert.equal(rejected.status, 400, 'reject short replacement password')
    const changed = await request(`/${user.id}`, 'PATCH', { password: nextPassword }, first)
    assert.equal(changed.status, 200, 'authorised password change')
    assert.equal(await me(first), user.id, 'initiating session remains active')
    assert.equal(await me(second), null, 'earlier peer session revoked')
    const old = await request('/login', 'POST', { email, password })
    assert.equal(old.status, 401, 'old password cannot start a new session')
    const fresh = await request('/login', 'POST', { email, password: nextPassword })
    assert.equal(fresh.status, 200, 'replacement password starts a session')
    const freshToken = (await fresh.json()).token
    assert.ok(typeof freshToken === 'string' && freshToken.length > 0)
    const resetToken = await payload.forgotPassword({
      collection: 'users',
      data: { email },
      disableEmail: true,
    })
    assert.ok(
      typeof resetToken === 'string' && resetToken.length > 0,
      'disposable reset token issued locally',
    )
    const resetEvent: Where = {
      and: [
        { collection: { equals: 'users' } },
        { action: { equals: 'password-reset' } },
        { documentId: { equals: String(user.id) } },
      ],
    }
    const invalidReset = await request('/reset-password', 'POST', {
      token: resetToken,
      password: 'short',
    })
    assert.equal(invalidReset.status, 400, 'invalid replacement rejected before reset completes')
    assert.equal(
      (await payload.count({ collection: 'audit-log', where: resetEvent, overrideAccess: true }))
        .totalDocs,
      0,
      'rejected reset has no completion event',
    )
    const reset = await request('/reset-password', 'POST', {
      token: resetToken,
      password: randomBytes(32).toString('hex'),
    })
    assert.equal(reset.status, 200, 'valid reset completes')
    assert.equal(await me(first), null, 'password reset revokes the previous acting session')
    assert.equal(await me(freshToken), null, 'password reset revokes the other active session')
    const resetSession = (await reset.json()).token
    assert.ok(typeof resetSession === 'string' && resetSession.length > 0)
    assert.equal(await me(resetSession), user.id, 'password reset issues an active session')
    const events = await payload.find({
      collection: 'audit-log',
      where: resetEvent,
      overrideAccess: true,
      depth: 0,
      limit: 2,
    })
    assert.equal(events.totalDocs, 1, 'one recovery event targets the affected account')
    const event = events.docs[0]
    assert.deepEqual(
      Object.keys(event).sort(),
      ['action', 'actor', 'collection', 'documentId', 'id', 'timestamp'],
      'audit event contains only metadata fields',
    )
    assert.equal(
      event.actor,
      String(user.id),
      'Payload authenticated the recovered account before recording completion',
    )
    assert.ok(Number.isFinite(Date.parse(event.timestamp)), 'completion timestamp is recorded')
  } finally {
    await payload.delete({ collection: 'users', id: user.id, ...asOwner })
  }
}

async function main() {
  const base = process.env.INTEGRATION_BASE_URL
  if (!base) throw new Error('Set INTEGRATION_BASE_URL to the running test deployment.')
  const { default: config } = await import('../../src/payload.config')
  const payload = await getPayload({ config })
  try {
    const owner = (
      await payload.find({
        collection: 'users',
        where: { owner: { equals: true } },
        limit: 1,
        depth: 0,
        overrideAccess: true,
      })
    ).docs[0]
    assert.ok(owner, 'the test deployment must have a bootstrapped owner')
    await verifyPublicForms(base, payload)
    console.log('PASS public form HTTP validation, persistence, privacy and concurrent throttling')
    await verifyPasswordSessions(base, payload, owner)
    console.log('PASS password change and session revocation over HTTP')
  } finally {
    await payload.destroy()
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    // Assertion text names the failed check. Avoid printing transport/driver objects or session tokens.
    console.error(
      error instanceof assert.AssertionError
        ? `HTTP integration failed: ${error.message}`
        : 'HTTP integration failed. Check the test server and database configuration.',
    )
    process.exitCode = 1
  })
}
