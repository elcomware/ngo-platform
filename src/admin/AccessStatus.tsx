'use client'

import { useState } from 'react'
import { ArrowUpRight, CheckCircle2, LockKeyhole, RefreshCw, ShieldCheck } from 'lucide-react'

type SessionState = 'unchecked' | 'checking' | 'active' | 'expired' | 'unavailable'

/**
 * Clarifies roles and login/session expiry; does not override or duplicate
 * Payload's server-side authorisation decisions.
 */
export function AccessStatus({ subjectID, isOwner, mayEdit, mayPublish }: {
  subjectID: string | number
  isOwner: boolean
  mayEdit: boolean
  mayPublish: boolean
}) {
  const [session, setSession] = useState<SessionState>('unchecked')
  async function checkSession() {
    setSession('checking')
    try {
      const response = await fetch('/api/users/me', {
        cache: 'no-store',
        credentials: 'same-origin',
        headers: { Accept: 'application/json' },
      })
      if (!response.ok) {
        setSession(response.status === 401 || response.status === 403 ? 'expired' : 'unavailable')
        return
      }
      const result: unknown = await response.json()
      const user = result && typeof result === 'object' && 'user' in result ? result.user : null
      // A different account may have logged in in another tab. Do not label
      // the current session active for an older, server-rendered role summary.
      const liveID = user && typeof user === 'object' && 'id' in user ? user.id : null
      setSession(liveID != null && String(liveID) === String(subjectID) ? 'active' : 'expired')
    } catch {
      setSession('unavailable')
    }
  }

  const role = isOwner ? 'Platform owner' : mayPublish ? 'Publisher' : mayEdit ? 'Content editor' : 'Limited access'
  const detail = isOwner
    ? 'Full administration. For safety, you cannot remove your own owner status.'
    : mayPublish
      ? 'You can edit and publish content. Account and platform settings require additional grants.'
      : mayEdit
        ? 'You can prepare drafts. Publishing and restricted settings require additional grants.'
        : 'Your available actions depend on roles assigned by a platform owner.'

  return <section className="ngo-access" aria-label="Current account permissions">
    <span className="ngo-access__symbol" aria-hidden="true"><ShieldCheck size={20}/></span>
    <div className="ngo-access__copy">
      <strong>{role}</strong>
      <p>{detail}</p>
      {session !== 'unchecked' && session !== 'checking' && <p role="status" className="ngo-access__message">
        {session === 'active'
          ? <><CheckCircle2 size={14} aria-hidden="true"/> Your sign-in is active. A denied operation may still need a specific grant.</>
          : session === 'expired'
            ? <><LockKeyhole size={14} aria-hidden="true"/> Your sign-in is missing or expired. Sign in again and retry.</>
            : 'Could not verify your sign-in. Check the connection and retry.'}
      </p>}
    </div>
    <div className="ngo-access__controls">
      <button type="button" disabled={session === 'checking'} onClick={() => void checkSession()}>
        <RefreshCw size={15} aria-hidden="true"/>{session === 'checking' ? 'Checking…' : 'Verify sign-in'}
      </button>
      <a href="/admin/account">My account <ArrowUpRight size={15} aria-hidden="true"/></a>
    </div>
  </section>
}
