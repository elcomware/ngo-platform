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

export const contentBlocks: Block[] = [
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
