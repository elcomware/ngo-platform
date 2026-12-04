import { can, type Principal } from '../platform/permissions'
import type { WorkspaceNavItem, WorkspaceNavSection } from './WorkspaceNavigationClient'

export function workspaceNavSections(principal: Principal | null): WorkspaceNavSection[] {
  if (!principal) return []
  const groups: WorkspaceNavSection[] = []
  const website: WorkspaceNavItem[] = [{ label: 'Overview', href: '/admin', icon: 'overview' }]
  if (can(principal, 'content.edit')) website.push(
    { label: 'Website pages', href: '/admin/collections/pages/workspace', icon: 'pages' },
    { label: 'Programmes', href: '/admin/collections/programmes', icon: 'programmes' },
    { label: 'Stories & updates', href: '/admin/collections/stories', icon: 'stories' },
    { label: 'Events', href: '/admin/collections/events', icon: 'events' },
    { label: 'Resources', href: '/admin/collections/resources', icon: 'resources' },
    { label: 'Team members', href: '/admin/collections/team', icon: 'team' },
    { label: 'Partners', href: '/admin/collections/partners', icon: 'partners' },
  )
  if (can(principal, 'media.manage'))
    website.push({ label: 'Media library', href: '/admin/collections/media', icon: 'media' })
  groups.push({ name: 'Website & content', items: website })

  const engagement: WorkspaceNavItem[] = []
  if (can(principal, 'enquiries.read') || can(principal, 'enquiries.manage'))
    engagement.push({ label: 'Enquiries', href: '/admin/collections/enquiries', icon: 'inbox' })
  if (can(principal, 'integrations.inspect'))
    engagement.push({ label: 'Existing systems', href: '/admin#ngo-external-systems', icon: 'integrations' })
  if (engagement.length) groups.push({ name: 'Engagement', items: engagement })

  const config: WorkspaceNavItem[] = []
  if (can(principal, 'branding.manage'))
    config.push({ label: 'Design & branding', href: '/admin/globals/branding', icon: 'branding' })
  if (can(principal, 'organisation.manage'))
    config.push({ label: 'Organisation', href: '/admin/globals/organisation', icon: 'organisation' })
  if (can(principal, 'navigation.manage'))
    config.push({ label: 'Site navigation', href: '/admin/globals/navigation', icon: 'navigation' })
  if (can(principal, 'modules.manage'))
    config.push({ label: 'Modules', href: '/admin/globals/platform-settings', icon: 'settings' })
  if (principal.owner) config.push(
    { label: 'Staff accounts', href: '/admin/collections/users', icon: 'users' },
    { label: 'Roles & access', href: '/admin/collections/roles', icon: 'roles' },
  )
  if (can(principal, 'audit.read'))
    config.push({ label: 'Audit trail', href: '/admin/collections/audit-log', icon: 'audit' })
  if (config.length) groups.push({ name: 'Configuration', items: config })
  return groups
}
