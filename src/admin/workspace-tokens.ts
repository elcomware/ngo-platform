import type { ThemeSettings } from '../platform/theme'
import { resolveTheme } from '../platform/theme'

function darken(hex: string): string {
  // Restrained navigation colour derived only from the validated NGO primary.
  return '#' + [1, 3, 5].map((index) => Math.round(parseInt(hex.slice(index, index + 2), 16) * 0.58)
    .toString(16).padStart(2, '0')).join('')
}

/** An NGO controls the brand; the staff UI retains a disciplined component scale. */
export function workspaceTokens(branding: ThemeSettings = {}): Record<string, string> {
  const { css, settings } = resolveTheme(branding)
  // Tight, related corner radii, not three independently expanding presets.
  // The website remains free to use the larger editorial radii from resolveTheme.
  const corners = {
    square: ['0px', '0px', '0px'],
    soft: ['4px', '8px', '12px'],
    round: ['6px', '10px', '16px'],
  }[settings.radius ?? 'soft']
  return {
    '--ngo-brand': css['--color-primary'],
    '--ngo-deep': darken(css['--color-primary']),
    '--ngo-brand-ink': css['--color-primary-contrast'],
    '--ngo-highlight': css['--color-accent'],
    '--ngo-highlight-ink': css['--color-accent-contrast'],
    '--ngo-ring': css['--color-focus'],
    // All staff-facing surfaces use one legible sans-serif family. Marketing
    // headings on the public site may still use the NGO's editorial font.
    '--ngo-heading-font': css['--font-body'],
    '--ngo-body-font': css['--font-body'],
    '--ngo-radius-sm': corners[0],
    '--ngo-radius-md': corners[1],
    '--ngo-radius-lg': corners[2],
    '--ngo-space': settings.density === 'compact' ? '14px' : '20px',
    '--ngo-space-lg': settings.density === 'compact' ? '24px' : '32px',
    '--ngo-max-content': settings.contentWidth === 'standard' ? '1160px' : '1480px',
  }
}

/** Allowlisted values only: no CMS data may inject arbitrary CSS rules. */
export function workspaceStyleSheet(branding: ThemeSettings = {}): string {
  const declarations = Object.entries(workspaceTokens(branding))
    .map(([name, value]) => name + ':' + value + ';')
    .join('')
  return ':root{' + declarations + '}'
}
