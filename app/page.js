import Link from 'next/link'
import Image from 'next/image'
import { prisma } from '@/lib/prisma'

export const revalidate = 3600

async function getCounts() {
  try {
    const [judgments, summaries] = await Promise.all([prisma.case.count(), prisma.summary.count()])
    return { judgments, summaries }
  } catch {
    return { judgments: 0, summaries: 0 }
  }
}

export default async function HomePage() {
  const counts = await getCounts()

  return (
    <div className="relative overflow-hidden min-h-screen bg-court-navy text-white flex flex-col">
      <img
        src="/courthouse-bg.jpg"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover opacity-50 grayscale"
        style={{ objectPosition: '48% center' }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-court-navy/95 via-court-navy/55 to-court-navy/95" />

      <header className="relative z-10 max-w-6xl w-full mx-auto px-6 py-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Image src="/logo.png" alt="NyayaSaar logo" width={44} height={44} priority />
          <span className="font-serif text-xl sm:text-2xl font-bold text-court-gold whitespace-nowrap">NyayaSaar</span>
        </div>
        <nav className="flex items-center gap-2 sm:gap-3 text-sm">
          <Link href="/login" className="px-3 sm:px-4 py-2 rounded-lg hover:bg-white/10 whitespace-nowrap">Sign in</Link>
          <Link href="/register" className="btn-primary bg-primary-600 hover:bg-primary-500 whitespace-nowrap">Create account</Link>
        </nav>
      </header>

      <main className="relative z-10 flex-1 max-w-6xl w-full mx-auto px-6 flex flex-col justify-center py-16">
        <p className="text-sm text-court-gold">AI Court Judgment Summarizer for District Courts</p>
        <h1 className="text-4xl sm:text-5xl font-semibold leading-tight max-w-2xl mt-3">
          Lengthy judgments, <span className="text-court-gold">made clear.</span>
        </h1>
        <p className="text-white/70 mt-5 max-w-xl leading-relaxed">
          Upload a judgment PDF and read it as a summary in eight fixed parts, with its legal citations,
          similar judgments from your own cases and a calendar for your hearing dates.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/register" className="btn-primary bg-primary-600 hover:bg-primary-500 px-6 py-3">Get started</Link>
          <Link href="/login" className="px-6 py-3 rounded-lg text-sm font-medium border border-white/30 hover:bg-white/10">
            I already have an account
          </Link>
        </div>

        <div className="mt-14 flex gap-12">
          <div>
            <p className="text-4xl font-serif font-bold text-court-gold">{counts.judgments}</p>
            <p className="text-xs text-white/60 mt-1">judgments uploaded</p>
          </div>
          <div>
            <p className="text-4xl font-serif font-bold text-court-gold">{counts.summaries}</p>
            <p className="text-xs text-white/60 mt-1">summaries generated</p>
          </div>
        </div>
      </main>

      <footer className="relative z-10 max-w-6xl w-full mx-auto px-6 py-6 text-xs text-white/40">
        Summaries are a study aid for legal research and do not constitute legal advice.
      </footer>
    </div>
  )
}
