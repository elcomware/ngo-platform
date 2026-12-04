import type {
  CollectionAfterOperationHook,
  CollectionConfig,
  GlobalAfterChangeHook,
  PayloadRequest,
} from 'payload'
import { hasPermission } from './access'
import { text } from './fields'

async function record(req: PayloadRequest, action: string, collection: string, documentId: unknown) {
  await req.payload.create({
    collection: 'audit-log',
    overrideAccess: true,
    req,
    depth: 0,
    data: {
      action,
      collection,
      documentId: String(documentId),
      actor: req.user?.id == null ? null : String(req.user.id),
      timestamp: new Date().toISOString(),
    },
  })
}

// Payload completes password recovery outside the ordinary collection change hooks.
// Use the affected account from the result, even when recovery began anonymously.
export const auditPasswordReset: CollectionAfterOperationHook = async ({ operation, result, req }) => {
  if (operation !== 'resetPassword') return
  const id = result.user?.id
  if (typeof id !== 'number' && typeof id !== 'string')
    throw new Error('Password reset returned no account ID.')
  await record(req, 'password-reset', 'users', id)
}

export const auditChanges: NonNullable<CollectionConfig['hooks']> = {
  afterChange: [
    async ({ collection, doc, operation, req }) => {
      await record(req, operation, collection.slug, doc.id)
      return doc
    },
  ],
  afterDelete: [
    async ({ collection, doc, id, req }) => {
      await record(req, 'delete', collection.slug, id)
      return doc
    },
  ],
}
export const auditGlobal: GlobalAfterChangeHook = async ({ global, doc, req }) => {
  await record(req, 'update', global.slug, global.slug)
  return doc
}

const deny = () => false
export const auditLog: CollectionConfig = {
  slug: 'audit-log',
  labels: { singular: 'Audit event', plural: 'Audit log' },
  admin: {
    group: 'Administration',
    useAsTitle: 'action',
    defaultColumns: ['timestamp', 'collection', 'action', 'documentId', 'actor'],
    description: 'Change metadata. Actor IDs are preserved when accounts are removed.',
  },
  defaultSort: '-timestamp',
  timestamps: false,
  access: { read: hasPermission('audit.read'), create: deny, update: deny, delete: deny },
  fields: [
    text('action', 40, true),
    text('collection', 80, true),
    text('documentId', 160, true),
    text('actor', 160),
    { name: 'timestamp', type: 'date', required: true, index: true },
  ],
}
