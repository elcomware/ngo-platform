import { CiviCRMConnector, type CiviCRMOptions } from './civicrm'
import { constituentResources } from './contracts'

export type CiviCRMState = 'disabled' | 'configuration-required' | 'configured'

export interface CiviCRMStatus {
  provider: 'civicrm'
  state: CiviCRMState
  readOnly: true
  resources: readonly string[]
}

function configuredOptions(source: Record<string, string | undefined>): CiviCRMOptions | null {
  const api4Endpoint = source.CIVICRM_API4_URL?.trim()
  const apiKey = source.CIVICRM_API_KEY?.trim()
  if (!api4Endpoint || !apiKey) return null
  return { api4Endpoint, apiKey }
}

/** Safe for administrative displays: no endpoint, bearer token, or contact data. */
export function getCiviCRMStatus(source: Record<string, string | undefined> = process.env): CiviCRMStatus {
  if (source.CIVICRM_ENABLED !== 'true')
    return { provider: 'civicrm', state: 'disabled', readOnly: true, resources: constituentResources }
  const options = configuredOptions(source)
  if (!options) return { provider: 'civicrm', state: 'configuration-required', readOnly: true, resources: constituentResources }
  try {
    new CiviCRMConnector(options)
    return { provider: 'civicrm', state: 'configured', readOnly: true, resources: constituentResources }
  } catch {
    return { provider: 'civicrm', state: 'configuration-required', readOnly: true, resources: constituentResources }
  }
}

/** Each NGO independently opts into a credentialed, read-only CRM connection. */
export function getCiviCRMProvider(
  source: Record<string, string | undefined> = process.env,
  transport: typeof fetch = fetch,
): CiviCRMConnector | null {
  if (source.CIVICRM_ENABLED !== 'true') return null
  const options = configuredOptions(source)
  if (!options) return null
  try {
    return new CiviCRMConnector(options, transport)
  } catch {
    return null
  }
}
