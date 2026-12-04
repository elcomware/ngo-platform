import type { Metadata } from 'next'
import { notFound, permanentRedirect, redirect } from 'next/navigation'
import { categoryFields, getContentPage, getPage, getSite } from '@/lib/site'
import { PageBlocks } from '@/components/page-blocks'
import {
  CollectionBrowser,
  collectionPageHref,
} from '@/components/collection-browser'
import { collections, isCollection } from '@/components/site-ui'

type Props = {
  params: Promise<{ slug: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const page = await getPage(slug)
  return {
    title:
      page?.seo?.title ||
      page?.title ||
      (isCollection(slug) ? collections[slug].label : undefined),
    description: page?.seo?.description || page?.summary || undefined,
    openGraph: page?.seo?.image?.url
      ? { images: [page.seo.image.url] }
      : undefined,
  }
}

export default async function PublicPage({ params, searchParams }: Props) {
  const { slug } = await params
  if (slug === 'home') permanentRedirect('/')
  const [page, site] = await Promise.all([getPage(slug), getSite()])
  if (isCollection(slug)) {
    if (slug !== 'partners' && !site.enabledModules.includes(slug)) notFound()
    const search = await searchParams
    const query =
      typeof search.q === 'string' ? search.q.trim().slice(0, 160) : ''
    const category =
      categoryFields[slug] && typeof search.category === 'string'
        ? search.category.slice(0, 160)
        : ''
    const pageNumber =
      typeof search.page === 'string' && /^\d+$/.test(search.page)
        ? Number(search.page)
        : 1
    const result = await getContentPage(slug, {
      page: pageNumber,
      q: query,
      category,
    })
    if (pageNumber !== result.page)
      redirect(collectionPageHref(slug, query, category, result.page))
    return (
      <>
        {page ? (
          <PageBlocks page={page} site={site} />
        ) : (
          <header className="page-intro">
            <div className="wrap">
              <h1>{collections[slug].label}</h1>
            </div>
          </header>
        )}
        {slug === 'partners' && site.organisation.demoMode && (
          <p className="wrap demo-note">
            Example partners for this demonstration.
          </p>
        )}
        <CollectionBrowser
          collection={slug}
          result={result}
          query={query}
          category={category}
        />
      </>
    )
  }
  if (!page) notFound()
  return <PageBlocks page={page} site={site} />
}
