import { APIError, type CollectionConfig, type Field } from 'payload'
import { hasPermission, protectPublication, publishAccess, publishedRead } from './access'
import { auditChanges } from './audit'
import { contentBlocks } from './blocks'
import { href, image, media, paragraph, rich, select, slugField, text } from './fields'

type PublishedSlug = 'pages' | 'programmes' | 'stories' | 'events' | 'resources' | 'team' | 'partners'
function published(slug: PublishedSlug, fields: Field[]): CollectionConfig {
  return {
    slug,
    admin: {
      group: 'Publishing',
      useAsTitle: 'title',
      defaultColumns: ['title', '_status', 'updatedAt'],
      description:
        'Save a draft for review. Publishing makes this content visible on the public website.',
      ...(slug === 'pages'
        ? {
            components: { views: { workspace: { Component: '/admin/PagesWorkspace#PagesWorkspace', path: '/workspace', exact: true } } },
            preview: (doc: Record<string, unknown>) =>
              typeof doc.slug === 'string'
                ? `/api/preview?collection=pages&slug=${encodeURIComponent(doc.slug)}`
                : null,
          }
        : {}),
    },
    access: {
      read: publishedRead,
      readVersions: hasPermission('content.edit'),
      create: hasPermission('content.edit'),
      update: hasPermission('content.edit'),
      delete: publishAccess,
    },
    hooks: { ...auditChanges, beforeOperation: [protectPublication] },
    versions: { drafts: { validate: true }, maxPerDoc: 30 },
    fields: [
      { ...text('title', 200, true), localized: true },
      slugField(),
      { ...paragraph('summary', 1000), localized: true },
      ...fields,
    ],
  }
}
const article = () => [image(), { ...rich('body'), localized: true }]
export const publishedCollections: CollectionConfig[] = [
  published('pages', [
    { name: 'layout', label: 'Page sections', type: 'blocks', localized: true, blocks: contentBlocks, maxRows: 60,
      admin: { initCollapsed: true, description: 'Choose a section from the visual library. Expand to edit, or reorder sections to compose the page.' } },
    {
      name: 'seo',
      type: 'group',
      localized: true,
      label: 'Search and sharing',
      fields: [text('title', 100), paragraph('description', 320), image()],
    },
  ]),
  published('programmes', [...article(), text('category', 120)]),
  published('stories', article()),
  published('events', [
    ...article(),
    { name: 'startsAt', type: 'date', required: true, index: true },
    {
      name: 'endsAt',
      type: 'date',
      validate: (value, { siblingData }) => {
        if (!value) return true
        const start = (siblingData as { startsAt?: string }).startsAt
        return (
          !start ||
          new Date(value).getTime() >= Date.parse(start) ||
          'The end must be on or after the start.'
        )
      },
    },
    text('location', 240),
  ]),
  published('resources', [
    ...article(),
    { ...media('document'), filterOptions: { mimeType: { equals: 'application/pdf' } } },
    text('resourceType', 120),
  ]),
  published('team', [...article(), text('roleTitle', 160)]),
  published('partners', [...article(), href('website')]),
]

export const publicMedia: CollectionConfig = {
  slug: 'media',
  admin: {
    group: 'Publishing',
    useAsTitle: 'filename',
    description:
      'Public website files only. Upload cleared images or public PDFs, up to 20 MiB. Every uploaded file is publicly accessible.',
  },
  access: {
    read: () => true,
    create: hasPermission('media.manage'),
    update: hasPermission('media.manage'),
    delete: hasPermission('media.manage'),
  },
  hooks: {
    ...auditChanges,
    beforeOperation: [
      ({ operation, req }) => {
        if (
          (operation === 'create' || operation === 'update') &&
          req.file &&
          req.file.size > 20 * 1024 * 1024
        )
          throw new APIError('Maximum upload size is 20 MiB.', 413)
      },
    ],
  },
  upload: {
    staticDir: 'media',
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'application/pdf'],
    pasteURL: false,
    modifyResponseHeaders: ({ headers }) => {
      headers.set('X-Content-Type-Options', 'nosniff')
      return headers
    },
  },
  fields: [
    { ...text('alt', 500, true), localized: true },
    { ...paragraph('caption', 1000), localized: true },
    text('credit', 240),
    select('sourceType', ['original', 'generated', 'licensed'], 'original'),
    paragraph('sourceReference', 1200),
  ],
}

export const enquiries: CollectionConfig = {
  slug: 'enquiries',
  admin: {
    group: 'Engagement',
    useAsTitle: 'name',
    defaultColumns: ['name', 'kind', 'createdAt'],
    description: 'Messages submitted through the website. Access is limited to authorised staff.',
  },
  access: {
    create: () => false,
    read: async (args) =>
      (await hasPermission('enquiries.read')(args)) || (await hasPermission('enquiries.manage')(args)),
    update: hasPermission('enquiries.manage'),
    delete: hasPermission('enquiries.manage'),
  },
  hooks: auditChanges,
  fields: [
    text('name', 160, true),
    { name: 'email', type: 'email', required: true },
    paragraph('message', 5000),
    select('kind', ['contact', 'volunteer', 'newsletter'], 'contact'),
    {
      name: 'consent',
      type: 'checkbox',
      required: true,
      validate: (value) => value === true || 'Consent is required.',
    },
  ],
}
