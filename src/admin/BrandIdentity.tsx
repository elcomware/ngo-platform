import type { Payload } from 'payload'
import type { ThemeSettings } from '../platform/theme'
import { BrandSymbol } from './BrandMark'
import { workspaceStyleSheet } from './workspace-tokens'

export async function readWorkspaceBrand(payload?: Payload) {
  if (!payload) return { name: 'Your organisation', shortName: 'Organisation', branding: {} as ThemeSettings, logoUrl: null as string | null }
  const [organisation, branding] = await Promise.all([
    payload.findGlobal({ slug: 'organisation', overrideAccess: true, depth: 0 }),
    payload.findGlobal({ slug: 'branding', overrideAccess: true, depth: 0 }),
  ])
  const name = organisation.name?.trim() || 'Your organisation'
  const mediaID = typeof organisation.logo === 'number' ? organisation.logo
    : organisation.logo && typeof organisation.logo === 'object' ? organisation.logo.id : null
  let logoUrl: string | null = null
  if (typeof mediaID === 'number') {
    try {
      const media = await payload.findByID({ collection: 'media', id: mediaID, overrideAccess: true, depth: 0 })
      const candidate = media.url
      if (typeof candidate === 'string' && (candidate.startsWith('/api/media/file/') || candidate.startsWith('https://')))
        logoUrl = candidate
    } catch {
      // Optional organisation logo should never prevent a staff login.
    }
  }
  return {
    name,
    shortName: organisation.shortName?.trim() || name,
    branding: branding as ThemeSettings,
    logoUrl,
  }
}

/** Inject validated, runtime NGO tokens into the login experience. */
export async function LoginWelcome({ payload }: { payload?: Payload }) {
  const { name, logoUrl, branding } = await readWorkspaceBrand(payload)
  return <div className="ngo-login-intro">
    <style data-ngo-workspace-tokens>{workspaceStyleSheet(branding)}</style>
    <div className="ngo-login-intro__brand">{logoUrl ? <img src={logoUrl} alt="" width={42} height={42}/> : <BrandSymbol size={42}/>}<span>ELCOMWARE <b>WORKSPACE</b></span></div>
    <div className="ngo-login-intro__copy">
      <span className="ngo-eyebrow">A BETTER WAY TO MAKE AN IMPACT</span>
      <h1>Good work deserves<br/><em>better tools.</em></h1>
      <p>One thoughtful place to shape your website, collaborate on content and move your mission forward.</p>
    </div>
    <div className="ngo-login-intro__foot"><span className="ngo-login-intro__dot"/>{name} <span className="ngo-login-intro__sep">/</span> Private staff access</div>
  </div>
}
