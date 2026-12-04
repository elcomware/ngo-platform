import { createLocalReq, Forbidden, type Payload, type TypedUser, type Where } from 'payload'
import { resolvePrincipal } from '../cms/access'
import { can } from '../platform/permissions'

export const PAGES_WORKSPACE = '/admin/collections/pages/workspace'
export const PAGE_LIMIT = 12
export type PageStage = 'all' | 'published' | 'draft'
export type PageOrder = '-updatedAt' | 'updatedAt' | 'title' | '-title'
export type PageFilters = { q: string; stage: PageStage; order: PageOrder; page: number }

export function parsePageFilters(input: unknown): PageFilters {
  const query = input && typeof input === 'object' ? input as Record<string, unknown> : {}
  const q = typeof query.q === 'string' ? query.q.trim().slice(0, 120) : ''
  const stage = query.stage === 'published' || query.stage === 'draft' ? query.stage : 'all'
  const order = query.order === 'updatedAt' || query.order === 'title' || query.order === '-title' ? query.order : '-updatedAt'
  const number = typeof query.p === 'string' && /^\d{1,5}$/.test(query.p) ? Number(query.p) : 1
  return { q, stage, order, page: Math.min(10000, Math.max(1, number)) }
}
export function pageWorkspaceHref(filters: Partial<PageFilters> = {}): string {
  const params = new URLSearchParams()
  if (filters.q) params.set('q', filters.q)
  if (filters.stage && filters.stage !== 'all') params.set('stage', filters.stage)
  if (filters.order && filters.order !== '-updatedAt') params.set('order', filters.order)
  if (filters.page && filters.page > 1) params.set('p', String(filters.page))
  return PAGES_WORKSPACE + (params.size ? '?' + params.toString() : '')
}
export function pageWhere(filters: PageFilters): Where {
  const and: Where[] = []
  if (filters.q) and.push({ or: ['title', 'slug'].map(field => ({ [field]: { like: filters.q } })) })
  if (filters.stage !== 'all') and.push({ _status: { equals: filters.stage } })
  return and.length ? { and } : {}
}
export function safePageSlug(value: unknown): string | null {
  return typeof value === 'string' && value.length <= 100 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) ? value : null
}
export function pagePublicPath(slug: unknown): string | null {
  const safe = safePageSlug(slug)
  return safe ? safe === 'home' ? '/' : '/' + safe : null
}
export type PageState = 'published' | 'changed' | 'draft' | 'unknown'
export function pageState(latestStatus: unknown, hasLiveCopy: boolean): PageState {
  if (latestStatus === 'published') return hasLiveCopy ? 'published' : 'unknown'
  if (latestStatus === 'draft') return hasLiveCopy ? 'changed' : 'draft'
  return 'unknown'
}
export type ManagedPage = { id: number; title: string; slug: string | null; liveSlug: string | null; updatedAt: string; state: PageState }

/** Current public data is not the same as historical published versions. */
export async function loadPageWorkspace(payload: Payload, user: TypedUser | null | undefined, filters: PageFilters) {
  const req = await createLocalReq({ user: user ?? undefined }, payload)
  if (!can(await resolvePrincipal(req), 'content.edit')) throw new Forbidden(req.t)
  const access = { user: user ?? undefined, overrideAccess: false, depth: 0, locale: 'en', fallbackLocale: false } as const
  const latest = await payload.find({
    ...access, collection: 'pages', draft: true, where: pageWhere(filters),
    select: { title: true, slug: true, updatedAt: true, _status: true },
    limit: PAGE_LIMIT, page: filters.page, sort: filters.order,
  })
  const ids = latest.docs.map(doc => doc.id)
  const live = ids.length ? await payload.find({
    ...access, collection: 'pages', draft: false, limit: PAGE_LIMIT,
    where: { and: [{ id: { in: ids } }, { _status: { equals: 'published' } }] },
    select: { slug: true },
  }) : null
  const liveByID = new Map(live?.docs.map(doc => [doc.id, doc]) ?? [])
  const rows: ManagedPage[] = latest.docs.map(doc => ({
    id: doc.id, title: typeof doc.title === 'string' && doc.title.trim() ? doc.title : 'Untitled page',
    slug: safePageSlug(doc.slug), liveSlug: safePageSlug(liveByID.get(doc.id)?.slug),
    updatedAt: doc.updatedAt, state: pageState(doc._status, liveByID.has(doc.id)),
  }))
  return { rows, totalDocs: latest.totalDocs, totalPages: latest.totalPages,
    page: filters.page, hasNextPage: latest.hasNextPage, hasPrevPage: latest.hasPrevPage }
}
