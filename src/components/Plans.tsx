'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Check } from 'lucide-react'
import s from './Plans.module.css'

export function Plans() {
  const [india, setIndia] = useState(false)
  const [annual, setAnnual] = useState(false)
  const local = [
    'Unlimited local meetings',
    'Live transcription and coaching',
    'Summaries, decisions, and action items',
    'Local Ask and weekly briefings',
  ]
  const pro = [
    'Everything in Local Core',
    'Encrypted sync across your devices',
    'Optional Cloud Analysis with PiyAPI',
    'Cloud Ask and search across meetings',
  ]
  const zero = india ? '₹0' : '$0'
  const price = india ? (annual ? '₹3,799' : '₹399') : annual ? '$96' : '$10'

  return (
    <section className={s.section} aria-labelledby="plans">
      <span className="kicker">Pricing</span>
      <h2 id="plans">
        Local meetings <em>are free.</em>
      </h2>
      <div className={s.switches}>
        <div role="group" aria-label="Billing period">
          <button type="button" aria-pressed={!annual} onClick={() => setAnnual(false)}>
            Monthly
          </button>
          <button type="button" aria-pressed={annual} onClick={() => setAnnual(true)}>
            Yearly
          </button>
        </div>
        <div role="group" aria-label="Pricing region">
          <button type="button" aria-pressed={!india} onClick={() => setIndia(false)}>
            USD
          </button>
          <button type="button" aria-pressed={india} onClick={() => setIndia(true)}>
            India · INR
          </button>
        </div>
      </div>
      <div className={s.plans}>
        {[local, pro].map((items, i) => (
          <article key={i}>
            <h3>{i === 0 ? 'Local Core' : 'Pro'}</h3>
            <p aria-live="polite">
              <strong>{i === 0 ? zero : price}</strong>
              {i === 0 ? 'Free' : annual ? 'per year' : 'per month'}
            </p>
            <ul>
              {items.map(item => (
                <li key={item}>
                  <Check size={17} />
                  {item}
                </li>
              ))}
            </ul>
            <Link href="/apply" className="text-link">
              Get early access <ArrowRight size={18} />
            </Link>
          </article>
        ))}
      </div>
    </section>
  )
}
