import { Suspense } from 'react'
import {
  BookOpen,
  HandHeart,
  Heart,
  Leaf,
  Plus,
  Sparkles,
  Users,
} from 'lucide-react'
import {
  getContent,
  type MediaRecord,
  type PageRecord,
  type SiteContext,
} from '@/lib/site'
import {
  ActionLink,
  collections,
  Eyebrow,
  mediaUrl,
  Picture,
  visibleHref,
} from './site-ui'
import { ContactForm } from './contact-form'
import { ContentCards } from './content-cards'
import { RichText } from './rich-text'

type Block = {
  id?: string
  blockType: string
  eyebrow?: string
  heading?: string
  body?: string
  image?: MediaRecord | null
  variant?: 'split' | 'banner' | 'minimal'
  primaryLabel?: string
  primaryHref?: string
  secondaryLabel?: string
  secondaryHref?: string
  linkLabel?: string
  linkHref?: string
  content?: unknown
  columns?: 'two' | 'three'
  imagePosition?: 'left' | 'right'
  tone?: 'primary' | 'soft'
  collection?: 'programmes' | 'stories' | 'events' | 'resources'
  limit?: number | string
  kind?: 'contact' | 'volunteer' | 'newsletter'
  items?: {
    title?: string
    description?: string
    icon?: string
    href?: string
    value?: string
    label?: string
    context?: string
    question?: string
    answer?: string
    name?: string
    logo?: MediaRecord | null
  }[]
}

const icons = {
  heart: Heart,
  book: BookOpen,
  leaf: Leaf,
  users: Users,
  hand: HandHeart,
  sparkles: Sparkles,
}
function BlockView({
  block,
  site,
  lead,
  home,
}: {
  block: Block
  site: SiteContext
  lead: boolean
  home: boolean
}) {
  const b = block
  const link = (url?: string) =>
    url && visibleHref(url, site) ? url : undefined
  const items = b.items || []
  switch (b.blockType) {
    case 'hero': {
      const variant = b.variant || 'split'
      const Heading = lead ? 'h1' : 'h2'
      const image = mediaUrl(b.image)
        ? b.image
        : home && site.organisation.demoMode
          ? {
              url: '/images/community-hero.webp',
              alt: 'Illustration of neighbours working together in a community garden.',
            }
          : null
      return (
        <section
          className={`hero hero--${variant}${image ? ' hero--with-image' : ''}`}
        >
          <div className="hero-inner">
            <div className="hero-copy">
              <Eyebrow>{b.eyebrow}</Eyebrow>
              <Heading>{b.heading}</Heading>
              {b.body && <p className="hero-body">{b.body}</p>}
              <div className="hero-actions">
                <ActionLink kind="accent" href={link(b.primaryHref)}>
                  {b.primaryLabel}
                </ActionLink>
                <ActionLink kind="quiet" href={link(b.secondaryHref)}>
                  {b.secondaryLabel}
                </ActionLink>
              </div>
            </div>
            {image && variant !== 'minimal' && (
              <div className="hero-picture">
                <Picture media={image} priority={lead} />
              </div>
            )}
          </div>
        </section>
      )
    }
    case 'richText':
      return (
        <section className="wrap section article-section">
          {b.heading && <h2>{b.heading}</h2>}
          <RichText value={b.content} />
        </section>
      )
    case 'featureGrid':
      return (
        <section className="wrap section">
          <Eyebrow>{b.eyebrow}</Eyebrow>
          <h2>{b.heading}</h2>
          {b.body && <p className="section-intro">{b.body}</p>}
          <div className="feature-grid" data-columns={b.columns}>
            {items.map((item, i) => {
              const Icon = icons[item.icon as keyof typeof icons] || Leaf
              return (
                <article key={i}>
                  <Icon aria-hidden="true" size={27} strokeWidth={1.6} />
                  <h3>
                    {link(item.href) ? (
                      <ActionLink href={item.href}>{item.title}</ActionLink>
                    ) : (
                      item.title
                    )}
                  </h3>
                  <p>{item.description}</p>
                </article>
              )
            })}
          </div>
        </section>
      )
    case 'imageText':
      return (
        <section className="image-section">
          <div
            className="wrap section image-layout"
            data-side={b.imagePosition || 'left'}
          >
            <div
              className={`image-block${mediaUrl(b.image) ? '' : ' image-block--print'}`}
            >
              {b.image && mediaUrl(b.image) ? (
                <Picture media={b.image} />
              ) : (
                <span aria-hidden="true" />
              )}
            </div>
            <div className="image-copy">
              <Eyebrow>{b.eyebrow}</Eyebrow>
              <h2>{b.heading}</h2>
              <p>{b.body}</p>
              <ActionLink href={link(b.linkHref)}>{b.linkLabel}</ActionLink>
            </div>
          </div>
        </section>
      )
    case 'stats':
      return (
        <section className="wrap section">
          <h2>{b.heading}</h2>
          {site.organisation.demoMode && (
            <p className="demo-note">
              Illustrative figures for this demonstration.
            </p>
          )}
          <dl className="stats-grid">
            {items.map((item, i) => (
              <div key={i}>
                <dt>{item.label}</dt>
                <dd>{item.value}</dd>
                {item.context && (
                  <dd className="stat-context">{item.context}</dd>
                )}
              </div>
            ))}
          </dl>
        </section>
      )
    case 'callToAction':
      return (
        <section
          className={`cta-section cta--${b.tone === 'soft' ? 'soft' : 'primary'}`}
        >
          <div className="wrap section cta-layout">
            <div>
              <h2>{b.heading}</h2>
              {b.body && <p>{b.body}</p>}
            </div>
            <ActionLink
              kind={b.tone === 'soft' ? 'primary' : 'accent'}
              href={link(b.linkHref)}
            >
              {b.linkLabel}
            </ActionLink>
          </div>
        </section>
      )
    case 'faq':
      return (
        <section className="wrap section faq-section">
          <h2>{b.heading}</h2>
          <div>
            {items.map((item, i) => (
              <details key={i}>
                <summary>
                  {item.question}
                  <Plus aria-hidden="true" size={18} />
                </summary>
                <p>{item.answer}</p>
              </details>
            ))}
          </div>
        </section>
      )
    case 'logoCloud':
      return (
        <section className="wrap section">
          <h2>{b.heading}</h2>
          {site.organisation.demoMode && (
            <p className="demo-note">
              Example partners for this demonstration.
            </p>
          )}
          <ul className="logo-cloud">
            {items.map((item, i) => {
              const mark = (
                <>
                  {item.logo && mediaUrl(item.logo) && (
                    <Picture media={{ ...item.logo, alt: '' }} />
                  )}
                  {item.name}
                </>
              )
              return (
                <li key={i}>
                  {link(item.href) ? <a href={item.href}>{mark}</a> : mark}
                </li>
              )
            })}
          </ul>
        </section>
      )
    case 'contentFeed': {
      if (
        !b.collection ||
        !Object.hasOwn(collections, b.collection) ||
        !site.enabledModules.includes(b.collection)
      )
        return null
      // The route has already resolved its page and publication status at this point.
      return (
        <Suspense
          fallback={
            <div className="wrap section" role="status">
              Loading {b.collection}…
            </div>
          }
        >
          <ContentFeed block={b} collection={b.collection} />
        </Suspense>
      )
    }
    case 'contactForm':
      return (
        <section className="wrap section contact-layout">
          <div>
            <h2>{b.heading}</h2>
            {b.body && <p className="section-intro">{b.body}</p>}
          </div>
          <ContactForm
            kind={b.kind || 'contact'}
            organisation={site.organisation.name}
          />
        </section>
      )
    default:
      return null
  }
}

async function ContentFeed({
  block,
  collection,
}: {
  block: Block
  collection: NonNullable<Block['collection']>
}) {
  const records = (await getContent(collection)).slice(
    0,
    Number(block.limit) === 6 ? 6 : 3,
  )
  return (
    <section className="wrap section feed-section">
      <Eyebrow>{block.eyebrow}</Eyebrow>
      <div className="section-heading">
        <h2>{block.heading || collections[collection].label}</h2>
        {records.length > 0 && (
          <ActionLink href={`/${collection}`}>All {collection}</ActionLink>
        )}
      </div>
      {records.length ? (
        <ContentCards records={records} collection={collection} />
      ) : (
        <p className="empty-note">No {collection} have been published yet.</p>
      )}
    </section>
  )
}

export function PageBlocks({
  page,
  site,
}: {
  page: PageRecord
  site: SiteContext
}) {
  const blocks = (page.layout || []).filter(
    (b): b is Block => b && typeof b.blockType === 'string',
  )
  return (
    <>
      {blocks[0]?.blockType !== 'hero' && (
        <header className="page-intro">
          <div className="wrap">
            <h1>{page.title}</h1>
            {page.summary && <p>{page.summary}</p>}
          </div>
        </header>
      )}
      {blocks.map((block, i) => (
        <BlockView
          key={block.id || i}
          block={block}
          site={site}
          lead={i === 0}
          home={page.slug === 'home'}
        />
      ))}
    </>
  )
}
