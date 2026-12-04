import config from '@payload-config'
import { createLocalReq, getPayload } from 'payload'
import { resolvePrincipal } from '@/cms/access'
import { can } from '@/platform/permissions'
import { constituentResources, boundedPage, type ConstituentResource } from '@/integrations/contracts'
import { getCiviCRMProvider, getCiviCRMStatus } from '@/integrations/registry'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const headers = {
  'Cache-Control': 'private, no-store, max-age=0',
  Vary: 'Cookie',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
}
const respond = (value: object, status = 200) => Response.json(value, { status, headers })

/**
 * Restricted JSON endpoint for staff. The external CRM remains the system of record.
 * Never accept external destinations, credentials, fields, entities or actions from clients.
 */
export async function GET(request: Request): Promise<Response> {
  const url = new URL(request.url)
  const resource = url.searchParams.get('resource') || 'status'
  if (resource !== 'status' && !constituentResources.some(value => value === resource))
    return respond({ error: 'Unsupported resource.' }, 400)

  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: request.headers })
  const localReq = await createLocalReq({ user: user ?? undefined }, payload)
  const principal = await resolvePrincipal(localReq)
  const permission = resource === 'status' ? 'integrations.inspect' : 'constituents.read'
  if (!can(principal, permission)) return respond({ error: 'Access denied.' }, 403)

  if (resource === 'status') {
    const status = getCiviCRMStatus()
    if (url.searchParams.get('check') !== 'true') return respond(status)
    const provider = getCiviCRMProvider()
    if (!provider) return respond({ ...status, connection: 'not-configured' }, 503)
    try {
      await provider.probe()
      return respond({ ...status, connection: 'reachable' })
    } catch {
      return respond({ ...status, connection: 'unavailable' }, 503)
    }
  }

  let page: { limit: number; offset: number }
  try {
    const limit = url.searchParams.get('limit')
    const offset = url.searchParams.get('offset')
    page = boundedPage({
      limit: limit === null ? undefined : Number(limit),
      offset: offset === null ? undefined : Number(offset),
    })
  } catch {
    return respond({ error: 'Invalid pagination.' }, 400)
  }
  const provider = getCiviCRMProvider()
  if (!provider) return respond({ error: 'The constituent provider is not configured.' }, 503)
  try {
    const result = await provider.list(resource as ConstituentResource, page)
    return respond(result)
  } catch {
    return respond({ error: 'The constituent provider is unavailable.' }, 503)
  }
}
