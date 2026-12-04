import {
  boundedPage, constituentResources,
  type ConstituentConnector, type ConstituentPage, type ConstituentRecord,
  type ConstituentResource, type ListRequest,
} from './contracts'

export interface CiviCRMOptions {
  api4Endpoint: string
  apiKey: string
  timeoutMs?: number
}

/** Sanitised, fixed error: never disclose a remote response or credential. */
export class ExternalCRMError extends Error {
  constructor() { super('The external constituent service is unavailable.'); this.name = 'ExternalCRMError' }
}

const entities = {
  contacts: { entity: 'Contact', select: ['id', 'display_name', 'contact_type'] },
  contributions: { entity: 'Contribution', select: ['id', 'contact_id', 'total_amount', 'currency', 'receive_date', 'contribution_status_id'] },
  memberships: { entity: 'Membership', select: ['id', 'contact_id', 'membership_type_id', 'status_id', 'start_date', 'end_date'] },
  events: { entity: 'Event', select: ['id', 'title', 'start_date', 'end_date', 'is_active'] },
} as const

const safeText = (value: unknown): string | null =>
  typeof value === 'string' ? value.slice(0, 280) :
  typeof value === 'number' && Number.isFinite(value) ? String(value) : null
const safeBoolean = (value: unknown): boolean | null =>
  typeof value === 'boolean' ? value : value === 1 ? true : value === 0 ? false : null

function toRecord(resource: ConstituentResource, row: Record<string, unknown>): ConstituentRecord | null {
  const id = safeText(row.id)
  if (!id || !/^[1-9][0-9]*$/.test(id)) return null
  const details: ConstituentRecord['details'] = {}
  if (resource === 'contacts') details.type = safeText(row.contact_type)
  if (resource === 'contributions') {
    details.contactId = safeText(row.contact_id)
    details.amount = safeText(row.total_amount)
    details.currency = safeText(row.currency)
    details.receivedAt = safeText(row.receive_date)
    details.statusId = safeText(row.contribution_status_id)
  }
  if (resource === 'memberships') {
    details.contactId = safeText(row.contact_id)
    details.typeId = safeText(row.membership_type_id)
    details.statusId = safeText(row.status_id)
    details.startsAt = safeText(row.start_date)
    details.endsAt = safeText(row.end_date)
  }
  if (resource === 'events') {
    details.startsAt = safeText(row.start_date)
    details.endsAt = safeText(row.end_date)
    details.active = safeBoolean(row.is_active)
  }
  const label = resource === 'contacts'
    ? safeText(row.display_name) || 'Contact'
    : resource === 'events' ? safeText(row.title) || 'Event'
    : resource === 'contributions' ? 'Contribution' : 'Membership'
  return { source: 'civicrm', externalId: id, label, details }
}

/**
 * Remote APIv4 provider. Only known entities and GET operations are permitted.
 * Credentials stay server-side in an AuthX header, never in query parameters.
 */
export class CiviCRMConnector implements ConstituentConnector {
  readonly id = 'civicrm'
  readonly capabilities = constituentResources
  private readonly endpoint: string
  private readonly apiKey: string
  private readonly timeoutMs: number

  constructor(
    options: CiviCRMOptions,
    private readonly request: typeof fetch = fetch,
  ) {
    const url = new URL(options.api4Endpoint)
    if (url.protocol !== 'https:' || !url.hostname || url.username || url.password ||
        url.search || url.hash || !url.pathname.endsWith('/civicrm/ajax/api4'))
      throw new Error('CiviCRM APIv4 requires an HTTPS endpoint without credentials or query parameters.')
    if (!options.apiKey.trim() || /[\r\n]/.test(options.apiKey))
      throw new Error('CiviCRM API key configuration is invalid.')
    const timeout = options.timeoutMs ?? 5000
    if (!Number.isInteger(timeout) || timeout < 1000 || timeout > 15000)
      throw new Error('CiviCRM timeout must be between 1000 and 15000 milliseconds.')
    this.endpoint = url.origin + url.pathname.replace(/\/$/, '')
    this.apiKey = options.apiKey
    this.timeoutMs = timeout
  }

  private async getRows(resource: ConstituentResource, page: { limit: number; offset: number }): Promise<Record<string, unknown>[]> {
    const definition = entities[resource]
    const url = new URL(this.endpoint + '/' + definition.entity + '/get')
    url.searchParams.set('params', JSON.stringify({
      select: definition.select,
      limit: page.limit,
      offset: page.offset,
      orderBy: { id: 'ASC' },
    }))
    try {
      const response = await this.request(url, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          'X-Requested-With': 'XMLHttpRequest',
          'X-Civi-Auth': 'Bearer ' + this.apiKey,
        },
        redirect: 'error',
        cache: 'no-store',
        signal: AbortSignal.timeout(this.timeoutMs),
      })
      if (!response.ok) throw new ExternalCRMError()
      const json: unknown = await response.json()
      if (!json || typeof json !== 'object' || !('values' in json) ||
          !Array.isArray(json.values) || 'error_message' in json)
        throw new ExternalCRMError()
      return json.values.slice(0, page.limit).filter(
        (row): row is Record<string, unknown> =>
          row !== null && typeof row === 'object' && !Array.isArray(row),
      )
    } catch {
      throw new ExternalCRMError()
    }
  }

  async list(resource: ConstituentResource, input: ListRequest = {}): Promise<ConstituentPage> {
    if (!(resource in entities)) throw new Error('Unsupported constituent resource.')
    const page = boundedPage(input)
    const rows = await this.getRows(resource, page)
    const items = rows.map(row => toRecord(resource, row)).filter((row): row is ConstituentRecord => row !== null)
    return {
      source: this.id,
      resource,
      items,
      nextOffset: rows.length === page.limit ? page.offset + rows.length : null,
    }
  }

  async probe(): Promise<boolean> {
    await this.getRows('contacts', { limit: 1, offset: 0 })
    return true
  }
}
