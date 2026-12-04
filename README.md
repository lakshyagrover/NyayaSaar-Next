# NyayaSaar

**AI court judgment summarizer for district courts.**
Upload a judgment PDF and get a structured eight-part summary, extracted legal citations, similar judgments from your own case library, and a hearing calendar, all in one place.

> Summaries are an AI-generated study aid for legal research. They are **not** legal advice and should be checked against the original judgment.

---

## Features

- **Judgment upload**: PDF up to 20 MB, stored in the database, with case title, number, court, date and type.
- **Text extraction**: reads the digital text layer with `pdf-parse`. If there is none (a scanned judgment), it falls back to OCR with Tesseract (English, first 15 pages).
- **AI summary in eight fixed parts**: case overview, material facts, legal issues, petitioner's arguments, respondent's arguments, court's reasoning, final order, and legal principles (ratio decidendi). Long judgments are read in chunks, condensed into notes, then summarized.
- **Citation extraction**: regex-based detection of AIR / SCC / SCR / ILR / Cr.L.J. citations, Acts and Sections, plus case names found by the AI (only kept if they appear in the judgment text).
- **Similar judgments**: finds related cases among your own uploads.
- **Hearing calendar**: schedule hearings per case and track their status.
- **Accounts and roles**: session-cookie authentication, per-user data isolation, and an admin panel for the `ADMIN` role.
- **Summary download** as a `.txt` file.

## Tech stack

| Area | Tools |
|---|---|
| Framework | Next.js 16 (App Router), React 19 |
| Database | PostgreSQL (Neon) with Prisma 6 |
| AI | Groq API (`openai/gpt-oss-120b` by default) |
| PDF / OCR | `pdf-parse`, `pdfjs-dist`, `@napi-rs/canvas`, `tesseract.js` |
| Styling | Tailwind CSS 3 |
| Auth | Own session table and httpOnly cookie, `proxy.js` for route protection |

## Getting started

### Prerequisites

- Node.js 20 or newer
- A PostgreSQL database (a free [Neon](https://neon.tech) project works well)
- A [Groq](https://console.groq.com) API key

### Installation

```bash
git clone https://github.com/lakshyagrover/NyayaSaar-Next.git
cd NyayaSaar-Next
npm install
```

### Environment variables

Copy the example file and fill it in:

```bash
cp .env.example .env
```

| Variable | Description |
|---|---|
| `DATABASE_URL` | Postgres connection string (pooled) |
| `DATABASE_URL_UNPOOLED` | Direct (non-pooled) connection string, used by Prisma migrations |
| `GROQ_API_KEY` | Your Groq API key |
| `GROQ_MODEL` | Model name (default `openai/gpt-oss-120b`) |
| `GROQ_SAFE_TPM` | Tokens-per-minute budget the app stays under (default `6500`, match your Groq plan) |
| `ADMIN_EMAIL` | The user who registers with this email gets the `ADMIN` role |
| `GMAIL_USER` | The Gmail address verification emails are sent from, e.g. `yourname@gmail.com` |
| `GMAIL_APP_PASSWORD` | A Google App Password for that account (not your real Gmail password) -- generate one at `myaccount.google.com/apppasswords` after turning on 2-Step Verification |
| `EMAIL_FROM` | "From" address shown on verification emails (defaults to `GMAIL_USER` if left blank) |
| `APP_URL` | Stable production URL used to build verification links on Vercel (e.g. `https://nyayasaar-portal.vercel.app`). Without it, links are built from the request's own host, which is wrong on a preview deployment URL (sits behind Vercel's sign-in wall). Leave blank for local dev |

Never commit `.env`. It is already listed in `.gitignore`.

### Database and run

```bash
npx prisma migrate deploy   # creates the tables
npm run dev                 # http://localhost:3000
```

Other scripts: `npm run db:studio` (browse the database), `npm run build`, `npm start`.

## Deployment (Vercel)

1. Import the repository into Vercel.
2. Add the same variables from `.env` under **Environment Variables**.
3. Deploy. The build command (`prisma generate && prisma migrate deploy && next build`) applies migrations to the live database.

Note: the summarize route sets `maxDuration = 300`. Check that your Vercel plan allows function durations that long.

## Project structure

```
app/
  (auth)/            login and register pages
  (main)/            pages after login: dashboard, cases, upload, hearings, profile, admin
    cases/[id]/        case details, summary/ and similar/ sub-pages
  actions/           Server Actions (auth, cases, hearings, profile, admin)
  api/               Route Handlers: summarize, documents, cases, health
  layout.js          root layout, fonts, metadata
  page.js            public landing page (ISR, revalidates hourly)
components/          Sidebar, MainShell, citation list, extract-citations button
lib/                 prisma, session, password, validation, pdf, ocr, citations,
                     similarity, summary (Groq pipeline), formatting helpers
prisma/              schema.prisma and migrations
proxy.js             redirects to /login when there is no session cookie
instrumentation.js   server error logging
```

## How the summary works

1. If the whole judgment fits the token budget, it is summarized in a single call.
2. Otherwise the text is split into ~10,000-character chunks, each chunk is turned into structured notes, and notes are merged until they are small enough.
3. A final call receives the notes plus the last part of the judgment (where the operative order and bench are) and returns the eight sections as JSON.
4. A built-in rate limiter keeps requests under `GROQ_SAFE_TPM`.

## Known limitations

- On the default token budget, long judgments are processed at roughly one chunk per minute, so very long documents may exceed the request time limit.
- The in-memory rate limiter and "already summarizing" lock work per server process only. They are not shared across multiple serverless instances.
- OCR covers English text and the first 15 pages only.
- Citation extraction is pattern-based and can miss unusual citation formats.
- AI output can contain mistakes. Always verify against the source judgment.

## Concepts demonstrated (course project mapping, INT257)

<details>
<summary>Show mapping</summary>

| Topic | Where |
|---|---|
| App Router, project structure | `app/` |
| Dynamic and nested routes | `app/(main)/cases/[id]/summary`, `[id]/similar` |
| Layouts, route groups | `app/layout.js`, `(auth)/layout.js`, `(main)/layout.js` |
| Loading and error UI | `(main)/loading.js`, `(main)/error.js`, `not-found.js` |
| SSR | Dashboard, All Cases, Case Details |
| SSG / ISR | Home page with `revalidate = 3600` |
| Client-side fetching | AI Summary page calls `/api/summarize` |
| Server and Client Components | pages are Server Components, `'use client'` files are Client Components |
| Caching and revalidation | `revalidatePath` after mutations, `cache()` for the session |
| Route Handlers (REST) | `app/api/cases`, `app/api/cases/[id]` |
| Server Actions, forms | `app/actions/*`, `useActionState` on login, register, profile |
| Validation | `lib/validate.js` |
| File upload | Upload Judgment, PDF stored in the database |
| Optimistic UI | Hearing status with `useOptimistic` |
| Authentication, sessions | `lib/session.js`, `Session` table |
| Protected routes, RBAC | `proxy.js`, `requireUser()`, `/admin` for ADMIN only |
| ORM and CRUD | Prisma with Postgres |
| Image, font, metadata optimization | `next/image`, `next/font/google`, Metadata API |
| Code splitting | `next/dynamic` for the Edit Case modal |
| Edge Runtime | `app/api/health/route.js` |
| Error logging | `instrumentation.js`, `error.js` |

</details>

## Disclaimer

NyayaSaar is a study and research aid. It does not provide legal advice, and its summaries are not a substitute for reading the judgment.
