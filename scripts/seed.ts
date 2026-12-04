import 'dotenv/config'
import { basename } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import {
  getPayload,
  type Payload,
  type RequiredDataFromCollectionSlug,
} from 'payload'
import type { User } from '../src/payload-types'
import { demoContent } from '../src/seed/content'
import { demoPages } from '../src/seed/pages'

class SeedConfigurationError extends Error {}
type Counts = { created: number; preserved: number }
type SeedCollection =
  'pages' | 'programmes' | 'stories' | 'resources' | 'events'

const roles: RequiredDataFromCollectionSlug<'roles'>[] = [
  {
    name: 'Publisher',
    slug: 'publisher',
    permissions: ['content.edit', 'content.publish', 'media.manage'],
  },
  {
    name: 'Editor',
    slug: 'editor',
    permissions: ['content.edit', 'media.manage'],
  },
  {
    name: 'Brand manager',
    slug: 'brand-manager',
    permissions: ['branding.manage', 'navigation.manage', 'media.manage'],
  },
  {
    name: 'Enquiries manager',
    slug: 'enquiries-manager',
    permissions: ['enquiries.read', 'enquiries.manage'],
  },
]

async function seedRoles(payload: Payload, owner: User, counts: Counts) {
  for (const role of roles) {
    const existing = await payload.count({
      collection: 'roles',
      where: { slug: { equals: role.slug } },
      user: owner,
      overrideAccess: false,
    })
    if (existing.totalDocs) {
      counts.preserved++
    } else {
      await payload.create({
        collection: 'roles',
        data: role,
        user: owner,
        overrideAccess: false,
      })
      counts.created++
    }
  }
}

async function seedMedia(
  payload: Payload,
  owner: User,
  counts: Counts,
  asset: string,
  alt: string,
  sourceType: 'generated' | 'original',
) {
  const filePath = fileURLToPath(new URL(`../public/${asset}`, import.meta.url))
  const result = await payload.find({
    collection: 'media',
    depth: 0,
    limit: 1,
    user: owner,
    overrideAccess: false,
    where: { filename: { equals: basename(filePath) } },
  })
  if (result.docs[0]) {
    counts.preserved++
    return result.docs[0].id
  }
  const created = await payload.create({
    collection: 'media',
    filePath,
    depth: 0,
    user: owner,
    overrideAccess: false,
    data: {
      alt,
      sourceType,
      credit:
        sourceType === 'original'
          ? 'Elcomware'
          : 'AI-generated illustration for the Common Ground demonstration',
      caption:
        sourceType === 'original'
          ? 'Printable community activity planning worksheet.'
          : 'Illustrative scene from a fictional organisation. No real participants are depicted.',
      sourceReference: `Repository asset public/${asset}.`,
    },
  })
  counts.created++
  return created.id
}

async function seedRecords(
  payload: Payload,
  owner: User,
  counts: Counts,
  collection: SeedCollection,
  rows: RequiredDataFromCollectionSlug<SeedCollection>[],
) {
  for (const data of rows) {
    // Include the newest draft so an editor's unfinished page is preserved as well.
    const existing = await payload.find({
      collection,
      depth: 0,
      limit: 1,
      draft: true,
      user: owner,
      overrideAccess: false,
      where: { slug: { equals: data.slug } },
      select: { slug: true },
    })
    if (existing.docs.length) {
      counts.preserved++
    } else {
      await payload.create({
        collection,
        data: { ...data, _status: 'published' },
        depth: 0,
        user: owner,
        overrideAccess: false,
        draft: false,
      })
      counts.created++
    }
  }
}

async function seedGlobals(payload: Payload, owner: User, counts: Counts) {
  const options = { user: owner, overrideAccess: false, depth: 0 } as const
  const identity = await payload.findGlobal({
    slug: 'organisation',
    ...options,
  })
  if (identity.name?.trim()) {
    counts.preserved += 4
    return
  }
  const branding = await payload.findGlobal({ slug: 'branding', ...options })
  if (!branding.updatedAt) {
    await payload.updateGlobal({
      slug: 'branding',
      ...options,
      data: {
        preset: 'forest',
        headingFont: 'editorial',
        radius: 'soft',
        density: 'comfortable',
        contentWidth: 'wide',
        headerLayout: 'split',
        colorMode: 'light',
      },
    })
    counts.created++
  } else counts.preserved++

  const navigation = await payload.findGlobal({
    slug: 'navigation',
    ...options,
  })
  if (
    !navigation.updatedAt &&
    !navigation.headerLinks?.length &&
    !navigation.footerLinks?.length &&
    !navigation.primaryHref &&
    !navigation.primaryLabel
  ) {
    const headerLinks = [
      { label: 'About', href: '/about' },
      { label: 'Programmes', href: '/programmes' },
      { label: 'Stories', href: '/stories' },
      { label: 'Events', href: '/events' },
      { label: 'Resources', href: '/resources' },
    ]
    await payload.updateGlobal({
      slug: 'navigation',
      ...options,
      data: {
        headerLinks,
        primaryLabel: 'Get involved',
        primaryHref: '/get-involved',
        footerLinks: [
          ...headerLinks,
          { label: 'Contact', href: '/contact' },
          { label: 'Privacy', href: '/privacy' },
          { label: 'Accessibility', href: '/accessibility' },
        ],
      },
    })
    counts.created++
  } else counts.preserved++

  const settings = await payload.findGlobal({
    slug: 'platform-settings',
    ...options,
  })
  if (!settings.updatedAt) {
    await payload.updateGlobal({
      slug: 'platform-settings',
      ...options,
      data: {
        enabledModules: ['programmes', 'stories', 'events', 'resources'],
      },
    })
    counts.created++
  } else counts.preserved++

  // Last write: the identity is the completion marker for initial global configuration.
  await payload.updateGlobal({
    slug: 'organisation',
    ...options,
    data: {
      name: 'Common Ground',
      shortName: 'Common Ground',
      tagline: 'Rooted in community',
      mission:
        'We connect people, ideas and practical support to help communities shape a brighter future.',
      contactEmail: 'hello@commonground.example',
      footerText:
        'Community-led growing, learning and neighbourhood projects. A fictional organisation for this demonstration.',
      demoMode: true,
    },
  })
  counts.created++
}

function requireOptIn() {
  if (process.env.ALLOW_DEMO_SEED !== 'true')
    throw new SeedConfigurationError(
      'Set ALLOW_DEMO_SEED=true to install the fictional Common Ground demonstration.',
    )
}

export async function seedDemo(payload: Payload): Promise<Counts> {
  requireOptIn()
  // Each individual create commits with its audit event. Concurrent seed invocations
  // wait here, and interrupted invocations can restart without replacing staff edits.
  const lock = await payload.db.pool.connect()
  try {
    await lock.query('SELECT pg_advisory_lock(904301, 2)')
    const organisation = await payload.findGlobal({
      slug: 'organisation',
      user: null,
      overrideAccess: false,
      depth: 0,
    })
    if (organisation.demoMode === false)
      throw new SeedConfigurationError(
        'Demo mode is disabled for this organisation. Demonstration records cannot be seeded here.',
      )
    const owners = await payload.find({
      collection: 'users',
      where: { owner: { equals: true } },
      sort: 'id',
      depth: 0,
      limit: 1,
      overrideAccess: true,
    })
    const storedOwner = owners.docs[0]
    if (!storedOwner)
      throw new SeedConfigurationError(
        'Bootstrap the first owner before running the demonstration seed.',
      )
    const owner: User = { ...storedOwner, collection: 'users' }
    const counts: Counts = { created: 0, preserved: 0 }
    await seedRoles(payload, owner, counts)
    const garden = await seedMedia(
      payload,
      owner,
      counts,
      'images/community-hero.webp',
      'AI-generated illustration of neighbours tending plants in a shared garden.',
      'generated',
    )
    const learning = await seedMedia(
      payload,
      owner,
      counts,
      'images/community-learning.webp',
      'AI-generated illustration of neighbours working together at a community learning table.',
      'generated',
    )
    const worksheet = await seedMedia(
      payload,
      owner,
      counts,
      'resources/community-activity-worksheet.pdf',
      'Printable worksheet for planning a shared community activity.',
      'original',
    )
    const { programmes, stories, resources, events } = demoContent(
      garden,
      learning,
      worksheet,
    )
    await seedRecords(payload, owner, counts, 'programmes', programmes)
    await seedRecords(payload, owner, counts, 'stories', stories)
    await seedRecords(payload, owner, counts, 'resources', resources)
    await seedRecords(payload, owner, counts, 'events', events)
    await seedRecords(
      payload,
      owner,
      counts,
      'pages',
      demoPages(garden, learning),
    )
    await seedGlobals(payload, owner, counts)
    return counts
  } finally {
    // Closing this dedicated connection releases even a lock acquired just before an error.
    lock.release(true)
  }
}

async function main() {
  requireOptIn()
  const { default: config } = await import('../src/payload.config')
  const payload = await getPayload({ config })
  try {
    const { created, preserved } = await seedDemo(payload)
    console.log(
      `Demonstration seed complete. Created ${created} records or settings and preserved ${preserved}.`,
    )
  } finally {
    await payload.destroy()
  }
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main().catch((error) => {
    console.error(
      error instanceof SeedConfigurationError
        ? error.message
        : 'Demonstration seed failed. Check the database, migration, media storage and owner configuration.',
    )
    process.exitCode = 1
  })
}
