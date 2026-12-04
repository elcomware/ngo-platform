import { describe, it, expect } from 'vitest'
import {
  themeStyle,
  resolveTheme,
  isHexColor,
  validateHexColor,
  contrastRatio,
  type ThemeSettings,
} from '../../src/platform/theme'
describe('runtime branding contract', () => {
  it('rejects CSS injection and malformed colours', () => {
    for (const input of [
      'red;display:none',
      'url(https://tracker.test)',
      '<style>',
      '#12',
      '#12345g',
      null,
    ])
      expect(isHexColor(input)).toBe(false)
    expect(isHexColor('#123abc')).toBe(true)
    expect(validateHexColor('')).toBe(true)
  })
  it('uses an organisation override without recompilation', () => {
    expect(themeStyle({ primaryColor: '#116688' })['--color-primary']).toBe(
      '#116688',
    )
    expect(themeStyle({ primaryColor: '#885511' })['--color-primary']).toBe(
      '#885511',
    )
  })
  it('never emits unvalidated CSS values', () => {
    const css = themeStyle({
      primaryColor: 'red;display:none',
      headingFont: 'url(bad)' as never,
    })
    expect(Object.values(css).join(' ')).not.toContain('display:none')
    expect(css['--font-heading']).not.toContain('url(')
  })
  it('selects readable text over light and dark primary colours', () => {
    expect(
      themeStyle({ primaryColor: '#ffffff' })['--color-primary-contrast'],
    ).toBe('#13241c')
    expect(
      themeStyle({ primaryColor: '#000000' })['--color-primary-contrast'],
    ).toBe('#ffffff')
  })
  it('keeps a low-contrast text override readable', () => {
    const css = themeStyle({ backgroundColor: '#ffffff', textColor: '#eeeeee' })
    expect(css['--color-text']).toBe('#13241c')
  })
  it('runtime density, corners and width alter layout tokens', () => {
    const a = themeStyle({
      density: 'comfortable',
      radius: 'round',
      contentWidth: 'wide',
    })
    const b = themeStyle({
      density: 'compact',
      radius: 'square',
      contentWidth: 'standard',
    })
    expect(a['--space-section']).not.toBe(b['--space-section'])
    expect(b['--radius-md']).toBe('0px')
    expect(a['--container-width']).not.toBe(b['--container-width'])
  })
  it('invalid preset and variants resolve to known defaults', () => {
    expect(resolveTheme({ preset: 'unknown' as never }).settings.preset).toBe(
      'forest',
    )
    expect(
      resolveTheme({ headerLayout: 'bad' as never }).settings.headerLayout,
    ).toBe('split')
  })
})

const presets = ['forest', 'ocean', 'earth'] as const
const modes = ['light', 'dark'] as const

function checkColourPairs(settings: ThemeSettings) {
  const css = themeStyle(settings)
  for (const panel of [
    '--color-background',
    '--color-surface',
    '--color-surface-alt',
  ]) {
    for (const foreground of ['--color-text', '--color-muted']) {
      expect(
        contrastRatio(css[panel], css[foreground]),
        foreground + ' on ' + panel,
      ).toBeGreaterThanOrEqual(4.5)
    }
    for (const indicator of ['--color-focus', '--color-control-border']) {
      expect(
        contrastRatio(css[panel], css[indicator]),
        indicator + ' on ' + panel,
      ).toBeGreaterThanOrEqual(3)
    }
  }
  for (const action of ['--color-primary', '--color-accent']) {
    expect(
      contrastRatio(css[action], css[action + '-contrast']),
      action + ' action text',
    ).toBeGreaterThanOrEqual(4.5)
  }
}

describe('public website foreground and surface pairs', () => {
  for (const preset of presets) {
    for (const colorMode of modes) {
      it(
        'keeps text, actions, field boundaries and focus visible for ' +
          preset +
          ' / ' +
          colorMode,
        () => {
          checkColourPairs({ preset, colorMode })
        },
      )
    }
  }
  it('keeps text and focus readable across the full neutral canvas range, including the black/white crossover', () => {
    for (let level = 0; level <= 255; level++) {
      const gray = '#' + level.toString(16).padStart(2, '0').repeat(3)
      checkColourPairs({
        backgroundColor: gray,
        primaryColor: gray,
        accentColor: gray,
        textColor: gray,
      })
    }
  })
  it('preserves a chosen foreground only when readable on canvas, form and alternate surfaces', () => {
    const good = themeStyle({
      backgroundColor: '#ffffff',
      textColor: '#602060',
    })
    expect(good['--color-text']).toBe('#602060')
    const settings = {
      backgroundColor: '#767676',
      textColor: '#ffffff',
      primaryColor: '#787878',
      accentColor: '#767677',
    }
    checkColourPairs(settings)
  })
  it('handles saturated custom canvases and actions independently of the selected mode', () => {
    for (const backgroundColor of [
      '#8e008e',
      '#087f7f',
      '#00ff7f',
      '#e1004f',
    ]) {
      for (const colorMode of modes)
        checkColourPairs({
          colorMode,
          backgroundColor,
          primaryColor: '#767676',
          accentColor: '#777777',
          textColor: '#240a11',
        })
    }
  })
})
