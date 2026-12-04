'use client'

import type { FormEvent } from 'react'
import { useId, useState } from 'react'
import { ArrowRight, CircleCheck } from 'lucide-react'

type Kind = 'contact' | 'volunteer' | 'newsletter'
export function ContactForm({
  kind,
  organisation,
}: {
  kind: Kind
  organisation: string
}) {
  const id = useId()
  const [state, setState] = useState<'idle' | 'sending' | 'success' | 'error'>(
    'idle',
  )
  const [error, setError] = useState('')
  const newsletter = kind === 'newsletter'
  const label = newsletter
    ? 'Request newsletter updates'
    : kind === 'volunteer'
      ? 'Send volunteer enquiry'
      : 'Send message'
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (state === 'sending') return
    const form = event.currentTarget
    const data = new FormData(form)
    setState('sending')
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: data.get('name'),
          email: data.get('email'),
          kind,
          message: data.get('message') || 'I would like newsletter updates.',
          consent: data.get('consent') === 'yes',
          website: data.get('website') || '',
        }),
      })
      if (!response.ok) {
        setError(
          response.status === 429
            ? 'Several requests arrived recently. Please wait a few minutes and try again.'
            : response.status === 400
              ? 'Please check your name, email, message and consent, then try again.'
              : 'Your message could not be saved. Your entries are still here. Please try again.',
        )
        setState('error')
        return
      }
      form.reset()
      setState('success')
    } catch {
      setError(
        'The connection was interrupted. Your entries are still here. Please try again.',
      )
      setState('error')
    }
  }
  return (
    <div className="contact-panel">
      <div role="status">
        {state === 'success' && (
          <div className="form-success">
            <CircleCheck aria-hidden="true" />
            <div>
              <strong>Thank you for getting in touch.</strong>
              <p>
                Your {newsletter ? 'request' : 'enquiry'} has been received.
              </p>
            </div>
          </div>
        )}
      </div>
      {state !== 'success' && (
        <form onSubmit={submit}>
          <div className="form-pair">
            <label htmlFor={`${id}-name`}>
              Your name
              <input
                id={`${id}-name`}
                name="name"
                autoComplete="name"
                required
                minLength={2}
                maxLength={120}
              />
            </label>
            <label htmlFor={`${id}-email`}>
              Email address
              <input
                id={`${id}-email`}
                name="email"
                type="email"
                autoComplete="email"
                required
                maxLength={254}
              />
            </label>
          </div>
          {!newsletter && (
            <label htmlFor={`${id}-message`}>
              Message
              <textarea
                id={`${id}-message`}
                name="message"
                rows={5}
                required
                minLength={10}
                maxLength={4000}
              />
            </label>
          )}
          <div className="honeypot" aria-hidden="true">
            <label>
              Website
              <input name="website" tabIndex={-1} autoComplete="off" />
            </label>
          </div>
          <label className="consent">
            <input type="checkbox" name="consent" value="yes" required />
            <span>
              I agree that {organisation} may use these details to{' '}
              {newsletter
                ? 'respond to my request for newsletter updates'
                : 'respond to my enquiry'}
              .
            </span>
          </label>
          {state === 'error' && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button
            className="action action--primary"
            disabled={state === 'sending'}
          >
            {state === 'sending' ? 'Sending…' : label}
            <ArrowRight size={17} aria-hidden="true" />
          </button>
        </form>
      )}
    </div>
  )
}
