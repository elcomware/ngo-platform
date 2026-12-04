import { withPayload } from '@payloadcms/next/withPayload'

const nextConfig = {
  output: 'standalone',
  outputFileTracingExcludes: { '*': ['./.env*', './.cache/**', './.data/**', './media/**', './tests/**', './docs/**'] },
  poweredByHeader: false,
  reactStrictMode: true,
  // Trusted, loopback-proxied development host. No wildcard or public exposure.
  allowedDevOrigins: ['ngo-platform.test'],
  experimental: { serverActions: { bodySizeLimit: '2mb' } },
  // One installed NGO per deployment. Keep old /tenant/admin bookmarks working
  // without presenting a separate or fictional multi-tenant admin interface.
  async redirects() {
    return [{ source: '/tenant/admin', destination: '/admin', permanent: false }]
  },
  async headers() {
    return [{ source: '/(.*)', headers: [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
      { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
      { key: 'Content-Security-Policy', value: "object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'" },
    ] }]
  },
}
export default withPayload(nextConfig)

