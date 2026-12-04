/**
 * Small dependency-free vector mark shared by the public login and client nav.
 * Colours inherit semantic workspace tokens instead of hardcoded NGO identity.
 */
export function BrandSymbol({ size = 38 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label="Elcomware Workspace mark" fill="none">
    <rect x="1" y="1" width="46" height="46" rx="13" fill="currentColor" opacity=".12" />
    <path d="M12 31.5c5-1.5 8.8-1.2 12 1.8 3.2-3 7-3.3 12-1.8V15.5c-5-1.5-8.8-1.2-12 1.8-3.2-3-7-1.8v16Z"
      stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" />
    <path d="M24 17.5V33M17 22h3M28 22h3" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" />
    <circle cx="24" cy="9.5" r="2" fill="currentColor" />
  </svg>
}

export function BrandLogo({ label = 'NGO Workspace', imageUrl }: { label?: string; imageUrl?: string | null }) {
  return <div className="ngo-brand-logo">
    {imageUrl ? <img src={imageUrl} alt="" width={38} height={38} /> : <BrandSymbol />}
    <span><strong>{label}</strong><small>Powered by Elcomware</small></span>
  </div>
}
