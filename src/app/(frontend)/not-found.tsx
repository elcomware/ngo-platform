import { ActionLink, Eyebrow } from '@/components/site-ui'

export default function NotFound() {
  return (
    <div className="wrap section state-page">
      <Eyebrow>404</Eyebrow>
      <h1>Page not found</h1>
      <p>This page may have moved or is no longer published.</p>
      <ActionLink kind="primary" href="/">
        Back to home
      </ActionLink>
    </div>
  )
}
