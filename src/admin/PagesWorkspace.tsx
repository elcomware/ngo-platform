import { ArrowLeft, ArrowRight, ExternalLink, Eye, FileText, ListFilter, Plus, Search, ShieldCheck } from 'lucide-react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import type { AdminViewServerProps } from 'payload'
import { resolvePrincipal } from '../cms/access'
import { can, canPublish } from '../platform/permissions'
import { loadPageWorkspace, pagePublicPath, pageWorkspaceHref, parsePageFilters, PAGES_WORKSPACE, type PageStage, type PageState } from './pages-model'

const stages: { value: PageStage; label: string }[] = [
  { value: 'all', label: 'All pages' },
  { value: 'published', label: 'Published (latest)' },
  { value: 'draft', label: 'Draft changes' },
]
const states: Record<PageState, { label: string; detail: string }> = {
  published: { label: 'Published', detail: 'Latest saved version is live' },
  changed: { label: 'Changes pending', detail: 'An earlier version is live' },
  draft: { label: 'Draft only', detail: 'No live version' },
  unknown: { label: 'Check status', detail: 'Publication state unavailable' },
}
function formatDate(value: string) {
  const date = new Date(value)
  return Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' }).format(date) : 'Unknown'
}
export async function PagesWorkspace({ initPageResult, user }: AdminViewServerProps) {
  if (!user) redirect('/admin/login')
  const req = initPageResult.req
  const principal = await resolvePrincipal(req)
  if (!can(principal, 'content.edit') || !initPageResult.permissions.canAccessAdmin) {
    return <section className="ngo-workspace ngo-pages" aria-labelledby="ngo-pages-denied">
      <div className="ngo-workspace__panel"><ShieldCheck size={24} aria-hidden="true"/>
        <h1 id="ngo-pages-denied">Website access required</h1>
        <p>Your account needs the content editing grant to manage website pages.</p><Link href="/admin">Return to overview</Link>
      </div>
    </section>
  }
  const filters = parsePageFilters(req.query)
  let result: Awaited<ReturnType<typeof loadPageWorkspace>> | null = null
  try {
    result = await loadPageWorkspace(req.payload, user, filters)
  } catch (error) {
    req.payload.logger.error({ err: error, msg: 'Unable to load website pages workspace' })
  }
  return <section className="ngo-workspace ngo-pages" aria-labelledby="ngo-pages-title">
    <div className="ngo-workspace__meta"><span>Website &amp; content / Pages</span><Link href="/admin">Overview</Link></div>
    <header className="ngo-pages__header">
      <div><div className="ngo-pages__eyebrow"><FileText size={16} aria-hidden="true"/> WEBSITE MANAGEMENT</div>
        <h1 id="ngo-pages-title">Website pages</h1><p>Find, organise and prepare your website content for publication.</p>
      </div>
      <div className="ngo-pages__actions">
        <Link className="ngo-pages__button" href="/admin/collections/pages"><ListFilter size={17} aria-hidden="true"/> Advanced list</Link>
        <Link className="ngo-pages__button ngo-pages__button--primary" href="/admin/collections/pages/create"><Plus size={18} aria-hidden="true"/> New page</Link>
      </div>
    </header>
    <div className="ngo-pages__notice"><ShieldCheck size={19} aria-hidden="true"/>
      <span><strong>{canPublish(principal) ? 'Publishing access' : 'Draft editing access'}</strong> · {canPublish(principal) ? 'Review and publish through the page editor.' : 'Save and preview drafts; a publisher must make them live.'}</span>
    </div>
    <div className="ngo-workspace__panel ngo-pages__panel">
      <nav className="ngo-pages__tabs" aria-label="Filter by latest publication state">
        {stages.map(stage => <Link key={stage.value} href={pageWorkspaceHref({ ...filters, stage: stage.value, page: 1 })}
          aria-current={filters.stage === stage.value ? 'page' : undefined}>{stage.label}</Link>)}
      </nav>
      <form action={PAGES_WORKSPACE} method="get" className="ngo-pages__filters">
        <input type="hidden" name="stage" value={filters.stage}/>
        <div className="ngo-pages__search"><label htmlFor="ngo-page-search">Search pages</label>
          <div><Search size={18} aria-hidden="true"/><input id="ngo-page-search" name="q" defaultValue={filters.q} maxLength={120} placeholder="Title or URL slug"/></div>
        </div>
        <div className="ngo-pages__sort"><label htmlFor="ngo-page-sort">Sort by</label>
          <select id="ngo-page-sort" name="order" defaultValue={filters.order}>
            <option value="-updatedAt">Recently edited</option><option value="updatedAt">Oldest edited</option>
            <option value="title">Title A–Z</option><option value="-title">Title Z–A</option>
          </select>
        </div>
        <button className="ngo-pages__button" type="submit">Apply</button><Link className="ngo-pages__reset" href={PAGES_WORKSPACE}>Reset</Link>
      </form>
      <div className="ngo-pages__results"><span>{result ? result.totalDocs.toLocaleString('en') + (result.totalDocs === 1 ? ' page' : ' pages') : 'Results unavailable'}</span><span>Default website language · English</span></div>
      {result === null ? <div className="ngo-pages__empty" role="alert"><strong>Pages could not be loaded.</strong><p>No records or counts have been inferred. Retry or open the advanced list.</p><Link className="ngo-pages__button" href={pageWorkspaceHref(filters)}>Retry</Link></div>
      : result.rows.length === 0 ? <div className="ngo-pages__empty"><FileText size={32} aria-hidden="true"/><strong>No matching pages</strong><p>Try another filter, or create a new page.</p><Link className="ngo-pages__button" href={PAGES_WORKSPACE}>Show all pages</Link></div>
      : <div className="ngo-pages__table-wrap"><table className="ngo-pages__table">
        <thead><tr><th scope="col">Page / URL</th><th scope="col">Publication</th><th scope="col">Last edited (UTC)</th><th scope="col">Actions</th></tr></thead>
        <tbody>{result.rows.map(page => <tr key={page.id}>
          <td><div className="ngo-pages__identity"><span className="ngo-pages__glyph"><FileText size={20} aria-hidden="true"/></span>
            <span><Link className="ngo-pages__name" href={'/admin/collections/pages/' + page.id}>{page.title}</Link>
              <small>{pagePublicPath(page.slug) ?? 'URL not set'}</small>
              {page.liveSlug && page.liveSlug !== page.slug && <small>Live: {pagePublicPath(page.liveSlug)}</small>}
            </span></div></td>
          <td><span className={'ngo-pages__state ngo-pages__state--' + page.state}>{states[page.state].label}</span><small>{states[page.state].detail}</small></td>
          <td><time dateTime={page.updatedAt}>{formatDate(page.updatedAt)}</time></td>
          <td><div className="ngo-pages__row-actions">
            <Link className="ngo-pages__button ngo-pages__button--small" href={'/admin/collections/pages/' + page.id}>Edit<span className="ngo-pages__sr"> {page.title}</span></Link>
            {page.slug && <a className="ngo-pages__button ngo-pages__button--small" href={'/api/preview?collection=pages&slug=' + encodeURIComponent(page.slug)} target="_blank" rel="noopener noreferrer"><Eye size={16} aria-hidden="true"/> Preview<span className="ngo-pages__sr"> {page.title} (new tab)</span></a>}
            {page.liveSlug && <a className="ngo-pages__button ngo-pages__button--small" href={'/api/exit-preview?slug=' + encodeURIComponent(page.liveSlug)} target="_blank" rel="noopener noreferrer"><ExternalLink size={15} aria-hidden="true"/> Live<span className="ngo-pages__sr"> {page.title} (new tab)</span></a>}
          </div></td>
        </tr>)}</tbody>
      </table></div>}
      {result && <footer className="ngo-pages__pagination"><span>{result.totalPages > 0 ? 'Page ' + result.page + ' of ' + result.totalPages : 'No pages'}</span>
        <div>{result.hasPrevPage && <Link className="ngo-pages__button" href={pageWorkspaceHref({ ...filters, page: filters.page - 1 })}><ArrowLeft size={16} aria-hidden="true"/> Previous</Link>}
          {result.hasNextPage && filters.page < 10000 && <Link className="ngo-pages__button" href={pageWorkspaceHref({ ...filters, page: filters.page + 1 })}>Next <ArrowRight size={16} aria-hidden="true"/></Link>}</div>
      </footer>}
    </div>
    <p className="ngo-pages__footnote">Draft changes include new pages and unpublished edits to live pages. Preview opens the latest saved English version; Live exits preview mode for the browser and opens the published URL. Use the native editor for localisation, revision history and publication.</p>
  </section>
}
