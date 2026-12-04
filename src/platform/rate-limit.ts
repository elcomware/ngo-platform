import { createHmac } from 'node:crypto'
import { isIP } from 'node:net'
import { sql } from '@payloadcms/db-postgres'
import type { Payload } from 'payload'

// Private SQL table: no REST/GraphQL endpoint and no raw email or IP retention.
// Every counter update is atomic across app instances. PostgreSQL downtime fails closed.
export async function allowEnquiry(payload: Payload, email: string, headers: Headers): Promise<boolean> {
  const digest = (value: string) => createHmac('sha256', process.env.PAYLOAD_SECRET!).update(value).digest('hex')
  const counters = [
    { key: digest(`email:${email}`), seconds: 1800, cap: 5 },
  ]
  // Enable only when the ingress strips client-supplied values and sets this header itself.
  const trustedHeader = process.env.TRUSTED_CLIENT_IP_HEADER
  if (trustedHeader && ['cf-connecting-ip', 'x-real-ip'].includes(trustedHeader)) {
    const ip = headers.get(trustedHeader)?.trim()
    if (ip && isIP(ip)) counters.unshift({ key: digest(`ip:${ip}`), seconds: 600, cap: 15 })
  }
  // A sender already over their own quota cannot consume the whole site's quota.
  counters.push({ key: 'enquiries-global', seconds: 600, cap: 120 })
  for (const counter of counters) {
    const result = await payload.db.drizzle.execute(sql`
      INSERT INTO ngo_request_limits (key, window_start, requests)
      VALUES (${counter.key}, now(), 1)
      ON CONFLICT (key) DO UPDATE SET
        requests = CASE WHEN ngo_request_limits.window_start < now() - (${counter.seconds} * interval '1 second')
          THEN 1 ELSE LEAST(ngo_request_limits.requests + 1, ${counter.cap + 1}) END,
        window_start = CASE WHEN ngo_request_limits.window_start < now() - (${counter.seconds} * interval '1 second')
          THEN now() ELSE ngo_request_limits.window_start END
      RETURNING requests
    `)
    if (Number(result.rows[0]?.requests) > counter.cap) return false
  }
  await payload.db.drizzle.execute(sql`DELETE FROM ngo_request_limits WHERE window_start < now() - interval '2 days'`)
  return true
}
