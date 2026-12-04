import { describe, expect, it } from 'vitest'
import { pagePublicPath, pageState, pageWhere, pageWorkspaceHref, parsePageFilters, safePageSlug } from '../../src/admin/pages-model'
describe('Website page workspace', () => {
  it('normalises hostile, repeated and oversized filters', () => {
    expect(parsePageFilters({ q: ['bad'], stage: 'private', order: 'owner', p: '99999' })).toEqual({ q: '', stage: 'all', order: '-updatedAt', page: 10000 })
    expect(parsePageFilters({ q: '  ' + 'x'.repeat(140), p: '-3' }).q).toHaveLength(120)
    expect(parsePageFilters({ p: '0' }).page).toBe(1)
  })
  it('only queries approved fields and latest publication states', () => {
    const filters = parsePageFilters({ q: 'annual report', stage: 'draft', order: 'title', p: '2' })
    expect(pageWhere(filters)).toEqual({ and: [{ or: [{ title: { like: 'annual report' } }, { slug: { like: 'annual report' } }] }, { _status: { equals: 'draft' } }] })
    expect(pageWorkspaceHref(filters)).toBe('/admin/collections/pages/workspace?q=annual+report&stage=draft&order=title&p=2')
  })
  it('distinguishes draft-only pages from pending edits on a live copy', () => {
    expect(pageState('draft', false)).toBe('draft')
    expect(pageState('draft', true)).toBe('changed')
    expect(pageState('published', true)).toBe('published')
    expect(pageState('published', false)).toBe('unknown')
  })
  it('allows only safe relative website slugs', () => {
    expect(pagePublicPath('home')).toBe('/')
    expect(pagePublicPath('our-work')).toBe('/our-work')
    for (const value of ['//evil.test', '../admin', 'https://evil.test', 'a?b', '%2Fadmin', 'a'.repeat(101), null]) {
      expect(safePageSlug(value)).toBeNull()
      expect(pagePublicPath(value)).toBeNull()
    }
  })
})
