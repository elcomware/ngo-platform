'use client'

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="wrap section state-page">
      <h1>This page could not load</h1>
      <p>Please try again in a moment.</p>
      <button className="action action--primary" onClick={reset}>
        Try again
      </button>{' '}
      <a className="reset-link" href="/">
        Back to home
      </a>
    </div>
  )
}
