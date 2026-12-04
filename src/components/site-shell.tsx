import { ArrowRight, ArrowUp, Mail } from 'lucide-react'
import type { SiteContext } from '@/lib/site'
import { ActionLink, visibleHref, Wordmark } from './site-ui'
import { MobileNav } from './mobile-nav'

export function SiteHeader({ site }: { site: SiteContext }) {
  const nav = site.navigation
  const links = nav.headerLinks.filter((link) => visibleHref(link.href, site))
  const action = nav.primaryLabel && visibleHref(nav.primaryHref, site)
  return (
    <header
      id="top"
      className="site-header"
      data-layout={site.branding.headerLayout}
    >
      <div className="wrap header-inner">
        <Wordmark organisation={site.organisation} />
        {links.length > 0 && (
          <nav aria-label="Main navigation" className="desktop-nav">
            {links.map((link, i) => (
              <a key={i} href={link.href}>
                {link.label}
              </a>
            ))}
          </nav>
        )}
        {action && (
          <div className="header-action">
            <ActionLink href={nav.primaryHref} kind="accent">
              {nav.primaryLabel}
            </ActionLink>
          </div>
        )}
        <MobileNav
          links={
            action
              ? [...links, { label: nav.primaryLabel, href: nav.primaryHref }]
              : links
          }
        />
      </div>
    </header>
  )
}

export function SiteFooter({ site }: { site: SiteContext }) {
  const { organisation, navigation } = site
  const links = navigation.footerLinks.filter((link) =>
    visibleHref(link.href, site),
  )
  const donationUrl = organisation.donationUrl
  if (
    donationUrl &&
    /^https?:\/\//i.test(donationUrl) &&
    visibleHref(donationUrl, site) &&
    !links.some((link) => link.href === donationUrl)
  ) {
    links.push({ label: 'Donate', href: donationUrl })
  }
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-grid">
          <div>
            <Wordmark organisation={organisation} />
            <p>
              {organisation.footerText ||
                organisation.mission ||
                organisation.tagline}
            </p>
          </div>
          {links.length > 0 && (
            <nav aria-label="Footer navigation">
              <h2>Explore</h2>
              {links.map((link, i) => (
                <a key={i} href={link.href}>
                  {link.label}
                  <ArrowRight size={14} aria-hidden="true" />
                </a>
              ))}
            </nav>
          )}
          {(organisation.contactEmail ||
            organisation.address ||
            organisation.phone) && (
            <div className="footer-contact">
              <h2>Contact</h2>
              {organisation.contactEmail && (
                <a href={`mailto:${organisation.contactEmail}`}>
                  <Mail size={16} aria-hidden="true" />
                  {organisation.contactEmail}
                </a>
              )}
              {organisation.phone && (
                <a href={`tel:${organisation.phone.replace(/[^+\d]/g, '')}`}>
                  {organisation.phone}
                </a>
              )}
              {organisation.address && (
                <address>{organisation.address}</address>
              )}
            </div>
          )}
        </div>
        <div className="footer-base">
          <span>
            © {new Date().getUTCFullYear()} {organisation.name}
          </span>
          {organisation.demoMode && (
            <span>Fictional demonstration organisation</span>
          )}
          <a href="#top">
            Back to top
            <ArrowUp size={14} aria-hidden="true" />
          </a>
        </div>
      </div>
    </footer>
  )
}
