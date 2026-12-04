import { createLocalReq, getPayload } from 'payload'
import { draftMode } from 'next/headers'
import config from '@payload-config'
import { resolvePrincipal } from '@/cms/access'
import { can } from '@/platform/permissions'

export async function GET(request: Request) {
  const url = new URL(request.url)
  const slug = url.searchParams.get('slug')
  if (url.searchParams.get('collection') !== 'pages' || !slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug))
    return new Response('Invalid preview request.', { status: 400 })
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: request.headers })
  const req = await createLocalReq({ user: user ?? undefined }, payload)
  if (!can(await resolvePrincipal(req), 'content.edit'))
    return new Response('Sign in with publishing access to preview a page.', { status: 403 })
  const existing = await payload.find({ collection: 'pages', where: { slug: { equals: slug } }, draft: true, limit: 1, depth: 0, overrideAccess: false, user })
  if (!existing.docs.length) return new Response('Page not found.', { status: 404 })
  ;(await draftMode()).enable()
  return new Response(null, { status: 307, headers: { Location: slug === 'home' ? '/' : `/${slug}`, 'Cache-Control': 'no-store' } })
}
