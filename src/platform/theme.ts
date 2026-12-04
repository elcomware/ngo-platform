import type { CSSProperties } from 'react'

export type ThemeSettings = {
  preset?: 'forest' | 'ocean' | 'earth'
  primaryColor?: string | null
  accentColor?: string | null
  backgroundColor?: string | null
  textColor?: string | null
  headingFont?: 'editorial' | 'sans'
  radius?: 'square' | 'soft' | 'round'
  density?: 'comfortable' | 'compact'
  contentWidth?: 'standard' | 'wide'
  headerLayout?: 'split' | 'centered'
  colorMode?: 'light' | 'dark'
}
export type ThemeCSS = CSSProperties & Record<string, string>

export const THEME_PRESETS = {
  forest: { primary: '#174c38', accent: '#ee7955' },
  ocean: { primary: '#164f68', accent: '#f2b544' },
  earth: { primary: '#704739', accent: '#c2ce80' },
} as const

export function isHexColor(value: unknown): boolean {
  return typeof value === 'string' && /^#[a-f\d]{6}$/i.test(value)
}
export function validateHexColor(value: unknown): true | string {
  return value == null || value === '' || isHexColor(value)
    ? true
    : 'Use a six-digit hex colour, for example #174c38.'
}
function luminance(hex: string): number {
  const components = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return (
    components[0] * 0.2126 + components[1] * 0.7152 + components[2] * 0.0722
  )
}
export function contrastRatio(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((a, b) => b - a)
  return (x + 0.05) / (y + 0.05)
}
// The brand's near-black sometimes misses 4.5:1 on a mid-tone. Black and white
// cover the full colour range, including the narrow interval around middle grey.
function readableText(background: string): string {
  if (contrastRatio('#13241c', background) >= 4.5) return '#13241c'
  if (contrastRatio('#ffffff', background) >= 4.5) return '#ffffff'
  return '#000000'
}

function suitableOnAll(
  candidate: string,
  surfaces: string[],
  minimum: number,
): boolean {
  return surfaces.every(
    (surface) => contrastRatio(candidate, surface) >= minimum,
  )
}
function pick<T extends string>(
  value: unknown,
  options: readonly T[],
  fallback: T,
): T {
  return options.includes(value as T) ? (value as T) : fallback
}
function color(value: unknown, fallback: string): string {
  return isHexColor(value) ? (value as string).toLowerCase() : fallback
}

/** Safe semantic tokens; editor data can never introduce arbitrary CSS. */
export function resolveTheme(input: ThemeSettings = {}): {
  settings: ThemeSettings
  css: ThemeCSS
} {
  const preset = pick(
    input.preset,
    ['forest', 'ocean', 'earth'] as const,
    'forest',
  )
  const colorMode = pick(input.colorMode, ['light', 'dark'] as const, 'light')
  const headingFont = pick(
    input.headingFont,
    ['editorial', 'sans'] as const,
    'editorial',
  )
  const radius = pick(
    input.radius,
    ['square', 'soft', 'round'] as const,
    'soft',
  )
  const density = pick(
    input.density,
    ['comfortable', 'compact'] as const,
    'comfortable',
  )
  const contentWidth = pick(
    input.contentWidth,
    ['standard', 'wide'] as const,
    'wide',
  )
  const headerLayout = pick(
    input.headerLayout,
    ['split', 'centered'] as const,
    'split',
  )
  const dark = colorMode === 'dark'
  const primary = color(input.primaryColor, THEME_PRESETS[preset].primary)
  const accent = color(input.accentColor, THEME_PRESETS[preset].accent)
  const background = color(input.backgroundColor, dark ? '#101b16' : '#fafbf8')
  const intendedText = color(input.textColor, dark ? '#f4f7f1' : '#13241c')
  // Inherited text crosses the page, input and alternate section backgrounds.
  // Keep all three on the same side of the black/white contrast crossover.
  const actualDark =
    contrastRatio(background, '#ffffff') >= contrastRatio(background, '#000000')
  const surface = actualDark ? '#182a20' : '#ffffff'
  const surfaceAlt = actualDark ? '#21392c' : '#eef3e9'
  const surfaces = [background, surface, surfaceAlt]
  const preferredNeutral = actualDark ? '#ffffff' : '#13241c'
  const text = suitableOnAll(intendedText, surfaces, 4.5)
    ? intendedText
    : suitableOnAll(preferredNeutral, surfaces, 4.5)
      ? preferredNeutral
      : '#000000'
  const mutedCandidate = actualDark ? '#bdc9bf' : '#526459'
  const muted = suitableOnAll(mutedCandidate, surfaces, 4.5)
    ? mutedCandidate
    : text
  const focusCandidate = actualDark ? '#f2b544' : '#7442b8'
  const focus = suitableOnAll(focusCandidate, surfaces, 3)
    ? focusCandidate
    : text
  const controlBorderCandidate = actualDark ? '#819388' : '#78887b'
  const controlBorder = suitableOnAll(controlBorderCandidate, surfaces, 3)
    ? controlBorderCandidate
    : muted
  const corners = {
    square: ['0px', '0px', '0px'],
    soft: ['4px', '10px', '18px'],
    round: ['8px', '18px', '32px'],
  }[radius]
  const css: ThemeCSS = {
    '--color-primary': primary,
    '--color-primary-contrast': readableText(primary),
    '--color-accent': accent,
    '--color-accent-contrast': readableText(accent),
    '--color-background': background,
    '--color-surface': surface,
    '--color-surface-alt': surfaceAlt,
    '--color-text': text,
    '--color-muted': muted,
    '--color-border': actualDark ? '#45584c' : '#d4dfd5',
    '--color-control-border': controlBorder,
    '--color-focus': focus,
    '--font-heading':
      headingFont === 'editorial'
        ? '"Fraunces", Georgia, serif'
        : '"DM Sans", Arial, sans-serif',
    '--font-body': '"DM Sans", Arial, sans-serif',
    '--radius-sm': corners[0],
    '--radius-md': corners[1],
    '--radius-lg': corners[2],
    '--space-section':
      density === 'compact'
        ? 'clamp(2.5rem, 5vw, 4.5rem)'
        : 'clamp(4rem, 7vw, 7rem)',
    '--space-card': density === 'compact' ? '1.25rem' : '1.75rem',
    '--container-width': contentWidth === 'standard' ? '1120px' : '1320px',
  }
  return {
    settings: {
      preset,
      primaryColor: primary,
      accentColor: accent,
      backgroundColor: background,
      textColor: text,
      headingFont,
      radius,
      density,
      contentWidth,
      headerLayout,
      colorMode,
    },
    css,
  }
}
export function themeStyle(settings: ThemeSettings = {}): ThemeCSS {
  return resolveTheme(settings).css
}
