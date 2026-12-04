'use client'

import { Menu, X } from 'lucide-react'
import { useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'

export function MobileNav({
  links,
}: {
  links: { label: string; href: string }[]
}) {
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  function closeOnEscape(event: KeyboardEvent) {
    if (event.key === 'Escape' && open) {
      setOpen(false)
      trigger.current?.focus()
    }
  }
  if (!links.length) return null
  return (
    <div
      className="mobile-nav"
      onKeyDown={closeOnEscape}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
    >
      <button
        type="button"
        className="menu-toggle"
        ref={trigger}
        aria-controls="mobile-links"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {open ? (
          <X aria-hidden="true" size={21} />
        ) : (
          <Menu aria-hidden="true" size={21} />
        )}
        <span>Menu</span>
      </button>
      <nav id="mobile-links" aria-label="Mobile navigation" hidden={!open}>
        {links.map((link, i) => (
          <a key={i} href={link.href} onClick={() => setOpen(false)}>
            {link.label}
          </a>
        ))}
      </nav>
    </div>
  )
}
