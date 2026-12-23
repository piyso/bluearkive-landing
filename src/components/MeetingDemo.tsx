'use client'

import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  AudioLines,
  Check,
  ChevronDown,
  CornerDownRight,
  ListChecks,
  MessageCircle,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react'
import s from './MeetingDemo.module.css'

const meetings = [
  {
    title: 'Product sync',
    speakers: ['Maya', 'Alex'],
    lines: [
      'Support needs two more days to test the new checkout.',
      'Let’s move the launch to Thursday, then.',
      'I’ll send the updated timeline to the team today.',
    ],
    decision: 'Move the checkout launch to Thursday.',
    task: 'Send the updated timeline to the team today.',
    question: 'Why did we move the launch?',
    answer: 'Support needed two more days to test the new checkout.',
  },
  {
    title: 'Engineering review',
    speakers: ['Aditi', 'Sam'],
    lines: [
      'The dashboard slows down when reports run.',
      'Let’s move those reads to a Postgres replica.',
      'I’ll draft the migration plan by Monday.',
    ],
    decision: 'Run report queries on a Postgres replica.',
    task: 'Draft the migration plan by Monday.',
    question: 'Why are we adding a replica?',
    answer: 'Report queries were slowing down the dashboard.',
  },
  {
    title: 'Leadership meeting',
    speakers: ['Leo', 'Priya'],
    lines: [
      'We’ve had six requests for an annual plan.',
      'Let’s offer it to our current customers first.',
      'I’ll share the offer with them on Friday.',
    ],
    decision: 'Offer the annual plan to existing customers first.',
    task: 'Send the annual offer to existing customers on Friday.',
    question: 'How many people asked for annual plans?',
    answer: 'The team received six requests for an annual plan.',
  },
  {
    title: 'User interview',
    speakers: ['Nina', 'Jun'],
    lines: [
      'I couldn’t find the export button in Settings.',
      'We’ll move it next to the report.',
      'I’ll try the new layout in tomorrow’s session.',
    ],
    decision: 'Place the export button next to the report.',
    task: 'Try the new layout in tomorrow’s session.',
    question: 'What was hard to find?',
    answer: 'Nina couldn’t find the export button in Settings.',
  },
]

const steps = [
  {
    title: 'Capture the conversation',
    text: 'Start recording on your Mac. BlueArkive transcribes the call while you listen.',
    icon: AudioLines,
  },
  {
    title: 'Review what matters',
    text: 'Get a summary with the decisions, who owns each task, and when it’s due.',
    icon: ListChecks,
  },
  {
    title: 'Ask your meetings',
    text: 'Find an answer later and check the words behind it in the transcript.',
    icon: MessageCircle,
  },
]
const times = ['01:12', '01:18', '01:24']

export function MeetingDemo() {
  const [index, setIndex] = useState(0)
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [source, setSource] = useState(0)
  const section = useRef<HTMLElement>(null)
  const meeting = meetings[index]
  const question = [meeting.question, 'What did we decide?', 'Who’s following up?'][source]
  const answer = [meeting.answer, meeting.decision, meeting.speakers[0] + ' took this task.'][
    source
  ]

  useEffect(() => {
    const element = section.current
    if (!element) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !element.closest('[inert]')) {
          if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) setPlaying(true)
          observer.disconnect()
        }
      },
      { threshold: 0.45 }
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (!playing) return
    const timer = window.setTimeout(() => {
      if (step === steps.length - 1) setPlaying(false)
      else setStep(step + 1)
    }, 7500)
    return () => clearTimeout(timer)
  }, [step, playing])

  function show(next: number) {
    setPlaying(false)
    setStep(next)
  }

  const replay = step === steps.length - 1 && !playing
  const Control = playing ? Pause : replay ? RotateCcw : Play
  return (
    <section className={s.section} ref={section} aria-labelledby="demo-heading">
      <div className={s.title}>
        <span className="kicker">How it works</span>
        <h2 id="demo-heading">
          What did we <em>decide?</em>
        </h2>
      </div>
      <div className={s.layout} id="roles">
        <div className={s.steps}>
          {steps.map(({ title, text, icon: Icon }, i) => (
            <button
              key={title}
              type="button"
              onClick={() => show(i)}
              aria-pressed={i === step}
              aria-controls="engine"
            >
              <Icon size={23} strokeWidth={1.6} />
              <span>
                {title}
                <small>{text}</small>
              </span>
            </button>
          ))}
        </div>
        <div className={s.preview}>
          <div className={s.toolbar}>
            <label>
              <select
                value={index}
                aria-label="Sample meeting"
                onChange={e => {
                  setIndex(Number(e.target.value))
                  show(step)
                }}
              >
                {meetings.map((item, i) => (
                  <option key={item.title} value={i}>
                    {item.title}
                  </option>
                ))}
              </select>
              <ChevronDown size={17} />
            </label>
            <button
              type="button"
              onClick={() => {
                if (replay) setStep(0)
                setPlaying(!playing)
              }}
            >
              <Control size={14} fill={replay ? 'none' : 'currentColor'} />
              {playing ? 'Pause' : replay ? 'Replay' : 'Play'} demo
            </button>
          </div>
          <div className={s.paper} id="engine" aria-live={playing ? 'off' : 'polite'}>
            <div className={s.paperTitle}>
              <span aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              Example meeting
            </div>
            <div key={step + '-' + index} className={s.content}>
              {step === 0 && (
                <>
                  <h3>
                    Live transcript <AudioLines size={23} />
                  </h3>
                  {meeting.lines.map((line, i) => (
                    <p key={line}>
                      <strong>{meeting.speakers[i % 2]}</strong> <time>{times[i]}</time>
                      <br />
                      {line}
                    </p>
                  ))}
                </>
              )}
              {step === 1 && (
                <>
                  <h3>Meeting notes</h3>
                  <h4>Decision</h4>
                  <p>{meeting.decision}</p>
                  <h4>Action item</h4>
                  <p className={s.task}>
                    <Check size={18} />
                    {meeting.task}
                  </p>
                  <p>
                    <strong>Owner</strong> · {meeting.speakers[0]}
                  </p>
                </>
              )}
              {step === 2 && (
                <>
                  <h3>Ask meetings</h3>
                  <div role="group" aria-label="Sample questions" className={s.prompts}>
                    {['Context', 'Decision', 'Owner'].map((label, i) => (
                      <button
                        type="button"
                        key={label}
                        aria-pressed={source === i}
                        onClick={() => {
                          setSource(i)
                          setPlaying(false)
                        }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <h4>{question}</h4>
                  <p>{answer}</p>
                  <blockquote>“{meeting.lines[source]}”</blockquote>
                  <button type="button" onClick={() => show(0)}>
                    <CornerDownRight size={16} />
                    {meeting.speakers[source % 2]} · {times[source]} · View transcript
                  </button>
                </>
              )}
            </div>
          </div>
          <div className={s.controls}>
            <span>0{step + 1} / 03</span>
            <button type="button" onClick={() => show((step + 1) % steps.length)}>
              {['See the notes', 'Ask a question', 'Back to transcript'][step]}{' '}
              <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
