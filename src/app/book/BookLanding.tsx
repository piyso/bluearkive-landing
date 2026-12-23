import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, ArrowUpRight, Plus } from 'lucide-react'
import { MeetingDemo } from '@/components/MeetingDemo'
import { Plans } from '@/components/Plans'
import { BookPreview } from './BookPreview'
import s from './chapters.module.css'

const questions = [
  [
    'Which computers can I use?',
    'The early-access beta is for Macs with Apple silicon (M1 or later). Windows and Linux versions are planned.',
  ],
  [
    'Does a bot join the meeting?',
    'No. BlueArkive captures audio from your microphone and your Mac, so you can use it for video calls or in-person conversations. Let everyone know and get their consent before recording.',
  ],
  [
    'Can I take notes offline?',
    'Yes. Download the models once during setup. After that you can record, transcribe, summarize and search meetings on your Mac without an internet connection.',
  ],
  [
    'Are there recording limits?',
    'Local Core has no monthly minute allowance or meeting length limit. Your recordings and notes use storage on your Mac.',
  ],
  [
    'What changes when I turn on cloud features?',
    'Pro lets you enable end-to-end encrypted sync. Cloud Analysis is a separate choice. It sends readable meeting text, including transcripts, notes, summaries, decisions and tasks, to PiyAPI. Questions, searches and relevant excerpts can also be sent. Your audio stays on your Mac.',
  ],
  [
    'How do I get access?',
    'We invite people in small groups. Request early access with your email and we’ll contact you when your invitation is ready. Teams can also request a private demo.',
  ],
]

function Privacy() {
  return (
    <section className={s.privacy}>
      <div>
        <h2>
          Your meetings.
          <br />
          <em>Your Mac.</em>
        </h2>
        <p>
          Audio stays on your Mac. Your notes and transcripts live in an encrypted database, and you
          can search them offline after setup.
        </p>
        <p>
          On Pro, you choose whether to sync devices or enable Cloud Analysis. Each has its own
          switch.
        </p>
        <Link className="text-link" href="/privacy">
          Read our privacy policy <ArrowUpRight size={17} />
        </Link>
      </div>
      <figure>
        <Image
          src="/lighthouse.webp"
          alt="A lighthouse on a rocky shore"
          width={1672}
          height={941}
          unoptimized
        />
        <figcaption>01 &nbsp; / &nbsp; Private by default</figcaption>
      </figure>
    </section>
  )
}

function Questions() {
  return (
    <section className={s.questions}>
      <div className={s.answers}>
        <div>
          <h2>
            Before your
            <br />
            <em>first meeting.</em>
          </h2>
          <a className="text-link" href="mailto:support@bluearkive.com">
            Contact us <ArrowUpRight size={17} />
          </a>
        </div>
        <div>
          {questions.map(([question, answer]) => (
            <details key={question} name="answer">
              <summary>
                {question}
                <Plus size={19} />
              </summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </div>
      <div className={s.end}>
        <Link href="/apply">
          Get early access <ArrowRight size={17} />
        </Link>
        <Link href="/apply?type=demo">Request a team demo</Link>
        <Link href="/privacy">Privacy policy</Link>
        <Link href="/terms">Terms of service</Link>
        <span>© 2026 BlueArkive</span>
      </div>
    </section>
  )
}

export function BookLanding() {
  return (
    <BookPreview
      chapters={[
        { id: 'features', title: 'How it works', content: <MeetingDemo /> },
        { id: 'trust', title: 'Privacy', content: <Privacy /> },
        { id: 'pricing', title: 'Pricing', content: <Plans /> },
        { id: 'faq', title: 'FAQ', content: <Questions /> },
      ]}
    />
  )
}
