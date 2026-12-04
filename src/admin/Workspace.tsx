import { createLocalReq, type Payload, type TypedUser } from 'payload'
import { resolvePrincipal } from '../cms/access'
import { can } from '../platform/permissions'
import { getCiviCRMStatus } from '../integrations/registry'
import { ConstituentWorkspace } from './ConstituentWorkspace'

export function WorkspaceIcon() {
  return <svg width="34" height="34" viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="M7 22C7 10 20 6 20 6s13 4 13 16c0 7-6 12-13 12S7 29 7 22Z" fill="#24573d"/><path d="m13 22 7 6V14m0 9 8-7" stroke="#e5f1b3" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
}
export function WorkspaceLogo() { return <div className="ngo-workspace__logo"><WorkspaceIcon/><span>NGO Platform</span></div> }
export function LoginWelcome() { return <div className="ngo-workspace__login"><h1>Your organisation.<br/>Your workspace.</h1><p>Sign in to manage your website, content, and brand.</p></div> }

export async function Workspace({ payload, user }: { payload: Payload; user: TypedUser }) {
  const organisation = await payload.findGlobal({ slug: 'organisation', overrideAccess: false, user, depth: 0 })
  const principal = await resolvePrincipal(await createLocalReq({ user }, payload))
  return <section className="ngo-workspace" aria-labelledby="workspace-title">
    <div className="ngo-workspace__label">Your digital workspace</div>
    <h1 id="workspace-title">Welcome to {organisation.name || 'your organisation'}.</h1>
    <p>Create useful content, shape your website, and give your community a clearer way to connect. Your available tools reflect the access assigned to your account.</p>
    <nav className="ngo-workspace__actions" aria-label="Workspace shortcuts">
      <a href="/" target="_blank" rel="noreferrer">View website</a>
      {can(principal, 'content.edit') && <a href="/admin/collections/pages">Website pages</a>}
      {can(principal, 'branding.manage') && <a href="/admin/globals/branding">Branding</a>}
      {can(principal, 'organisation.manage') && <a href="/admin/globals/organisation">Organisation</a>}
    </nav>
    {can(principal, 'integrations.inspect') &&
      <ConstituentWorkspace status={getCiviCRMStatus()} canRead={can(principal, 'constituents.read')} />}
  </section>
}

