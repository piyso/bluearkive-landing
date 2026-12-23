'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight, CircleCheck } from 'lucide-react'
import s from '@/app/apply/apply.module.css'

type FormType = 'access' | 'demo'
const contact = 'bluearkive@outlook.com'
const failed = 'We couldn’t send your request. Please try again.'

export function MembershipApplication({ initialForm }: { initialForm: FormType }) {
  const [type, setType] = useState(initialForm)
  const [sending, setSending] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState('')
  const demo = type === 'demo'

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (sending) return
    const values = new FormData(e.currentTarget)
    const field = (name: string) => String(values.get(name) ?? '').trim()
    setSending(true)
    setError('')
    try {
      const response = await fetch('/api/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          fullName: field('fullName'),
          email: field('email'),
          firm: field('firm'),
          role: field('role') || 'Not specified',
          intent: field('intent') || 'None provided',
        }),
      })
      const result = await response.json()
      if (response.ok && result?.success === true) setSuccess(true)
      else setError(typeof result?.error === 'string' ? result.error : failed)
    } catch {
      setError(failed)
    } finally {
      setSending(false)
    }
  }

  return (
    <div className={s.form}>
      {success ? (
        <div className={s.confirmation} role="status">
          <CircleCheck size={40} strokeWidth={1.4} />
          <h1>Request received.</h1>
          <p>
            We’ll email you {demo ? 'to arrange a private demo.' : 'when your invitation is ready.'}
          </p>
          <button className="text-link" type="button" onClick={() => setSuccess(false)}>
            Submit another request <ArrowRight size={17} />
          </button>
        </div>
      ) : (
        <>
          <div className={s.switcher} role="group" aria-label="Request type">
            {(['access', 'demo'] as const).map(value => (
              <button
                key={value}
                type="button"
                disabled={sending}
                aria-pressed={type === value}
                onClick={() => {
                  setType(value)
                  setError('')
                }}
              >
                {value === 'access' ? 'Early access' : 'Team demo'}
              </button>
            ))}
          </div>
          <h1>
            {demo ? (
              <>
                Request a <em>private demo.</em>
              </>
            ) : (
              <>
                Get <em>early access.</em>
              </>
            )}
          </h1>
          <p>
            {demo
              ? 'Tell us how your team meets. We’ll email you to arrange a walkthrough.'
              : 'Join the beta for Apple silicon Macs. We’ll email you when your invitation is ready.'}
          </p>
          <form onSubmit={handleSubmit}>
            <fieldset disabled={sending}>
              <label>
                Full name
                <input type="text" name="fullName" autoComplete="name" required maxLength={120} />
              </label>
              <label>
                Work email
                <input type="email" name="email" autoComplete="email" required maxLength={254} />
              </label>
              <label>
                Organization
                <input
                  type="text"
                  name="firm"
                  autoComplete="organization"
                  required
                  maxLength={160}
                />
              </label>
              <label hidden={!demo}>
                Role
                <select name="role" required={demo} disabled={!demo} defaultValue="">
                  <option value="" disabled>
                    Select your role
                  </option>
                  <option value="executive">Executive / C-suite</option>
                  <option value="investor">Investor / Partner</option>
                  <option value="legal">Legal / Compliance</option>
                  <option value="technical">Technical / Engineering</option>
                  <option value="other">Other</option>
                </select>
              </label>
              <label>
                {demo ? 'What would you like to see?' : 'How would you use BlueArkive?'}{' '}
                <span>(optional)</span>
                <textarea name="intent" rows={2} maxLength={4000} />
              </label>
              {error && (
                <p role="alert" className={s.error}>
                  {error}{' '}
                  {!error.includes(contact) && <a href={`mailto:${contact}`}>Email {contact}</a>}
                </p>
              )}
              <button type="submit" className="primary">
                {sending ? 'Sending…' : demo ? 'Request a demo' : 'Request early access'}{' '}
                <ArrowRight size={19} />
              </button>
            </fieldset>
          </form>
          <Link href="/privacy" className={s.privacy}>
            Privacy policy
          </Link>
        </>
      )}
    </div>
  )
}
