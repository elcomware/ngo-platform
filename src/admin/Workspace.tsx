import {
  ArrowRight, BookOpenText, CalendarRange, ClipboardList, ExternalLink, FileClock,
  FilePenLine, FileText, HeartHandshake, ImagePlus, Inbox, LayoutGrid, Palette,
  Plus, Settings2, ShieldCheck, type LucideIcon,
} from 'lucide-react'
import { createLocalReq, type Payload, type TypedUser } from 'payload'
import { can, canPublish, type Principal } from '../platform/permissions'
import { resolvePrincipal } from '../cms/access'
import { workspaceStyleSheet } from './workspace-tokens'
import { readWorkspaceBrand } from './BrandIdentity'
import { BrandSymbol } from './BrandMark'
import { ConstituentWorkspace } from './ConstituentWorkspace'
import { AccessStatus } from './AccessStatus'

type Summary = { label: string; value: number | null; href: string; icon: LucideIcon; note: string }
type RecentPage = { id: string | number; title: string; status: string; updatedAt: string }
type QuickAction = { label: string; href: string; icon: LucideIcon; detail: string }

async function safeCount(
  payload: Payload,
  user: TypedUser,
  collection: 'pages' | 'programmes' | 'events' | 'enquiries',
  status?: 'published' | 'draft',
): Promise<number | null> {
  try {
    if (collection === 'pages' && status === 'draft') {
      const latest = await payload.find({ collection: 'pages', overrideAccess: false, user, draft: true,
        where: { _status: { equals: 'draft' } }, limit: 1, depth: 0, select: { _status: true } })
      return latest.totalDocs
    }
    const result = await payload.count({
      collection,
      overrideAccess: false,
      user,
      ...(status ? { where: { _status: { equals: status } } } : {}),
    })
    return result.totalDocs
  } catch {
    return null
  }
}

async function recentPages(payload: Payload, user: TypedUser): Promise<RecentPage[]> {
  try {
    const { docs } = await payload.find({
      collection: 'pages',
      draft: true,
      overrideAccess: false,
      user,
      sort: '-updatedAt',
      limit: 5,
      depth: 0,
    })
    return docs.map((page) => ({
      id: page.id,
      title: typeof page.title === 'string' ? page.title : 'Untitled page',
      status: page._status === 'published' ? 'Published' : 'Draft changes',
      updatedAt: new Date(page.updatedAt).toLocaleDateString('en', { month: 'short', day: 'numeric' }),
    }))
  } catch {
    return []
  }
}

export function dashboardActions(principal: Principal | null): QuickAction[] {
  const actions: QuickAction[] = []
  if (can(principal, 'content.edit')) actions.push(
    { label: 'Create a page', href: '/admin/collections/pages/create', icon: Plus, detail: 'Build a new page with reusable sections' },
    { label: 'Review content', href: '/admin/collections/pages/workspace', icon: FilePenLine,
      detail: canPublish(principal) ? 'Review drafts and publish approved pages' : 'Edit and preview drafts for a publisher' },
  )
  if (can(principal, 'media.manage'))
    actions.push({ label: 'Add media', href: '/admin/collections/media/create', icon: ImagePlus, detail: 'Upload an approved public image or PDF' })
  if (can(principal, 'branding.manage'))
    actions.push({ label: 'Brand appearance', href: '/admin/globals/branding', icon: Palette, detail: 'Manage the organisation’s approved theme settings' })
  if (can(principal, 'enquiries.read') || can(principal, 'enquiries.manage'))
    actions.push({ label: 'Review enquiries', href: '/admin/collections/enquiries', icon: Inbox, detail: 'Read messages received from the website' })
  return actions.slice(0, 4)
}

export function WorkspaceLogo() {
  return <div className="ngo-brand-logo"><BrandSymbol/><span><strong>NGO Workspace</strong><small>Powered by Elcomware</small></span></div>
}
export function WorkspaceIcon() { return <BrandSymbol size={34} /> }
export { LoginWelcome } from './BrandIdentity'

export async function Workspace({ payload, user }: { payload: Payload; user: TypedUser }) {
  const principal = await resolvePrincipal(await createLocalReq({ user }, payload))
  const { name, branding } = await readWorkspaceBrand(payload)
  const showContent = can(principal, 'content.edit')
  const showInbox = can(principal, 'enquiries.read') || can(principal, 'enquiries.manage')
  const [published, drafts, programmes, events, enquiries, recent] = await Promise.all([
    showContent ? safeCount(payload, user, 'pages', 'published') : Promise.resolve(null),
    showContent ? safeCount(payload, user, 'pages', 'draft') : Promise.resolve(null),
    showContent ? safeCount(payload, user, 'programmes') : Promise.resolve(null),
    showContent ? safeCount(payload, user, 'events') : Promise.resolve(null),
    showInbox ? safeCount(payload, user, 'enquiries') : Promise.resolve(null),
    showContent ? recentPages(payload, user) : Promise.resolve([]),
  ])
  const counts: Summary[] = [
    ...(showContent ? [
      { label: 'Live pages', value: published, href: '/admin/collections/pages/workspace', icon: FileText, note: 'Published copies' },
      { label: 'Draft changes', value: drafts, href: '/admin/collections/pages/workspace?stage=draft', icon: FileClock, note: 'Latest version not public' },
      { label: 'Programmes', value: programmes, href: '/admin/collections/programmes', icon: HeartHandshake, note: 'Content records' },
      { label: 'Events', value: events, href: '/admin/collections/events', icon: CalendarRange, note: 'Event records' },
    ] : []),
    ...(showInbox ? [{ label: 'Enquiries', value: enquiries, href: '/admin/collections/enquiries', icon: Inbox, note: 'Private submissions' }] : []),
  ]

  return <section className="ngo-workspace" aria-labelledby="workspace-title">
    <style data-ngo-workspace-tokens>{workspaceStyleSheet(branding)}</style>
    <div className="ngo-workspace__meta">
      <span><LayoutGrid size={15} aria-hidden="true"/> Administration / Overview</span>
      <a href="/" target="_blank" rel="noopener noreferrer">
        Open public site <ExternalLink size={15} aria-hidden="true"/>
      </a>
    </div>
    <div className="ngo-workspace__hero">
      <div className="ngo-workspace__hero-content">
        <div className="ngo-workspace__eyebrow"><LayoutGrid size={14} aria-hidden="true"/> ORGANISATION OVERVIEW</div>
        <h1 id="workspace-title">Your workspace.</h1>
        <p><strong>{name}</strong> · Manage your website, content and organisational work with a clear overview of what matters today.</p>
        <div className="ngo-workspace__hero-actions">
          {showContent && <a href="/admin/collections/pages/create" className="ngo-workspace__button ngo-workspace__button--primary">
            <Plus size={18} aria-hidden="true"/> New page
          </a>}
          {can(principal, 'branding.manage') && <a href="/admin/globals/branding" className="ngo-workspace__button ngo-workspace__button--quiet">
            <Palette size={18} aria-hidden="true"/> Customise workspace
          </a>}
          {!showContent && !can(principal, 'branding.manage') && <a href="/admin/account" className="ngo-workspace__button ngo-workspace__button--quiet">
            <Settings2 size={18} aria-hidden="true"/> My account
          </a>}
        </div>
      </div>
      <div className="ngo-workspace__hero-art" aria-hidden="true">
        <span className="ngo-workspace__art-ring ngo-workspace__art-ring--outer"/>
        <span className="ngo-workspace__art-ring ngo-workspace__art-ring--inner"/>
        <span className="ngo-workspace__art-mark"><BrandSymbol size={108}/></span>
        <span className="ngo-workspace__art-spark ngo-workspace__art-spark--one"/>
        <span className="ngo-workspace__art-spark ngo-workspace__art-spark--two"/>
      </div>
    </div>
    {counts.length > 0 && <div className="ngo-workspace__stats" aria-label="Current platform totals">
      {counts.map(({ label, value, href, icon: Icon, note }) => <a className="ngo-workspace__stat" key={label} href={href}>
        <span className="ngo-workspace__stat-icon"><Icon size={19} aria-hidden="true"/></span>
        <span className="ngo-workspace__stat-value">{value === null ? '—' : value.toLocaleString('en')}</span>
        <strong>{label}</strong>
        <small>{value === null ? 'Unavailable' : note}</small>
        <ArrowRight className="ngo-workspace__stat-arrow" size={17} aria-hidden="true"/>
      </a>)}
    </div>}
    <AccessStatus
      subjectID={user.id}
      isOwner={principal?.owner === true}
      mayEdit={can(principal, 'content.edit')}
      mayPublish={canPublish(principal)}
    />
    <div className="ngo-workspace__body-grid">
      <div className="ngo-workspace__panel">
        <div className="ngo-workspace__panel-heading">
          <div><span className="ngo-workspace__panel-kicker">GET THINGS DONE</span><h2>Quick actions</h2></div>
          <ClipboardList size={22} strokeWidth={1.5} aria-hidden="true"/>
        </div>
        <div className="ngo-workspace__action-list">
          {dashboardActions(principal).map(({ label, detail, href, icon: Icon }) =>
            <a className="ngo-workspace__action" href={href} key={label}>
              <span className="ngo-workspace__action-icon"><Icon size={20} aria-hidden="true"/></span>
              <span><strong>{label}</strong><small>{detail}</small></span>
              <ArrowRight size={17} aria-hidden="true"/>
            </a>)}
          {dashboardActions(principal).length === 0 &&
            <p className="ngo-workspace__empty">Your available actions depend on the access granted to your account.</p>}
        </div>
      </div>
      <div className="ngo-workspace__panel">
        <div className="ngo-workspace__panel-heading">
          <div><span className="ngo-workspace__panel-kicker">KEEP THINGS MOVING</span><h2>{showContent ? 'Recently edited pages' : 'Your access'}</h2></div>
          {showContent ? <BookOpenText size={22} strokeWidth={1.5} aria-hidden="true"/> :
            <ShieldCheck size={22} strokeWidth={1.5} aria-hidden="true"/>}
        </div>
        {showContent ? <div className="ngo-workspace__recent">
          {recent.length ? recent.map(page => <a className="ngo-workspace__recent-row" href={'/admin/collections/pages/' + page.id} key={page.id}>
            <span className="ngo-workspace__recent-glyph"><FileText size={17}/></span>
            <span className="ngo-workspace__recent-main"><strong>{page.title}</strong><small>Updated {page.updatedAt}</small></span>
            <span className={'ngo-workspace__status' + (page.status === 'Published' ? ' ngo-workspace__status--published' : '')}>{page.status}</span>
          </a>) : <p className="ngo-workspace__empty">No pages yet. Your next story starts with a new page.</p>}
          <a className="ngo-workspace__text-link" href="/admin/collections/pages/workspace">Manage all pages <ArrowRight size={15} aria-hidden="true"/></a>
        </div> : <div className="ngo-workspace__permissions-note">
          <ShieldCheck size={29} aria-hidden="true"/>
          <strong>Designed around your role</strong>
          <p>Your navigation displays the tools authorised for your account. A platform owner can update your grants when your duties change.</p>
        </div>}
      </div>
    </div>
    {can(principal, 'integrations.inspect') && <div id="ngo-external-systems" className="ngo-workspace__integration-panel">
      <ConstituentWorkspace status={getCiviCRMStatus()} canRead={can(principal, 'constituents.read')}/>
    </div>}
    <div className="ngo-workspace__footer">
      <span><ShieldCheck size={16} aria-hidden="true"/> Private administration · Permissions enforced by Payload</span>
      <span>Elcomware NGO Platform <span aria-hidden="true">·</span> Your mission, your workspace</span>
    </div>
  </section>
}

import { getCiviCRMStatus } from '../integrations/registry'
