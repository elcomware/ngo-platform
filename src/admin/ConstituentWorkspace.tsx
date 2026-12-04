'use client'

import { useState } from 'react'
import type { CiviCRMStatus } from '../integrations/registry'
import type { ConstituentPage, ConstituentResource } from '../integrations/contracts'

const labels: Record<ConstituentResource, string> = {
  contacts: 'Contacts',
  contributions: 'Contributions',
  memberships: 'Memberships',
  events: 'Events',
}

export function ConstituentWorkspace({ status, canRead }: { status: CiviCRMStatus; canRead: boolean }) {
  const [check, setCheck] = useState<'idle' | 'checking' | 'reachable' | 'unavailable'>('idle')
  const [resource, setResource] = useState<ConstituentResource>('contacts')
  const [page, setPage] = useState<ConstituentPage | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function checkConnection() {
    setCheck('checking')
    try {
      const response = await fetch('/api/integrations/civicrm?resource=status&check=true', {
        credentials: 'same-origin', cache: 'no-store',
      })
      setCheck(response.ok ? 'reachable' : 'unavailable')
    } catch { setCheck('unavailable') }
  }

  async function load(selected: ConstituentResource, offset = 0) {
    setLoading(true)
    setError(null)
    setPage(null)
    setResource(selected)
    try {
      const url = '/api/integrations/civicrm?resource=' + selected + '&limit=20&offset=' + offset
      const response = await fetch(url, { credentials: 'same-origin', cache: 'no-store' })
      if (!response.ok) throw new Error('unavailable')
      const result = await response.json() as ConstituentPage
      setPage(result)
    } catch {
      setError('The records could not be retrieved. Check your assigned permission and connection.')
    } finally { setLoading(false) }
  }

  return (
    <section className="ngo-workspace__integration" aria-labelledby="ngo-integrations-title">
      <div className="ngo-workspace__label">Existing systems</div>
      <h2 id="ngo-integrations-title">Constituent integration</h2>
      <p>Connect approved nonprofit tools instead of rebuilding their donor, event, and membership records. This integration is read-only: CiviCRM remains the source of truth.</p>
      <div className="ngo-workspace__integration-status">
        <strong>CiviCRM</strong>
        <span aria-label="CiviCRM configuration status">{status.state.replaceAll('-', ' ')}</span>
        {status.state === 'configured' && (
          <button type="button" disabled={check === 'checking'} onClick={checkConnection}>
            {check === 'checking' ? 'Checking…' : 'Test connection'}
          </button>
        )}
      </div>
      {check !== 'idle' && check !== 'checking' &&
        <p role="status">{check === 'reachable' ? 'Connection verified.' : 'Connection unavailable. Ask the technical administrator to review the integration.'}</p>}
      {canRead && status.state === 'configured' &&
        <>
          <div className="ngo-workspace__integration-controls">
            <label htmlFor="ngo-resource">View authorised records</label>
            <select id="ngo-resource" value={resource} disabled={loading}
              onChange={event => { void load(event.target.value as ConstituentResource) }}>
              {Object.entries(labels).map(([id, name]) => <option value={id} key={id}>{name}</option>)}
            </select>
            <button type="button" disabled={loading} onClick={() => void load(resource)}>Load records</button>
          </div>
          {loading && <p role="status">Loading from the external system…</p>}
          {error && <p role="alert">{error}</p>}
          {page && (
            <>
              <div className="ngo-workspace__integration-table">
                <table>
                  <thead><tr><th scope="col">Reference</th><th scope="col">Name or type</th><th scope="col">Details</th></tr></thead>
                  <tbody>{page.items.map(item =>
                    <tr key={item.externalId}>
                      <th scope="row">{item.source}:{item.externalId}</th>
                      <td>{item.label}</td>
                      <td>{Object.entries(item.details).filter(([, value]) => value !== null)
                        .map(([key, value]) => key + ': ' + String(value)).join(' · ')}</td>
                    </tr>)}</tbody>
                </table>
              </div>
              {page.items.length === 0 && <p role="status">No records on this page.</p>}
              {page.nextOffset !== null &&
                <button type="button" disabled={loading} onClick={() => void load(resource, page.nextOffset!)}>Next 20 records</button>}
            </>
          )}
        </>
      }
      <p className="ngo-workspace__integration-help">
        Administrators configure HTTPS endpoints and credentials on the server, not in browser settings.
      </p>
    </section>
  )
}
