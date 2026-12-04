import type { ReactNode } from 'react'
import { isSafeHref } from '@/platform/links'
import { isCollection } from './site-ui'

type RNode = Record<string, unknown>

function object(value: unknown): RNode {
  return value && typeof value === 'object' ? (value as RNode) : {}
}

function linkHref(node: RNode): string | undefined {
  const fields = object(node.fields)
  if (fields.linkType === 'internal') {
    const doc = object(fields.doc)
    const slug = object(doc.value).slug
    if (typeof slug !== 'string') return
    const path = encodeURIComponent(slug)
    if (doc.relationTo === 'pages') return slug === 'home' ? '/' : `/${path}`
    if (typeof doc.relationTo === 'string' && isCollection(doc.relationTo))
      return `/${doc.relationTo}/${path}`
    return
  }
  const href = fields.url ?? node.url
  return typeof href === 'string' && isSafeHref(href) ? href : undefined
}

function renderNode(value: unknown, index: number): ReactNode {
  const node = object(value)
  const children = Array.isArray(node.children)
    ? node.children.map(renderNode)
    : null
  switch (node.type) {
    case 'text': {
      let text: ReactNode = typeof node.text === 'string' ? node.text : ''
      const format = Number(node.format)
      if (format & 1) text = <strong>{text}</strong>
      if (format & 2) text = <em>{text}</em>
      if (format & 4) text = <s>{text}</s>
      if (format & 8) text = <u>{text}</u>
      if (format & 16) text = <code>{text}</code>
      if (format & 32) text = <sub>{text}</sub>
      if (format & 64) text = <sup>{text}</sup>
      return <span key={index}>{text}</span>
    }
    case 'linebreak':
      return <br key={index} />
    case 'tab':
      return ' '
    case 'paragraph':
      return <p key={index}>{children}</p>
    case 'heading': {
      const Heading =
        node.tag === 'h4' || node.tag === 'h5' || node.tag === 'h6'
          ? node.tag
          : node.tag === 'h3'
            ? 'h3'
            : 'h2'
      return <Heading key={index}>{children}</Heading>
    }
    case 'quote':
      return <blockquote key={index}>{children}</blockquote>
    case 'list':
      return node.listType === 'number' ? (
        <ol
          key={index}
          start={typeof node.start === 'number' ? node.start : undefined}
        >
          {children}
        </ol>
      ) : (
        <ul key={index}>{children}</ul>
      )
    case 'listitem':
      return <li key={index}>{children}</li>
    case 'horizontalrule':
      return <hr key={index} />
    case 'link':
    case 'autolink': {
      const href = linkHref(node)
      return href ? (
        <a key={index} href={href}>
          {children}
        </a>
      ) : (
        <span key={index}>{children}</span>
      )
    }
    case 'upload': {
      const media = object(node.value)
      if (
        typeof media.url !== 'string' ||
        !isSafeHref(media.url) ||
        typeof media.mimeType !== 'string' ||
        !media.mimeType.startsWith('image/')
      )
        return null
      return (
        <img
          key={index}
          src={media.url}
          alt={typeof media.alt === 'string' ? media.alt : ''}
          loading="lazy"
        />
      )
    }
    default:
      return children
  }
}

export function RichText({ value }: { value: unknown }) {
  const root = object(object(value).root)
  if (!Array.isArray(root.children) || !root.children.length) return null
  return <div className="prose">{root.children.map(renderNode)}</div>
}
