import '@fontsource/dm-sans/latin-400.css'
import '@fontsource/dm-sans/latin-500.css'
import '@fontsource/dm-sans/latin-600.css'
import '@fontsource/dm-sans/latin-700.css'
import '@fontsource/fraunces/latin-500.css'
import '@fontsource/fraunces/latin-600.css'
import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { SiteFooter, SiteHeader } from '@/components/site-shell'
import { getSite, getPublicationContext } from '@/lib/site'
import { themeStyle } from '@/platform/theme'
import './site.css'

export const dynamic = 'force-dynamic'
export async function generateMetadata(): Promise<Metadata> {
  const { organisation } = await getSite()
  return {
    metadataBase: new URL(process.env.SERVER_URL!),
    title: {
      default: organisation.name,
      template: `%s · ${organisation.name}`,
    },
    description: organisation.tagline,
    robots: organisation.demoMode ? { index: false, follow: false } : undefined,
  }
}
export default async function PublicLayout({
  children,
}: {
  children: ReactNode
}) {
  const site = await getSite()
  const { preview } = await getPublicationContext()
  return (
    <html lang="en">
      <body style={themeStyle(site.branding)}>
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        {preview && (
          <aside className="preview-notice">
            Draft preview <a href="/api/exit-preview">Exit preview</a>
          </aside>
        )}
        <SiteHeader site={site} />
        <main id="main-content" tabIndex={-1}>
          {children}
        </main>
        <SiteFooter site={site} />
      </body>
    </html>
  )
}
