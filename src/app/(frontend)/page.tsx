import type { Metadata } from 'next'
import { PageBlocks } from '@/components/page-blocks'
import { getPage, getSite } from '@/lib/site'

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPage('home')
  return {
    title: page?.seo?.title || undefined,
    description: page?.seo?.description || page?.summary || undefined,
    openGraph: page?.seo?.image?.url
      ? { images: [page.seo.image.url] }
      : undefined,
  }
}

export default async function Home() {
  const [page, site] = await Promise.all([getPage('home'), getSite()])
  if (!page)
    return (
      <section className="page-intro">
        <div className="wrap">
          <h1>{site.organisation.name}</h1>
          <p>
            {site.organisation.mission ||
              site.organisation.tagline ||
              'Our website is being prepared.'}
          </p>
        </div>
      </section>
    )
  return <PageBlocks page={page} site={site} />
}
