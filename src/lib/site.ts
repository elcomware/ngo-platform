import { cache } from 'react'
import { draftMode, headers } from 'next/headers'
import { createLocalReq, getPayload, type Where } from 'payload'
import config from '@payload-config'
import { resolvePrincipal } from '@/cms/access'
import { can } from '@/platform/permissions'
import { resolveTheme, type ThemeSettings } from '@/platform/theme'
import { isSafeHref } from '@/platform/links'

export type PublicCollection = 'programmes' | 'stories' | 'events' | 'resources' | 'team' | 'partners'
export interface MediaRecord { id?: number; url: string; alt?: string; width?: number; height?: number }
export interface ContentRecord {
  id: number; title: string; slug: string; summary?: string; body?: unknown; image?: MediaRecord | null
  startsAt?: string; endsAt?: string; location?: string; category?: string
  document?: MediaRecord | null; resourceType?: string; roleTitle?: string; website?: string
}
export interface PageRecord {
  id: number; title: string; slug: string; summary?: string
  layout: { blockType: string; id?: string; [key: string]: unknown }[]
  seo?: { title?: string; description?: string; image?: MediaRecord | null }
}
export interface SiteContext {
  organisation: {
    name: string; shortName?: string; tagline: string; mission: string; contactEmail: string
    phone?: string; address?: string; logo?: MediaRecord | null; footerText?: string; donationUrl?: string; demoMode: boolean
  }
  branding: ThemeSettings
  navigation: { headerLinks: { label: string; href: string }[]; footerLinks: { label: string; href: string }[]; primaryLabel: string; primaryHref: string }
  enabledModules: string[]
}

export const getCMS = cache(() => getPayload({ config }))

// A preview cookie is a request for a preview, never an authorisation grant.
export const getPublicationContext = cache(async () => {
  const payload = await getCMS()
  if (!(await draftMode()).isEnabled) return { payload, preview: false, user: null }
  const { user } = await payload.auth({ headers: await headers() })
  const req = await createLocalReq({ user: user ?? undefined }, payload)
  const allowed = can(await resolvePrincipal(req), 'content.edit')
  return { payload, preview: allowed, user: allowed ? user : null }
})

// Local uploads remain relative so a deployment behind a proxy serves its own media.
function publicData(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(publicData)
  if (!value || typeof value !== 'object') return value
  return Object.fromEntries(Object.entries(value).map(([key, item]) => {
    if (key === 'url' && typeof item === 'string') {
      try {
        const parsed = new URL(item, process.env.SERVER_URL)
        if (parsed.origin === new URL(process.env.SERVER_URL!).origin && parsed.pathname.startsWith('/api/media/file/'))
          return [key, parsed.pathname + parsed.search]
      } catch { return [key, undefined] }
    }
    return [key, publicData(item)]
  }))
}

export const getSite = cache(async (): Promise<SiteContext> => {
  const payload = await getCMS()
  const [organisation, branding, navigation, settings] = await Promise.all([
    payload.findGlobal({ slug: 'organisation', depth: 1, overrideAccess: false, user: null }),
    payload.findGlobal({ slug: 'branding', depth: 0, overrideAccess: false, user: null }),
    payload.findGlobal({ slug: 'navigation', depth: 0, overrideAccess: false, user: null }),
    payload.findGlobal({ slug: 'platform-settings', depth: 0, overrideAccess: false, user: null }),
  ])
  const identity = publicData(organisation) as SiteContext['organisation']
  const cleanLinks = (links: typeof navigation.headerLinks) =>
    (links || []).filter(link => isSafeHref(link.href)).map(({ label, href }) => ({ label, href }))
  return {
    organisation: { ...identity, name: identity.name || 'Your organisation', tagline: identity.tagline || '', mission: identity.mission || '', contactEmail: identity.contactEmail || '', demoMode: identity.demoMode !== false },
    branding: resolveTheme(branding).settings,
    navigation: { headerLinks: cleanLinks(navigation.headerLinks), footerLinks: cleanLinks(navigation.footerLinks), primaryLabel: navigation.primaryLabel || '', primaryHref: isSafeHref(navigation.primaryHref) ? navigation.primaryHref! : '' },
    enabledModules: settings.enabledModules || [],
  }
})

export const getPage = cache(async (slug: string): Promise<PageRecord | null> => {
  const { payload, preview, user } = await getPublicationContext()
  const result = await payload.find({
    collection: 'pages', where: { and: [{ slug: { equals: slug } }, ...(preview ? [] : [{ _status: { equals: 'published' } }])] },
    draft: preview, overrideAccess: false, user, limit: 1, depth: 2,
  })
  if (!result.docs[0]) return null
  return publicData({ ...result.docs[0], layout: result.docs[0].layout || [] }) as PageRecord
})

export const getContent = cache(async (collection: PublicCollection, slug?: string): Promise<ContentRecord[]> => {
  const site = await getSite()
  if (collection !== 'partners' && !site.enabledModules.includes(collection)) return []
  const { payload, preview, user } = await getPublicationContext()
  const result = await payload.find({
    collection, where: { and: [...(slug ? [{ slug: { equals: slug } }] : []), ...(preview ? [] : [{ _status: { equals: 'published' } }])] },
    draft: preview, overrideAccess: false, user, limit: slug ? 1 : 6, depth: 2,
    sort: collection === 'events' ? 'startsAt' : '-createdAt',
  })
  return publicData(result.docs) as ContentRecord[]
})

export interface ContentPage {
  records: ContentRecord[]
  categories: string[]
  totalDocs: number
  totalPages: number
  page: number
}

type ListingQuery = { page?: number; q?: string; category?: string }

export const categoryFields: Partial<
  Record<PublicCollection, 'category' | 'resourceType' | 'roleTitle'>
> = {
  programmes: 'category',
  resources: 'resourceType',
  team: 'roleTitle',
}

export async function getContentPage(
  collection: PublicCollection,
  query: ListingQuery = {},
): Promise<ContentPage> {
  const site = await getSite()
  if (collection !== 'partners' && !site.enabledModules.includes(collection)) {
    return { records: [], categories: [], totalDocs: 0, totalPages: 0, page: 1 }
  }
  const { payload, preview, user } = await getPublicationContext()
  const categoryField = categoryFields[collection]
  const published: Where = { _status: { equals: 'published' } }
  const clauses: Where[] = preview ? [] : [published]
  const term = query.q?.trim().slice(0, 160)
  if (term) {
    const fields = ['title', 'summary']
    if (categoryField) fields.push(categoryField)
    if (collection === 'events') fields.push('location')
    clauses.push({ or: fields.map((field) => ({ [field]: { like: term } })) })
  }
  if (categoryField && query.category) {
    clauses.push({ [categoryField]: { equals: query.category.slice(0, 160) } })
  }

  const { page = 1 } = query
  const requested =
    Number.isSafeInteger(page) &&
    page > 0 &&
    page <= Math.floor(Number.MAX_SAFE_INTEGER / 12)
      ? page
      : 1
  const fetchPage = (pageNumber: number) =>
    payload.find({
      collection,
      where: clauses.length ? { and: clauses } : {},
      depth: 1,
      limit: 12,
      page: pageNumber,
      draft: preview,
      overrideAccess: false,
      user,
      sort:
        collection === 'events' ? ['startsAt', 'id'] : ['-createdAt', '-id'],
    })
  const [initial, options] = await Promise.all([
    fetchPage(requested),
    categoryField
      ? payload.findDistinct({
          collection,
          field: categoryField,
          where: published,
          overrideAccess: false,
          user,
          depth: 0,
        })
      : Promise.resolve(null),
  ])
  // A stale bookmark can exceed the current page count. Drizzle may return a
  // zero count for an out-of-range page, so read the first page to recover it.
  const result =
    requested > 1 && !initial.docs.length ? await fetchPage(1) : initial
  const categories: string[] = []
  for (const item of options?.values ?? []) {
    const value: unknown =
      categoryField && (item as Record<string, unknown>)[categoryField]
    if (typeof value === 'string' && value.trim()) categories.push(value)
  }
  return {
    records: publicData(result.docs) as ContentRecord[],
    categories: categories.sort((a, b) => a.localeCompare(b, 'en')),
    page: result.page || 1,
    totalDocs: result.totalDocs,
    totalPages: result.totalDocs ? result.totalPages : 0,
  }
}
