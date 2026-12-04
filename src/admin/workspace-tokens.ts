import type { ThemeSettings } from '../platform/theme'
import { resolveTheme } from '../platform/theme'

function darken(hex: string): string {
  // A visually quiet foundation derived only from the validated NGO primary.
  // All three public brand presets remain high-contrast against white text.
  return '#' + [1, 3, 5].map((index) => Math.round(parseInt(hex.slice(index, index + 2), 16) * 0.58)
    .toString(16).padStart(2, '0')).join('')
}

/**
 * The Payload workspace consumes the same validated, versioned design contract
 * as the public website. NGO data cannot inject arbitrary CSS selectors.
 */
export function workspaceTokens(branding: ThemeSettings = {}): Record<string, string> {
  const { css, settings } = resolveTheme(branding)
  return {
    '--ngo-brand': css['--color-primary'],
    '--ngo-deep': darken(css['--color-primary']),
    '--ngo-brand-ink': css['--color-primary-contrast'],
    '--ngo-highlight': css['--color-accent'],
    '--ngo-highlight-ink': css['--color-accent-contrast'],
    '--ngo-ring': css['--color-focus'],
    '--ngo-heading-font': css['--font-heading'],
    '--ngo-body-font': css['--font-body'],
    '--ngo-radius-sm': css['--radius-sm'],
    '--ngo-radius-md': css['--radius-md'],
    '--ngo-radius-lg': css['--radius-lg'],
    '--ngo-space': settings.density === 'compact' ? '14px' : '20px',
    '--ngo-space-lg': settings.density === 'compact' ? '24px' : '32px',
    '--ngo-max-content': settings.contentWidth === 'standard' ? '1160px' : '1480px',
  }
}

/** Only whitelist-resolved colors, fonts and sizes enter a style element. */
export function workspaceStyleSheet(branding: ThemeSettings = {}): string {
  const declarations = Object.entries(workspaceTokens(branding))
    .map(([name, value]) => name + ':' + value + ';')
    .join('')
  return ':root{' + declarations + '}'
}
