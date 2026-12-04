export const permissions = [
  'content.edit',
  'content.publish',
  'media.manage',
  'organisation.manage',
  'branding.manage',
  'navigation.manage',
  'modules.manage',
  'enquiries.read',
  'enquiries.manage',
  'audit.read',
  'integrations.inspect',
  'constituents.read',
] as const

export type Permission = (typeof permissions)[number]
export type RecordID = number | string
export interface Principal {
  id: RecordID
  owner: boolean
  permissions: ReadonlySet<string>
}

export function can(principal: Principal | null, permission: Permission): boolean {
  return !!principal && (principal.owner || principal.permissions.has(permission))
}

export function canPublish(principal: Principal | null): boolean {
  return can(principal, 'content.edit') && can(principal, 'content.publish')
}

/** Only an explicit draft save can be delegated to an editor without publication rights. */
export function publicationDecision(
  principal: Principal | null,
  intent: {
    draft?: boolean
    status?: unknown
    publicationOperation?: boolean
  },
): 'allow' | 'draft' | 'deny' {
  if (canPublish(principal)) return 'allow'
  if (!can(principal, 'content.edit') || intent.publicationOperation || intent.status === 'published')
    return 'deny'
  return intent.status === 'draft' || (intent.draft === true && intent.status === undefined)
    ? 'draft'
    : 'deny'
}

export function relationshipID(value: unknown): RecordID | undefined {
  if (typeof value === 'number' || typeof value === 'string') return value
  if (value && typeof value === 'object' && 'id' in value) {
    if (typeof value.id === 'number' || typeof value.id === 'string') return value.id
  }
  return undefined
}

function normalizedRoleIDs(roles: unknown): string[] {
  if (!Array.isArray(roles)) return []
  return roles.map((role) => String(relationshipID(role))).sort()
}

export function grantsChanged(
  current: { owner?: unknown; roles?: unknown },
  data: { owner?: unknown; roles?: unknown },
): boolean {
  if (data.owner !== undefined && data.owner !== Boolean(current.owner)) return true
  if (data.roles === undefined) return false
  const before = normalizedRoleIDs(current.roles)
  const after = normalizedRoleIDs(data.roles)
  return before.length !== after.length || before.some((id, i) => id !== after[i])
}

export function canChangeGrants(principal: Principal | null, target: RecordID): boolean {
  return principal?.owner === true && String(principal.id) !== String(target)
}
