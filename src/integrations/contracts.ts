/**
 * Cross-provider, read-only constituent interface. The remote CRM remains the
 * system of record; Payload does not import or replicate these records.
 */
export const constituentResources = ['contacts', 'contributions', 'memberships', 'events'] as const
export type ConstituentResource = (typeof constituentResources)[number]

export interface ConstituentRecord {
  source: string
  externalId: string
  label: string
  details: Record<string, string | boolean | null>
}
export interface ListRequest {
  limit?: number
  offset?: number
}
export interface ConstituentPage {
  source: string
  resource: ConstituentResource
  items: ConstituentRecord[]
  nextOffset: number | null
}
export interface ConstituentConnector {
  readonly id: string
  readonly capabilities: readonly ConstituentResource[]
  list(resource: ConstituentResource, page: ListRequest): Promise<ConstituentPage>
  probe(): Promise<boolean>
}

export function boundedPage(input: ListRequest): { limit: number; offset: number } {
  const limit = input.limit ?? 20
  const offset = input.offset ?? 0
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 50 ||
      !Number.isSafeInteger(offset) || offset < 0 || offset > 100000)
    throw new Error('Invalid pagination.')
  return { limit, offset }
}
