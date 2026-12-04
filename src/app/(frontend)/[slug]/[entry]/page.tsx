import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { getContent, getSite } from '@/lib/site'
import {
  ActionLink,
  collections,
  Eyebrow,
  isCollection,
  mediaUrl,
  Picture,
} from '@/components/site-ui'
import { RecordMeta } from '@/components/content-cards'
import { RichText } from '@/components/rich-text'

type Props = { params: Promise<{ slug: string; entry: string }> }
async function readRecord(params: Props['params']) {
  const { slug, entry } = await params
  if (!isCollection(slug)) notFound()
  const site = await getSite()
  if (slug !== 'partners' && !site.enabledModules.includes(slug)) notFound()
  const [record] = await getContent(slug, entry)
  if (!record) notFound()
  return { record, collection: slug, demoMode: site.organisation.demoMode }
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { record } = await readRecord(params)
  return {
    title: record.title,
    description: record.summary || undefined,
    openGraph: record.image?.url ? { images: [record.image.url] } : undefined,
  }
}
export default async function PublicEntry({ params }: Props) {
  const { record, collection, demoMode } = await readRecord(params)
  return (
    <article className="detail">
      <header className="page-intro detail-intro">
        <div className="wrap">
          <a className="back-link" href={`/${collection}`}>
            <ArrowLeft size={16} aria-hidden="true" />
            All {collections[collection].label.toLowerCase()}
          </a>
          <Eyebrow>
            {record.category ||
              record.resourceType ||
              record.roleTitle ||
              collections[collection].singular}
          </Eyebrow>
          <h1>{record.title}</h1>
          {record.summary && <p>{record.summary}</p>}
          <RecordMeta record={record} collection={collection} />
          {collection === 'partners' && demoMode && (
            <p className="demo-note">Example partner for this demonstration.</p>
          )}
        </div>
      </header>
      {record.image && mediaUrl(record.image) && (
        <div className="wrap detail-image">
          <Picture media={record.image} priority />
        </div>
      )}
      <div className="wrap section article-section">
        <RichText value={record.body} />
        {record.document && (
          <ActionLink href={mediaUrl(record.document)} kind="primary">
            Open resource file
          </ActionLink>
        )}
        {record.website && (
          <ActionLink href={record.website}>Visit website</ActionLink>
        )}
        <div className="article-back">
          <a className="back-link" href={`/${collection}`}>
            <ArrowLeft size={16} aria-hidden="true" />
            Browse {collections[collection].label.toLowerCase()}
          </a>
        </div>
      </div>
    </article>
  )
}
