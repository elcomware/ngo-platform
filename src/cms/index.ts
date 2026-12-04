import type { CollectionConfig } from 'payload'
import { roles, users } from './accounts'
import { auditLog } from './audit'
import { enquiries, publicMedia, publishedCollections } from './content'

export { contentBlocks } from './blocks'
export { globals } from './globals'
export { resolvePrincipal } from './access'
export const collections: CollectionConfig[] = [
  users,
  roles,
  publicMedia,
  ...publishedCollections,
  enquiries,
  auditLog,
]
