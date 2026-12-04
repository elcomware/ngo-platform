/** Allow only navigable, non-executable links entered by authorised editors. */
export function isSafeHref(value: unknown): boolean {
  if (typeof value !== 'string') return false
  const href = value.trim()
  if (!href || href.length > 2048 || /[\x00-\x20\x7f\\]/.test(href) || /%(?:0[0-9a-f]|1[0-9a-f]|7f|5c)/i.test(href)) return false
  if (href.startsWith('//')) return false
  if (href.startsWith('/') || href.startsWith('#')) return true
  if (/^mailto:/i.test(href)) return /^mailto:[^@\s?]+@[^@\s?]+\.[^@\s?]+$/i.test(href)
  if (/^tel:/i.test(href)) return /^tel:\+?[0-9().-]{5,30}$/i.test(href)
  try {
    const url = new URL(href)
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password && !!url.hostname
  } catch { return false }
}

export function safeHref(value: unknown, fallback = '#'): string {
  return isSafeHref(value) ? (value as string).trim() : fallback
}
