import { describe, expect, it } from 'vitest'
import { enquiryInput, sameOrigin } from '../../src/platform/forms'

const valid = { name: 'Community visitor', email: 'visitor@example.test', message: 'Please send programme information.', kind: 'contact', consent: true, website: '' }
describe('public enquiry validation', () => {
  it('accepts a well formed enquiry and normalizes email', () => {
    expect(enquiryInput.parse({ ...valid, email: ' Visitor@Example.test ' }).email).toBe('visitor@example.test')
  })
  it.each([
    { consent: false }, { kind: 'owner' }, { name: 'X' }, { email: 'invalid' },
    { message: 'short' }, { message: 'x'.repeat(4001) }, { website: 'https://spam.example' },
  ])('rejects malformed or unsolicited input %o', patch => {
    expect(enquiryInput.safeParse({ ...valid, ...patch }).success).toBe(false)
  })
  it('accepts a newsletter interest request without a message', () => {
    expect(enquiryInput.parse({ ...valid, kind: 'newsletter', message: '' }).message).toContain('newsletter')
  })
  it('drops privilege and routing input', () => {
    const data = enquiryInput.parse({ ...valid, owner: true, recipient: 'outsider@example.test' })
    expect(data).not.toHaveProperty('owner')
    expect(data).not.toHaveProperty('recipient')
  })
})
describe('origin check', () => {
  it('accepts only the exact configured origin', () => {
    expect(sameOrigin('https://ngo.example', 'https://ngo.example')).toBe(true)
    expect(sameOrigin('https://ngo.example.evil.test', 'https://ngo.example')).toBe(false)
    expect(sameOrigin(null, 'https://ngo.example')).toBe(false)
    expect(sameOrigin('null', 'https://ngo.example')).toBe(false)
    expect(sameOrigin('http://ngo.example', 'https://ngo.example')).toBe(false)
  })
})
