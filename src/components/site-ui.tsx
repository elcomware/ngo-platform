import { ArrowRight, ArrowUpRight } from 'lucide-react'
import type { ReactNode } from 'react'
import type { MediaRecord, PublicCollection, SiteContext } from '@/lib/site'
import { isSafeHref } from '@/platform/links'

export const collections: Record<
  PublicCollection,
  { label: string; singular: string }
> = {
  programmes: { label: 'Programmes', singular: 'Programme' },
  stories: { label: 'Stories', singular: 'Story' },
  events: { label: 'Events', singular: 'Event' },
  resources: { label: 'Resources', singular: 'Resource' },
  team: { label: 'Team', singular: 'Team profile' },
  partners: { label: 'Partners', singular: 'Partner' },
}

export function isCollection(slug: string): slug is PublicCollection {
  return Object.hasOwn(collections, slug)
}

export function visibleHref(url: string, site: SiteContext): boolean {
  if (!isSafeHref(url)) return false
  const segment = url.split(/[?#]/, 1)[0].split('/')[1]
  return (
    !url.startsWith('/') ||
    !segment ||
    !isCollection(segment) ||
    segment === 'partners' ||
    site.enabledModules.includes(segment)
  )
}

export function ActionLink({
  href,
  children,
  kind = 'text',
}: {
  href?: string
  children?: ReactNode
  kind?: 'text' | 'primary' | 'accent' | 'quiet'
}) {
  if (!href || !isSafeHref(href) || !children) return null
  const Icon = /^https?:/i.test(href) ? ArrowUpRight : ArrowRight
  return (
    <a className={`action action--${kind}`} href={href}>
      {children}
      <Icon aria-hidden="true" size={17} strokeWidth={1.8} />
    </a>
  )
}

export function Eyebrow({ children }: { children?: ReactNode }) {
  if (!children) return null
  return (
    <p className="eyebrow">
      <span aria-hidden="true" />
      {children}
    </p>
  )
}

export function mediaUrl(media?: MediaRecord | null): string | undefined {
  const url = media?.url
  return url &&
    (url.startsWith('/') || /^https?:\/\//i.test(url)) &&
    isSafeHref(url)
    ? url
    : undefined
}

export function Picture({
  media,
  className,
  priority = false,
}: {
  media: MediaRecord
  className?: string
  priority?: boolean
}) {
  const src = mediaUrl(media)
  if (!src) return null
  return (
    <img
      className={className}
      src={src}
      alt={media.alt || ''}
      width={media.width}
      height={media.height}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding="async"
    />
  )
}

export function Wordmark({ organisation }: Pick<SiteContext, 'organisation'>) {
  return (
    <a className="wordmark" href="/" aria-label={`${organisation.name} home`}>
      {organisation.logo && mediaUrl(organisation.logo) ? (
        <Picture
          media={{ ...organisation.logo, alt: '' }}
          className="brand-logo"
        />
      ) : (
        <span className="brand-mark" aria-hidden="true" />
      )}
      <span>{organisation.shortName || organisation.name}</span>
    </a>
  )
}
