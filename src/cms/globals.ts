import type { Field, GlobalConfig } from 'payload'
import type { Permission } from '../platform/permissions'
import { validateHexColor } from '../platform/theme'
import { hasPermission } from './access'
import { auditGlobal } from './audit'
import { href, image, paragraph, select, text } from './fields'

function setting(
  slug: string,
  label: string,
  description: string,
  permission: Permission,
  fields: Field[],
): GlobalConfig {
  return {
    slug,
    label,
    admin: { group: 'Website settings', description },
    access: { read: () => true, update: hasPermission(permission) },
    hooks: { afterChange: [auditGlobal] },
    fields,
  }
}

const links = (name: string, maxRows: number): Field => ({
  name,
  type: 'array',
  localized: true,
  maxRows,
  fields: [text('label', 80, true), href('href', true)],
})
export const globals: GlobalConfig[] = [
  setting(
    'organisation',
    'Organisation',
    'Public identity, contact details, and information used in the site footer.',
    'organisation.manage',
    [
      text('name', 160, true),
      text('shortName', 80),
      { ...text('tagline', 200), localized: true },
      { ...paragraph('mission'), localized: true },
      { name: 'contactEmail', type: 'email', required: true },
      text('phone', 80),
      paragraph('address', 600),
      image('logo'),
      { ...paragraph('footerText', 900), localized: true },
      href('donationUrl'),
      {
        name: 'demoMode',
        type: 'checkbox',
        defaultValue: true,
        admin: { description: 'Mark fictional demonstration content for visitors.' },
      },
    ],
  ),
  setting(
    'branding',
    'Branding',
    'Choose a theme and optional six-digit hexadecimal colour overrides.',
    'branding.manage',
    [
      select('preset', ['forest', 'ocean', 'earth'], 'forest'),
      ...['primaryColor', 'accentColor', 'backgroundColor', 'textColor'].map((name) => ({
        ...text(name, 7),
        validate: validateHexColor,
      })),
      select('headingFont', ['editorial', 'sans'], 'editorial'),
      select('radius', ['square', 'soft', 'round'], 'soft'),
      select('density', ['comfortable', 'compact'], 'comfortable'),
      select('contentWidth', ['standard', 'wide'], 'standard'),
      select('headerLayout', ['split', 'centered'], 'split'),
      select('colorMode', ['light', 'dark'], 'light'),
    ],
  ),
  setting(
    'navigation',
    'Navigation',
    'Maintain ordered navigation links and the primary header action.',
    'navigation.manage',
    [
      links('headerLinks', 12),
      links('footerLinks', 32),
      { ...text('primaryLabel', 80), localized: true },
      href('primaryHref'),
    ],
  ),
  setting(
    'platform-settings',
    'Platform settings',
    'Choose the public website modules available in this deployment.',
    'modules.manage',
    [
      {
        name: 'enabledModules',
        type: 'select',
        hasMany: true,
        options: ['programmes', 'stories', 'events', 'resources', 'team'],
        defaultValue: ['programmes', 'stories', 'events', 'resources', 'team'],
      },
    ],
  ),
]
