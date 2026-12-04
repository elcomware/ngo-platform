import { sql, type PostgresAdapter } from '@payloadcms/db-postgres'
import {
  APIError,
  Forbidden,
  type Access,
  type CollectionBeforeOperationHook,
  type CollectionConfig,
  type FieldAccess,
  type PayloadRequest,
} from 'payload'
import { canChangeGrants, grantsChanged, permissions, type RecordID } from '../platform/permissions'
import { ownerOnly, resolvePrincipal } from './access'
import { auditChanges, auditPasswordReset } from './audit'
import { slugField, text } from './fields'
import { passwordMessage, validPassword } from './password'

const selfOrOwner: Access = async ({ req }) => {
  const principal = await resolvePrincipal(req)
  return principal?.owner || (!!principal && { id: { equals: principal.id } })
}
const editGrants: FieldAccess = async ({ id, req }) => {
  const principal = await resolvePrincipal(req)
  return id === undefined ? principal?.owner === true : canChangeGrants(principal, id)
}

// Serialize membership changes in the *same* transaction as the eventual write.
// Re-read the actor after taking the lock so two owners cannot remove each other.
async function lockMembership(req: PayloadRequest) {
  const transactionID = await req.transactionID
  const session = transactionID == null ? undefined : req.payload.db.sessions?.[transactionID]
  const db = session?.db as PostgresAdapter['sessions'][string]['db'] | undefined
  if (!db) throw new Error('Account membership changes require a PostgreSQL transaction.')
  await db.execute(sql`SELECT pg_advisory_xact_lock(904301, 1)`)
}

const protectAccounts: CollectionBeforeOperationHook = async ({
  args,
  operation,
  overrideAccess,
  req,
}) => {
  const data: Record<string, unknown> =
    'data' in args && args.data && typeof args.data === 'object' ? args.data : {}
  if (operation === 'create') {
    await lockMembership(req)
    if (
      overrideAccess &&
      req.payloadAPI === 'local' &&
      req.context.bootstrapOwner === true &&
      data.owner === true
    ) {
      const existing = await req.payload.db.findOne({ collection: 'users', req, select: { id: true } })
      if (!existing) return
    }
    if (!(await ownerOnly({ req }))) throw new Forbidden(req.t)
    return
  }
  if (operation !== 'update' && operation !== 'delete') return
  if (operation === 'update' && data.owner === undefined && data.roles === undefined) return
  if (!('id' in args) || (typeof args.id !== 'number' && typeof args.id !== 'string'))
    throw new Forbidden(req.t)
  await lockMembership(req)
  const principal = await resolvePrincipal(req)
  if (operation === 'delete') {
    if (!canChangeGrants(principal, args.id)) throw new Forbidden(req.t)
    return
  }
  const current = await req.payload.db.findOne<{ id: RecordID; owner?: boolean; roles?: unknown[] }>({
    collection: 'users',
    req,
    where: { id: { equals: args.id } },
    select: { owner: true, roles: true },
  })
  if (
    current &&
    grantsChanged(current, { owner: data.owner, roles: data.roles }) &&
    !canChangeGrants(principal, args.id)
  )
    throw new Forbidden(req.t)
}

const enforcePassword: CollectionBeforeOperationHook = ({ args, operation }) => {
  if (operation !== 'create' && operation !== 'update' && operation !== 'resetPassword') return
  const value =
    args.data && typeof args.data === 'object' && 'password' in args.data
      ? args.data.password
      : undefined
  if (operation === 'update' && (value == null || value === '')) return
  if (!validPassword(value)) throw new APIError(passwordMessage, 400)
}

export const users: CollectionConfig = {
  slug: 'users',
  auth: { maxLoginAttempts: 6, lockTime: 15 * 60 * 1000, tokenExpiration: 2 * 60 * 60 },
  admin: {
    group: 'Administration',
    useAsTitle: 'email',
    defaultColumns: ['name', 'email', 'owner'],
    description: 'Only owners may provision accounts and change another account’s access.',
  },
  disableDuplicate: true,
  disableBulkDelete: true,
  disableBulkEdit: true,
  access: {
    create: ownerOnly,
    read: selfOrOwner,
    update: selfOrOwner,
    delete: ownerOnly,
    unlock: ownerOnly,
  },
  hooks: {
    ...auditChanges,
    beforeOperation: [protectAccounts, enforcePassword],
    afterOperation: [auditPasswordReset],
  },
  fields: [
    text('name', 160, true),
    {
      name: 'owner',
      type: 'checkbox',
      defaultValue: false,
      access: { create: ownerOnly, update: editGrants },
      admin: {
        description: 'Full administration privileges. Owner status cannot be changed by its holder.',
      },
    },
    {
      name: 'roles',
      type: 'relationship',
      relationTo: 'roles',
      hasMany: true,
      access: { create: ownerOnly, update: editGrants },
    },
  ],
}

export const roles: CollectionConfig = {
  slug: 'roles',
  admin: {
    group: 'Administration',
    useAsTitle: 'name',
    description: 'Select the grants needed for this role. Changes take effect on the next request.',
  },
  access: { create: ownerOnly, update: ownerOnly, delete: ownerOnly, read: ownerOnly },
  hooks: auditChanges,
  fields: [
    text('name', 120, true),
    slugField(),
    { name: 'permissions', type: 'select', hasMany: true, options: [...permissions] },
  ],
}
