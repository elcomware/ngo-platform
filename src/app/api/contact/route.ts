import { getPayload } from 'payload'
import config from '@payload-config'
import { enquiryInput, sameOrigin } from '@/platform/forms'
import { allowEnquiry } from '@/platform/rate-limit'

export const runtime = 'nodejs'
const respond = (data: object, status = 200, extra?: Record<string, string>) => Response.json(data, { status, headers: { 'Cache-Control': 'no-store', ...extra } })

export async function POST(request: Request): Promise<Response> {
  if (!sameOrigin(request.headers.get('origin'), process.env.SERVER_URL!))
    return respond({ ok: false, error: 'This request must come from the organisation website.' }, 403)
  if (!request.headers.get('content-type')?.startsWith('application/json'))
    return respond({ ok: false, error: 'JSON is required.' }, 415)
  const maxBytes = 16 * 1024
  if (Number(request.headers.get('content-length') || 0) > maxBytes)
    return respond({ ok: false, error: 'This message is too large.' }, 413)
  let input: unknown
  try {
    // Bound the stream as well as Content-Length; chunked requests may omit it.
    const reader = request.body?.getReader()
    if (!reader) throw new Error('Empty input')
    let bytes = 0
    const chunks: Uint8Array[] = []
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      bytes += value.byteLength
      if (bytes > maxBytes) { await reader.cancel(); return respond({ ok: false, error: 'This message is too large.' }, 413) }
      chunks.push(value)
    }
    input = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch { return respond({ ok: false, error: 'Please check your message and try again.' }, 400) }
  const parsed = enquiryInput.safeParse(input)
  if (!parsed.success) return respond({ ok: false, error: 'Please check your name, email, message and consent.' }, 400)
  try {
    const payload = await getPayload({ config })
    if (!(await allowEnquiry(payload, parsed.data.email, request.headers)))
      return respond({ ok: false, error: 'Please wait before sending another message.' }, 429, { 'Retry-After': '1800' })
    const { website: _honeypot, ...data } = parsed.data
    // Public REST creates are denied. Only validated, throttled input reaches this write.
    await payload.create({ collection: 'enquiries', overrideAccess: true, depth: 0, data })
    return respond({ ok: true, message: 'Thank you. Your enquiry has been received.' }, 201)
  } catch {
    // Never log the body, credentials or connection string.
    console.error('Enquiry persistence failed; inspect database and migration health.')
    return respond({ ok: false, error: 'We could not save your message. Please try again shortly.' }, 503)
  }
}
