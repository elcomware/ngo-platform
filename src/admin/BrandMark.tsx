/**
 * Small dependency-free vector mark shared by the public login and client nav.
 * Colours inherit semantic workspace tokens instead of hardcoded NGO identity.
 */
export function BrandSymbol({ size = 38 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label="Elcomware Workspace mark" fill="none">
    <rect x="1" y="1" width="46" height="46" rx="13" fill="currentColor" opacity=".12" />
    <path d="M12 15.5 C16.9 14 20.5 14.2 24 17.3 C27.5 14.2 31.1 14 36 15.5 V31.5 C31.1 30 27.5 30.2 24 33.3 C20.5 30.2 16.9 30 12 31.5 Z"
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
