import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { contrastRatio } from '../../src/platform/theme'
import { workspaceStyleSheet, workspaceTokens } from '../../src/admin/workspace-tokens'
import { workspaceNavSections } from '../../src/admin/navigation-model'
import { AccessStatus } from '../../src/admin/AccessStatus'
import type { Principal } from '../../src/platform/permissions'

const reader: Principal = { id: 7, owner: false, permissions: new Set() }
const editor: Principal = { id: 8, owner: false, permissions: new Set(['content.edit', 'media.manage']) }
const enquiries: Principal = { id: 9, owner: false, permissions: new Set(['enquiries.read']) }
const owner: Principal = { id: 1, owner: true, permissions: new Set() }

const links = (principal: Principal | null) => workspaceNavSections(principal)
  .flatMap(group => group.items).map(item => item.href)

describe('Elcomware workspace theme contract', () => {
  it('uses the same validated NGO brand tokens as the public website', () => {
    const forest = workspaceTokens({ preset: 'forest' })
    const ocean = workspaceTokens({ preset: 'ocean' })
    const earth = workspaceTokens({ preset: 'earth' })
    expect(forest['--ngo-brand']).toBe('#174c38')
    expect(ocean['--ngo-brand']).toBe('#164f68')
    expect(earth['--ngo-brand']).toBe('#704739')
    expect(forest['--ngo-highlight']).toBe('#ee7955')
    expect(forest['--ngo-deep']).not.toBe(ocean['--ngo-deep'])
    expect(earth['--ngo-deep']).not.toBe(ocean['--ngo-deep'])
    for (const tokens of [forest, ocean, earth])
      expect(contrastRatio(tokens['--ngo-deep'], '#ffffff')).toBeGreaterThanOrEqual(4.5)
    for (const tokens of [forest, ocean, earth])
      expect(contrastRatio(tokens['--ngo-brand'], tokens['--ngo-brand-ink'])).toBeGreaterThanOrEqual(4.5)
  })

  it('applies organisation font, spacing, corner and density settings', () => {
    const editorial = workspaceTokens({ headingFont: 'editorial', density: 'comfortable', radius: 'soft' })
    const compact = workspaceTokens({ headingFont: 'sans', density: 'compact', radius: 'square', contentWidth: 'standard' })
    expect(editorial['--ngo-heading-font']).toContain('DM Sans')
    expect(editorial['--ngo-heading-font']).toBe(editorial['--ngo-body-font'])
    expect(compact['--ngo-heading-font']).toContain('DM Sans')
    expect(compact['--ngo-space']).toBe('14px')
    expect(compact['--ngo-radius-lg']).toBe('0px')
    expect(editorial['--ngo-radius-md']).toBe('8px')
    expect(editorial['--ngo-radius-lg']).toBe('12px')
    const rounded = workspaceTokens({ radius: 'round' })
    expect(rounded['--ngo-radius-md']).toBe('10px')
    expect(rounded['--ngo-radius-lg']).toBe('16px')
    expect(compact['--ngo-max-content']).toBe('1160px')
  })

  it('rejects malformed CSS token input rather than creating executable styles', () => {
    const unsafe = 'red; background: url(javascript:alert(1))'
    const sheet = workspaceStyleSheet({ primaryColor: unsafe, backgroundColor: unsafe })
    expect(sheet).toContain('--ngo-brand:#174c38;')
    expect(sheet).not.toContain('javascript:')
    expect(sheet).not.toContain('url(')
    expect(sheet).not.toContain('background: url')
    expect(workspaceTokens({ primaryColor: '#123456' })['--ngo-brand']).toBe('#123456')
    expect(workspaceStyleSheet({ radius: 'round' })).toMatch(/^:root\{--ngo-brand:/)
  })
})

describe('workspace sidebar CSS integration', () => {
  it('overrides Payload nav fade-out and hides the duplicate navigation toggle', () => {
    const css = readFileSync(new URL('../../src/admin/workspace.css', import.meta.url), 'utf8')
    const navigationRule = css.match(/\.nav\.ngo-nav\s*\{([^}]+)\}/)?.[1]
    expect(navigationRule).toMatch(/opacity:\s*1\s*!important;/)
    // Payload renders the wrapper outside .template-default, so a nested
    // :has(.ngo-nav) selector never matches the redundant toggle.
    expect(css).toContain('.template-default__nav-toggler-wrapper {display:none!important;}')
    expect(css).not.toContain('.template-default:has(.ngo-nav) .template-default__nav-toggler')
  })
})

describe('account access guidance', () => {
  it('explains the owner self-protection rule without weakening it', () => {
    const html = renderToStaticMarkup(createElement(AccessStatus, {
      subjectID: 1, isOwner: true, mayEdit: true, mayPublish: true,
    }))
    expect(html).toContain('Platform owner')
    expect(html).toContain('cannot remove your own owner status')
    expect(html).toContain('Verify sign-in')
    expect(html).not.toContain('sign-in is active')
  })
  it('explains that content editors cannot publish', () => {
    const html = renderToStaticMarkup(createElement(AccessStatus, {
      subjectID: 7, isOwner: false, mayEdit: true, mayPublish: false,
    }))
    expect(html).toContain('Content editor')
    expect(html).toContain('Publishing and restricted settings require additional grants')
  })
})

describe('least-privilege workspace navigation', () => {
  it('gives anonymous users no privileged links', () => {
    expect(links(null)).toEqual([])
  })
  it('gives an unauthorised member only the safe overview', () => {
    expect(links(reader)).toEqual(['/admin'])
  })
  it('exposes permitted editorial areas without administrative tools', () => {
    const paths = links(editor)
    expect(paths).toContain('/admin/collections/pages/workspace')
    expect(paths).toContain('/admin/collections/media')
    expect(paths).toContain('/admin/collections/programmes')
    expect(paths).not.toContain('/admin/collections/users')
    expect(paths).not.toContain('/admin/collections/enquiries')
    expect(paths).not.toContain('/admin/globals/branding')
    expect(paths).not.toContain('/admin/tenants')
  })
  it('keeps enquiry reviewers away from website editing and role administration', () => {
    const paths = links(enquiries)
    expect(paths).toContain('/admin/collections/enquiries')
    expect(paths).not.toContain('/admin/collections/pages/workspace')
    expect(paths).not.toContain('/admin/collections/roles')
  })
  it('shows owner tools and never invents unfinished donor/HR modules', () => {
    const paths = links(owner)
    expect(paths).toContain('/admin/collections/users')
    expect(paths).toContain('/admin/collections/roles')
    expect(paths).toContain('/admin/globals/branding')
    expect(paths).not.toContain('/admin/tenants')
    expect(paths).not.toContain('/admin/collections/donors')
    expect(paths).not.toContain('/admin/collections/staff')
  })
})
