'use client'

import { motion, useReducedMotion } from 'framer-motion'
import React from 'react'

const quotes = [
  "It's like having a brilliant intern who never misses anything.",
  'I can finally use an AI tool without my IT team screaming at me.',
  'I kept waiting for the paywall. It never came.',
  "It doesn't destroy my MacBook Air battery.",
  "I asked 'What did we decide?' and it pulled answers from three meetings ago.",
  'Zero cloud uploads gives me total peace of mind.',
]

export function VocMarquee() {
  const reduceMotion = useReducedMotion()
  const cardStyle: React.CSSProperties = {
    padding: '1.5rem 2rem',
    borderRadius: '1rem',
    fontSize: '0.9375rem',
    color: 'rgba(255, 255, 255, 0.88)',
    fontWeight: 500,
    fontFamily: 'var(--font-serif)',
    fontStyle: 'italic',
    flexShrink: 0,
  }
  return (
    <div
      className="voc-marquee-section"
      style={{
        overflow: reduceMotion ? 'auto' : 'hidden',
        padding: '4rem 0',
        position: 'relative',
        zIndex: 10,
      }}
    >
      <div className="voc-marquee-track" style={{ display: 'flex', whiteSpace: 'nowrap' }}>
        <motion.div
          initial={{ x: 0 }}
          animate={reduceMotion ? { x: 0 } : { x: '-50%' }}
          transition={
            reduceMotion
              ? { duration: 0 }
              : {
                  repeat: Infinity,
                  ease: 'linear',
                  duration: 40,
                }
          }
          style={{ display: 'flex', gap: '2rem', paddingRight: '2rem' }}
        >
          {quotes.map((quote, i) => (
            <div key={`q-${i}`} className="voc-quote liquid-glass" style={cardStyle}>
              &quot;{quote}&quot;
            </div>
          ))}
          {!reduceMotion && (
            <div aria-hidden="true" style={{ display: 'flex', gap: '2rem' }}>
              {quotes.map((quote, i) => (
                <div key={`dup-${i}`} className="voc-quote liquid-glass" style={cardStyle}>
                  &quot;{quote}&quot;
                </div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </div>
  )
}
