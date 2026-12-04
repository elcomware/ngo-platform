import 'dotenv/config'
import { randomUUID } from 'node:crypto'
import { themeStyle, type ThemeSettings } from '../../src/platform/theme'

class CheckFailure extends Error {}
function requireCheck(condition: unknown, message: string): asserts condition {
  if (!condition) throw new CheckFailure(message)
}

async function verifyProduction() {
  const configured = process.env.INTEGRATION_BASE_URL || process.env.SERVER_URL
  const email = process.env.BOOTSTRAP_EMAIL
  const password = process.env.BOOTSTRAP_PASSWORD
  requireCheck(
    configured && email && password,
    'Set the test server URL and owner bootstrap credentials.',
  )
  const base = new URL(configured).origin
  const origin = new URL(process.env.SERVER_URL || configured).origin
  let cookie = ''
  const request = (
    path: string,
    method = 'GET',
    body?: object,
    authenticated = false,
    requestCookie = authenticated ? cookie : '',
  ) =>
    fetch(new URL(path, base), {
      method,
      redirect: 'manual',
      cache: 'no-store',
      signal: AbortSignal.timeout(60_000),
      headers: {
        origin,
        ...(body ? { 'content-type': 'application/json' } : {}),
        ...(requestCookie ? { cookie: requestCookie } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })
  const status = (response: Response, expected: number, operation: string) =>
    requireCheck(
      response.status === expected,
      `${operation} returned HTTP ${response.status}; expected ${expected}.`,
    )
  const markup = async (path: string, authenticated = false, requestCookie?: string) => {
    const response = await request(path, 'GET', undefined, authenticated, requestCookie)
    status(response, 200, `GET ${path}`)
    requireCheck(
      response.headers.get('content-type')?.includes('text/html'),
      `GET ${path} did not return HTML.`,
    )
    // Check server-rendered elements independently of any serialized React payload.
    return (await response.text()).replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
  }
  const readBranding = async () => {
    const response = await request('/api/globals/branding?depth=0', 'GET', undefined, true)
    status(response, 200, 'Read branding')
    return (await response.json()) as ThemeSettings
  }
  const writePreset = async (preset: ThemeSettings['preset']) => {
    const response = await request('/api/globals/branding', 'POST', { preset }, true)
    status(response, 200, 'Update branding')
  }
  const homeColors = async () => {
    const bodyTag = (await markup('/')).match(/<body\b[^>]*>/i)?.[0] || ''
    const color = (key: string) =>
      bodyTag.match(new RegExp(`--color-${key}:\\s*(#[a-f0-9]{6})`, 'i'))?.[1]?.toLowerCase()
    requireCheck(
      color('primary') && color('accent'),
      'Homepage body is missing rendered brand colours.',
    )
    return [color('primary'), color('accent')].join('/')
  }
  const expectedColors = (branding: ThemeSettings) => {
    const css = themeStyle(branding)
    return [css['--color-primary'], css['--color-accent']].join('/').toLowerCase()
  }
  const slug = `live-check-${randomUUID()}`
  const title = `Page ${slug}`
  const heading = `Community publishing check ${slug}`
  let pageID: number | undefined
  let pageWriteAttempted = false
  let originalPreset: ThemeSettings['preset']
  let temporaryPreset: ThemeSettings['preset']
  let originalColors: string | undefined
  const cleanup: string[] = []
  try {
    const login = await request('/api/users/login', 'POST', { email, password })
    status(login, 200, 'Owner sign-in')
    cookie = login.headers
      .getSetCookie()
      .map((value) => value.split(';', 1)[0])
      .join('; ')
    requireCheck(
      cookie && (await login.json()).user?.owner === true,
      'Owner sign-in did not issue an owner session.',
    )
    console.log('PASS owner login over HTTP')

    const dashboard = await markup('/admin', true)
    // Payload 3.94 sends a minimal admin HTML shell. Custom dashboard content
    // renders during client hydration; its presence is verified by a separate
    // authenticated browser smoke, not by searching server-rendered markup.
    requireCheck(
      dashboard.includes('Dashboard') && dashboard.includes('favicon.ico'),
      'Authenticated admin shell did not expose the dashboard or application icon.',
    )
    console.log('PASS authenticated admin HTML shell; client UI requires browser smoke')

    pageWriteAttempted = true
    const created = await request(
      '/api/pages?depth=0',
      'POST',
      {
        title,
        slug,
        _status: 'published',
        layout: [
          {
            blockType: 'hero',
            variant: 'minimal',
            heading,
            body: 'This page verifies published block rendering.',
          },
        ],
      },
      true,
    )
    status(created, 201, 'Publish disposable page')
    const page = (await created.json()).doc
    requireCheck(
      page?.slug === slug && Number.isInteger(page.id) && page._status === 'published',
      'Page creation did not return the published fixture.',
    )
    pageID = page.id
    const edit = await markup(`/admin/collections/pages/${pageID}`, true)
    requireCheck(
      /<form\b/i.test(edit) && /id="field-title"/.test(edit) && /id="field-slug"/.test(edit),
      'Authenticated page form HTML did not expose editable title and slug fields.',
    )
    console.log('PASS published CMS page and authenticated edit form HTML')

    const rendered = await markup(`/${slug}`)
    requireCheck(
      rendered.includes('hero--minimal') &&
        rendered.includes(heading) &&
        rendered.includes('This page verifies published block rendering.'),
      'Public page HTML did not render the new hero block.',
    )
    console.log('PASS public rendering of a newly published structured page')
    const denied = await request(`/api/preview?collection=pages&slug=${slug}`)
    status(denied, 403, 'Anonymous draft preview')
    console.log('PASS anonymous preview denied')

    const draftHeading = `Unpublished revision ${slug}`
    const draft = await request(
      `/api/pages/${pageID}?draft=true&depth=0`,
      'PATCH',
      {
        title: `Draft ${slug}`,
        _status: 'draft',
        layout: [{ blockType: 'hero', variant: 'minimal', heading: draftHeading }],
      },
      true,
    )
    status(draft, 200, 'Save an unpublished revision')
    requireCheck((await draft.json()).doc?._status === 'draft', 'CMS did not save a draft revision.')
    const live = await markup(`/${slug}`)
    requireCheck(
      live.includes(heading) && !live.includes(draftHeading),
      'Anonymous page read exposed an unpublished revision.',
    )
    const entry = await request(`/api/preview?collection=pages&slug=${slug}`, 'GET', undefined, true)
    status(entry, 307, 'Owner enters draft preview')
    requireCheck(
      entry.headers.get('location') === `/${slug}`,
      'Preview did not redirect to the disposable page.',
    )
    const draftCookie = entry.headers
      .getSetCookie()
      .map((value) => value.split(';', 1)[0])
      .find((pair) => /^__prerender_bypass=.+$/.test(pair))
    requireCheck(draftCookie, 'Owner preview did not issue the Next draft cookie.')
    const preview = await markup(`/${slug}`, false, `${cookie}; ${draftCookie}`)
    requireCheck(
      preview.includes(draftHeading) && !preview.includes(heading),
      'Authenticated preview did not render the unpublished revision.',
    )
    const unsigned = await markup(`/${slug}`, false, draftCookie)
    requireCheck(
      unsigned.includes(heading) && !unsigned.includes(draftHeading),
      'Draft cookie without a CMS session exposed the unpublished revision.',
    )
    console.log(
      'PASS owner sees draft preview and anonymous visitors see only the published revision, including with the draft cookie',
    )

    const branding = await readBranding()
    requireCheck(
      branding.preset === 'forest' || branding.preset === 'ocean' || branding.preset === 'earth',
      'Unknown initial branding preset.',
    )
    originalPreset = branding.preset
    originalColors = await homeColors()
    requireCheck(
      originalColors === expectedColors(branding),
      'Initial homepage colours differ from published branding.',
    )
    const next = (['ocean', 'earth', 'forest'] as const).find(
      (preset) =>
        preset !== branding.preset && expectedColors({ ...branding, preset }) !== originalColors,
    )
    requireCheck(next, 'Explicit colour overrides mask every available branding preset.')
    temporaryPreset = next
    await writePreset(next)
    requireCheck(
      (await homeColors()) === expectedColors({ ...branding, preset: next }),
      'Homepage did not adopt the updated runtime preset.',
    )
    // Brand token rendering in the hydrated admin is verified in a browser;
    // only public HTML and the stored global are observable over raw HTTP.
    const savedBrand = await readBranding()
    requireCheck(savedBrand.preset === next, 'Branding change was not saved by the CMS.')
    console.log('PASS live homepage branding and stored CMS settings')

    const pdf = await request('/api/media/file/community-activity-worksheet.pdf')
    status(pdf, 200, 'Published worksheet')
    const bytes = Buffer.from(await pdf.arrayBuffer())
    requireCheck(
      pdf.headers.get('content-type')?.includes('application/pdf') &&
        bytes.length > 5 &&
        bytes.subarray(0, 5).toString() === '%PDF-',
      'Worksheet response did not contain a PDF.',
    )
    console.log('PASS public PDF content and signature')
  } finally {
    if (cookie && temporaryPreset && originalPreset) {
      try {
        const current = await readBranding()
        if (current.preset === temporaryPreset) await writePreset(originalPreset)
        else
          requireCheck(
            current.preset === originalPreset,
            'Another operator changed branding during the live check.',
          )
        requireCheck(
          (await readBranding()).preset === originalPreset && (await homeColors()) === originalColors,
          'Original branding was not restored.',
        )
      } catch (error) {
        cleanup.push(error instanceof CheckFailure ? error.message : 'restore original branding')
      }
    }
    if (cookie && pageWriteAttempted) {
      try {
        // Recover a committed create whose HTTP response was interrupted. Match the unique fixture slug and title.
        if (pageID === undefined) {
          const result = await request(
            `/api/pages?where[slug][equals]=${slug}&depth=0`,
            'GET',
            undefined,
            true,
          )
          status(result, 200, 'Look up disposable page')
          const match = (await result.json()).docs?.find(
            (row: { slug: string; title: string }) => row.slug === slug && row.title === title,
          )
          if (match) pageID = match.id
        }
        if (pageID !== undefined) {
          status(
            await request(`/api/pages/${pageID}`, 'DELETE', undefined, true),
            200,
            'Delete disposable page',
          )
          status(
            await request(`/api/pages/${pageID}?depth=0`, 'GET', undefined, true),
            404,
            'Fetch deleted fixture through Payload REST',
          )
          console.log('PASS disposable page absent through Payload REST by ID')
        }
        status(await request(`/${slug}`), 404, 'Fetch deleted fixture through public page route')
      } catch (error) {
        cleanup.push(error instanceof CheckFailure ? error.message : 'remove disposable page')
      }
    }
    if (cookie) {
      try {
        status(await request('/api/users/logout', 'POST', {}, true), 200, 'Session logout')
      } catch (error) {
        cleanup.push(error instanceof CheckFailure ? error.message : 'close test owner session')
      }
    }
    requireCheck(!cleanup.length, `Cleanup failed: ${cleanup.join(', ')}.`)
  }
  console.log('PASS original branding restored, disposable page removed and owner session closed')
}

verifyProduction().catch((error) => {
  console.error(
    error instanceof CheckFailure
      ? error.message
      : 'Live HTTP verification failed. Inspect the test server and endpoint availability.',
  )
  process.exitCode = 1
})
