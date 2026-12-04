import { draftMode } from 'next/headers'
export async function GET(request: Request) {
  const slug = new URL(request.url).searchParams.get('slug')
  if (slug !== null && (slug.length > 100 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)))
    return new Response('Invalid page URL.', { status: 400 })
  ;(await draftMode()).disable()
  return new Response(null, { status: 307, headers: { Location: !slug || slug === 'home' ? '/' : '/' + slug, 'Cache-Control': 'no-store' } })
}
