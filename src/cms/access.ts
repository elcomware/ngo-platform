import type { Access, CollectionBeforeOperationHook, PayloadRequest } from 'payload'
import { Forbidden } from 'payload'
import {
  can,
  canPublish,
  publicationDecision,
  relationshipID,
  type Permission,
  type Principal,
  type RecordID,
} from '../platform/permissions'

type StoredUser = { id: RecordID; owner?: boolean; roles?: unknown[] }

// Read stored identities and grants without invoking Users.read recursively. A session
// supplies only its subject ID. Neither JWT role claims nor client-populated roles are used.
export async function resolvePrincipal(req: PayloadRequest): Promise<Principal | null> {
  if (!req.user || req.user.collection !== 'users') return null
  const user = await req.payload.db.findOne<StoredUser>({
    collection: 'users',
    req,
    where: { id: { equals: req.user.id } },
    select: { owner: true, roles: true },
  })
  if (!user) return null
  const roles = (user.roles ?? []).map(relationshipID).filter((id) => id !== undefined)
  const grants = new Set<string>()
  if (!user.owner && roles.length) {
    const result = await req.payload.db.find<{ permissions?: string[] }>({
      collection: 'roles',
      req,
      where: { id: { in: roles } },
      limit: roles.length,
      pagination: false,
      select: { permissions: true },
    })
    for (const role of result.docs) for (const grant of role.permissions ?? []) grants.add(grant)
  }
  return { id: user.id, owner: user.owner === true, permissions: grants }
}

export const hasPermission =
  (name: Permission) =>
  async ({ req }: { req: PayloadRequest }) =>
    can(await resolvePrincipal(req), name)
export const ownerOnly = async ({ req }: { req: PayloadRequest }) =>
  (await resolvePrincipal(req))?.owner === true
export const publishedRead: Access = async ({ req }) =>
  can(await resolvePrincipal(req), 'content.edit') || { _status: { equals: 'published' } }
export const publishAccess: Access = async ({ req }) => canPublish(await resolvePrincipal(req))

export const protectPublication: CollectionBeforeOperationHook = async ({
  args,
  operation,
  overrideAccess,
  req,
}) => {
  if (
    'draft' in args &&
    (operation === 'read' || operation === 'count' || operation === 'readDistinct') &&
    args.draft &&
    !overrideAccess &&
    !can(await resolvePrincipal(req), 'content.edit')
  ) {
    args.draft = false
  }
  if (operation !== 'create' && operation !== 'update' && operation !== 'restoreVersion') return
  if (overrideAccess && req.payloadAPI === 'local' && req.context.seedContent === true) return
  const principal = await resolvePrincipal(req)
  if (operation === 'restoreVersion') {
    if (!canPublish(principal)) throw new Forbidden(req.t)
    return
  }
  const decision = publicationDecision(principal, {
    draft: args.draft,
    status:
      args.data && typeof args.data === 'object' && '_status' in args.data
        ? args.data._status
        : undefined,
    publicationOperation: !!(
      args.publishAllLocales ||
      args.publishSpecificLocale ||
      ('unpublishAllLocales' in args && args.unpublishAllLocales)
    ),
  })
  if (decision === 'deny') throw new Forbidden(req.t)
  if (decision === 'draft') args.draft = true
}
