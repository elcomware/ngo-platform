import type { Block, Field } from 'payload'
import { href, image, paragraph, rich, select, text } from './fields'

const heading = () => text('heading', 160, true)
const intro = () => [text('eyebrow', 80), heading(), paragraph('body')]
const link = () => [text('linkLabel', 80), href('linkHref')]
const items = (fields: Field[], maxRows: number): Field => ({
  name: 'items',
  type: 'array',
  required: true,
  minRows: 1,
  maxRows,
  fields,
})

const blockLibrary: Block[] = [
  {
    slug: 'hero',
    fields: [
      ...intro(),
      image(),
      select('variant', ['split', 'banner', 'minimal'], 'split'),
      text('primaryLabel', 80),
      href('primaryHref'),
      text('secondaryLabel', 80),
      href('secondaryHref'),
    ],
  },
  { slug: 'richText', fields: [text('heading'), rich('content')] },
  {
    slug: 'featureGrid',
    fields: [
      ...intro(),
      select('columns', ['two', 'three'], 'three'),
      items(
        [
          text('title', 160, true),
          paragraph('description', 700),
          select('icon', ['heart', 'book', 'leaf', 'users', 'hand', 'sparkles'], 'heart'),
          href('href'),
        ],
        12,
      ),
    ],
  },
  {
    slug: 'imageText',
    fields: [...intro(), image(), select('imagePosition', ['left', 'right'], 'left'), ...link()],
  },
  {
    slug: 'stats',
    fields: [
      heading(),
      items([text('value', 40, true), text('label', 160, true), paragraph('context', 400)], 8),
    ],
  },
  {
    slug: 'callToAction',
    fields: [heading(), paragraph('body'), ...link(), select('tone', ['primary', 'soft'], 'primary')],
  },
  {
    slug: 'faq',
    fields: [heading(), items([text('question', 240, true), paragraph('answer', 2400, true)], 24)],
  },
  {
    slug: 'logoCloud',
    fields: [heading(), items([text('name', 160, true), image('logo'), href('href')], 24)],
  },
  {
    slug: 'contentFeed',
    fields: [
      text('eyebrow', 80),
      heading(),
      select('collection', ['programmes', 'stories', 'events', 'resources'], 'stories'),
      select('limit', ['3', '6'], '3'),
    ],
  },
  {
    slug: 'contactForm',
    fields: [
      heading(),
      paragraph('body'),
      select('kind', ['contact', 'volunteer', 'newsletter'], 'contact'),
    ],
  },
]

/** Visual picker metadata only: persisted slugs and fields are unchanged. */
const presentation: Record<string, { label: string; description: string; group: string }> = {
  "hero": {
    "label": "Hero section",
    "description": "Lead with a strong headline and image",
    "group": "Page introductions"
  },
  "richText": {
    "label": "Rich text",
    "description": "Formatted text and editorial content",
    "group": "Content"
  },
  "featureGrid": {
    "label": "Feature grid",
    "description": "Arrange highlights into columns",
    "group": "Content"
  },
  "imageText": {
    "label": "Image and text",
    "description": "Pair a visual with a narrative",
    "group": "Content"
  },
  "stats": {
    "label": "Impact statistics",
    "description": "Show key figures with context",
    "group": "Content"
  },
  "callToAction": {
    "label": "Call to action",
    "description": "Guide visitors to a next step",
    "group": "Engagement"
  },
  "faq": {
    "label": "Frequently asked questions",
    "description": "Answer common questions",
    "group": "Content"
  },
  "logoCloud": {
    "label": "Partner logos",
    "description": "Present supporters and partners",
    "group": "Content"
  },
  "contentFeed": {
    "label": "Content feed",
    "description": "Display recent stories or programmes",
    "group": "Dynamic content"
  },
  "contactForm": {
    "label": "Contact form",
    "description": "Collect enquiries or volunteer interest",
    "group": "Engagement"
  }
}
export const contentBlocks: Block[] = blockLibrary.map(block => {
  const meta = presentation[block.slug]
  if (!meta) return block
  return { ...block, labels: { singular: meta.label, plural: meta.label }, admin: {
    ...block.admin, group: meta.group,
    images: { thumbnail: { url: '/admin-blocks/' + block.slug + '.svg', alt: meta.description } },
  } }
})
