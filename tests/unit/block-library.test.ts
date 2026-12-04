import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { contentBlocks } from '../../src/cms/blocks'
describe('Visual page section library', () => {
  it('keeps every persisted block slug and supplies a local illustrative thumbnail', () => {
    expect(contentBlocks.map(block => block.slug)).toEqual(["hero","richText","featureGrid","imageText","stats","callToAction","faq","logoCloud","contentFeed","contactForm"])
    for (const block of contentBlocks) {
      const thumbnail = block.admin?.images?.thumbnail
      expect(typeof thumbnail).toBe('object')
      const path = typeof thumbnail === 'object' ? thumbnail.url : ''
      expect(path).toBe('/admin-blocks/' + block.slug + '.svg')
      expect(readFileSync(new URL('../../public' + path, import.meta.url), 'utf8')).toContain('viewBox="0 0 360 240"')
    }
  })
})
