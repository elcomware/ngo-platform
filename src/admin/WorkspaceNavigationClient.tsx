'use client'

import { useNav } from '@payloadcms/ui'
import {
  Activity, ArrowUpRight, BookOpen, CalendarDays, ChevronsLeft, CircleHelp,
  FileText, FolderOpen, Globe2, HeartHandshake, ImageIcon, Inbox, LayoutDashboard,
  ListTree, LogOut, Menu, Network, Palette, Settings2, ShieldCheck, UsersRound, X,
  type LucideIcon,
} from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect } from 'react'
import { BrandLogo } from './BrandMark'

export type WorkspaceIcon = 'overview' | 'pages' | 'programmes' | 'stories' | 'events' |
  'resources' | 'team' | 'partners' | 'media' | 'inbox' | 'integrations' |
  'branding' | 'organisation' | 'navigation' | 'settings' | 'users' | 'roles' | 'audit'
export type WorkspaceNavItem = { label: string; href: string; icon: WorkspaceIcon }
export type WorkspaceNavSection = { name: string; items: WorkspaceNavItem[] }

const icons: Record<WorkspaceIcon, LucideIcon> = {
  overview: LayoutDashboard,
  pages: FileText,
  programmes: HeartHandshake,
  stories: BookOpen,
  events: CalendarDays,
  resources: FolderOpen,
  team: UsersRound,
  partners: Network,
  media: ImageIcon,
  inbox: Inbox,
  integrations: Network,
  branding: Palette,
  organisation: Globe2,
  navigation: ListTree,
  settings: Settings2,
  users: UsersRound,
  roles: ShieldCheck,
  audit: Activity,
}

function isActive(path: string, href: string) {
  if (href === '/admin/collections/pages/workspace') return path === '/admin/collections/pages' || path.startsWith('/admin/collections/pages/')
  return path === href || (href !== '/admin' && path.startsWith(href + '/'))
}

/** Shares Payload's nav state but never writes preferences without authentication. */
export function WorkspaceNavigationClient({
  sections,
  organisation,
  imageUrl,
  userLabel,
}: {
  sections: WorkspaceNavSection[]
  organisation: string
  imageUrl?: string | null
  userLabel: string
}) {
  const pathname = usePathname()
  const { navOpen, navRef, setNavOpen } = useNav()
  useEffect(() => {
    const large = window.matchMedia('(min-width: 851px)')
    // The admin has a persistent sidebar on desktop; a stale saved Payload
    // preference must not collapse its grid into an empty first column.
    const sync = () => setNavOpen(large.matches)
    sync()
    large.addEventListener('change', sync)
    return () => large.removeEventListener('change', sync)
  }, [setNavOpen])
  return <>
    {!navOpen && <button type="button" className="ngo-nav-reopen" onClick={() => setNavOpen(true)}
      aria-label="Open workspace navigation"><Menu size={21} aria-hidden="true" /></button>}
    {navOpen && <button type="button" className="ngo-nav-scrim" aria-label="Close navigation"
      onClick={() => setNavOpen(false)}/>}
    <div ref={navRef} className={'nav ngo-nav' + (navOpen ? ' ngo-nav--open nav--is-open' : ' ngo-nav--closed')}
      aria-label="Workspace navigation" data-ngo-nav>
      <div className="ngo-nav__top">
        <Link href="/admin" className="ngo-nav__brand">
          <BrandLogo label={organisation} imageUrl={imageUrl}/>
        </Link>
        <button type="button" className="ngo-nav__close" aria-label="Collapse navigation"
          onClick={() => setNavOpen(false)}><ChevronsLeft size={20} aria-hidden="true" /></button>
      </div>
      <p className="ngo-nav__caption">MANAGEMENT WORKSPACE</p>
      <div className="ngo-nav__scroll">
        {sections.map((section) => <section className="ngo-nav__section" key={section.name}>
          <h2 className="ngo-nav__section-label">{section.name}</h2>
          <nav aria-label={section.name}>
            {section.items.map((item) => {
              const Icon = icons[item.icon]
              return <Link className={'ngo-nav__item' + (isActive(pathname, item.href) ? ' ngo-nav__item--active' : '')}
                aria-current={isActive(pathname, item.href) ? 'page' : undefined}
                key={item.label} href={item.href}>
                <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
                <span>{item.label}</span>
                {item.href === '/admin/globals/branding' && <span className="ngo-nav__item-dot" aria-hidden="true" />}
              </Link>
            })}
          </nav>
        </section>)}
      </div>
      <div className="ngo-nav__bottom">
        <Link className="ngo-nav__website" href="/" target="_blank" rel="noopener noreferrer">
          <Globe2 size={18} aria-hidden="true"/><span>View public website</span><ArrowUpRight size={15} aria-hidden="true" />
        </Link>
        <div className="ngo-nav__account">
          <Link className="ngo-nav__account-link" href="/admin/account" title="My account settings">
            <span className="ngo-nav__avatar" aria-hidden="true">{userLabel.charAt(0).toUpperCase() || 'U'}</span>
            <span className="ngo-nav__account-text"><strong>{userLabel}</strong><small>Account & settings</small></span>
          </Link>
          <Link className="ngo-nav__logout" href="/admin/logout" title="Sign out" aria-label="Sign out">
            <LogOut size={18} aria-hidden="true" />
          </Link>
        </div>
        <div className="ngo-nav__help">
          <span>Elcomware NGO Platform</span><a href="/admin" aria-label="Workspace home"><CircleHelp size={15}/></a>
        </div>
      </div>
    </div>
  </>
}
