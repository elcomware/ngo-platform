import { describe, expect, it } from 'vitest'
import { CiviCRMConnector, ExternalCRMError } from '../../src/integrations/civicrm'
import { boundedPage } from '../../src/integrations/contracts'
import { getCiviCRMProvider, getCiviCRMStatus } from '../../src/integrations/registry'

const config = {
  api4Endpoint: 'https://crm.example.test/civicrm/ajax/api4',
  apiKey: 'test-bearer-not-a-real-secret',
}

describe('external constituent provider registry', () => {
  it('opts out by default and requires complete, secure configuration', () => {
    expect(getCiviCRMStatus({}).state).toBe('disabled')
    expect(getCiviCRMProvider({})).toBeNull()
    expect(getCiviCRMStatus({ CIVICRM_ENABLED: 'true' }).state).toBe('configuration-required')
    expect(getCiviCRMStatus({ CIVICRM_ENABLED: 'true',
      CIVICRM_API4_URL: 'http://crm.example.test/civicrm/ajax/api4',
      CIVICRM_API_KEY: 'secret' }).state).toBe('configuration-required')
    expect(getCiviCRMStatus({ CIVICRM_ENABLED: 'true',
      CIVICRM_API4_URL: config.api4Endpoint,
      CIVICRM_API_KEY: config.apiKey }).state).toBe('configured')
    expect(JSON.stringify(getCiviCRMStatus({ CIVICRM_ENABLED: 'true',
      CIVICRM_API4_URL: config.api4Endpoint,
      CIVICRM_API_KEY: config.apiKey }))).not.toContain(config.apiKey)
  })

  it('rejects insecure, ambiguous, and credential-bearing endpoints', () => {
    const invalid = [
      'http://crm.example.test/civicrm/ajax/api4',
      'https://name:secret@crm.example.test/civicrm/ajax/api4',
      'https://crm.example.test/civicrm/ajax/api4?_authx=secret',
      'https://crm.example.test/civicrm/ajax/api4#fragment',
      'https://crm.example.test/other-api',
    ]
    for (const api4Endpoint of invalid)
      expect(() => new CiviCRMConnector({ ...config, api4Endpoint })).toThrow()
    expect(() => new CiviCRMConnector({ ...config, apiKey: 'bad\nheader' })).toThrow()
    expect(() => new CiviCRMConnector({ ...config, timeoutMs: 999 })).toThrow()
  })

  it('reads only selected fields, sends the secret in a header, and never reflects unexpected fields', async () => {
    let outgoing: { url: URL; init: RequestInit } | null = null
    const transport: typeof fetch = async (input, init) => {
      outgoing = { url: new URL(String(input)), init: init || {} }
      return Response.json({ version: 4, count: 1, values: [
        { id: 17, display_name: 'Example Constituent', contact_type: 'Individual',
          email: 'private@example.test', api_key: 'should-never-leak' },
      ] })
    }
    const provider = new CiviCRMConnector(config, transport)
    const result = await provider.list('contacts', { limit: 10, offset: 0 })
    expect(result).toEqual({
      source: 'civicrm', resource: 'contacts', nextOffset: null,
      items: [{ source: 'civicrm', externalId: '17', label: 'Example Constituent',
        details: { type: 'Individual' } }],
    })
    expect(JSON.stringify(result)).not.toContain('private@example.test')
    expect(JSON.stringify(result)).not.toContain('api_key')
    const request = outgoing as { url: URL; init: RequestInit } | null
    expect(request).not.toBeNull()
    expect(request!.url.pathname).toBe('/civicrm/ajax/api4/Contact/get')
    expect(request!.url.href).not.toContain(config.apiKey)
    expect(request!.init.method).toBe('GET')
    expect(request!.init.redirect).toBe('error')
    expect(request!.init.cache).toBe('no-store')
    const headers = request!.init.headers as Record<string, string>
    expect(headers['X-Civi-Auth']).toBe('Bearer ' + config.apiKey)
    expect(headers['X-Requested-With']).toBe('XMLHttpRequest')
    const params = JSON.parse(request!.url.searchParams.get('params')!)
    expect(params).toMatchObject({ select: ['id', 'display_name', 'contact_type'], limit: 10, offset: 0 })
  })

  it('exposes a provider-neutral read-only view for all four supported resources', async () => {
    const responses: Record<string, Record<string, unknown>> = {
      Contact: { id: 2, display_name: 'Person' },
      Contribution: { id: 3, contact_id: 2, total_amount: '99.35', currency: 'CAD' },
      Membership: { id: 4, contact_id: 2, start_date: '2026-12-01' },
      Event: { id: 5, title: 'Community Day', is_active: 1 },
    }
    const transport: typeof fetch = async (input) => {
      const entity = new URL(String(input)).pathname.split('/').at(-2)!
      return Response.json({ values: [responses[entity]] })
    }
    const provider = new CiviCRMConnector(config, transport)
    expect((await provider.list('contributions', {})).items[0].details.amount).toBe('99.35')
    expect((await provider.list('memberships', {})).items[0].details.startsAt).toBe('2026-12-01')
    expect((await provider.list('events', {})).items[0].details.active).toBe(true)
    expect(await provider.probe()).toBe(true)
  })

  it('rejects malformed pagination and caps each response page', async () => {
    expect(() => boundedPage({ limit: 51 })).toThrow()
    expect(() => boundedPage({ limit: 0 })).toThrow()
    expect(() => boundedPage({ limit: 1.5 })).toThrow()
    expect(() => boundedPage({ offset: -1 })).toThrow()
    const transport: typeof fetch = async () => Response.json({ values: [
      { id: 1, display_name: 'One' }, { id: 2, display_name: 'Two' },
    ] })
    const page = await new CiviCRMConnector(config, transport).list('contacts', { limit: 1, offset: 2 })
    expect(page.items).toHaveLength(1)
    expect(page.nextOffset).toBe(3)
  })

  it('does not disclose upstream errors or sensitive URLs', async () => {
    const errors: Array<typeof fetch> = [
      async () => new Response('KEY: super-sensitive-diagnostic', { status: 502 }),
      async () => Response.json({ error_message: 'api key is invalid: super-sensitive-diagnostic' }),
      async () => Response.json({ values: 'not an array' }),
      async () => { throw new Error('internal-hostname and token') },
    ]
    for (const transport of errors) {
      try {
        await new CiviCRMConnector(config, transport).list('contacts', {})
        throw new Error('Expected failure')
      } catch (error) {
        expect(error).toBeInstanceOf(ExternalCRMError)
        expect(String(error)).not.toContain('super-sensitive')
        expect(String(error)).not.toContain('internal-hostname')
        expect(String(error)).not.toContain(config.apiKey)
      }
    }
  })
})
