# NyayaSaar (Next.js version)

AI Court Judgment Summarizer for District Courts, rebuilt as one Next.js app (frontend and backend together).

## Setup

1. Install packages
   ```
   npm install
   ```
2. Create a new Postgres database on Neon and copy `.env.example` to `.env`. Fill in
   `DATABASE_URL`, `DATABASE_URL_UNPOOLED` and `GROQ_API_KEY`. Put your own email in `ADMIN_EMAIL`
   if you want that account to get the ADMIN role.
3. Create the tables
   ```
   npx prisma migrate dev --name init
   ```
4. Start the app
   ```
   npm run dev
   ```
   Open http://localhost:3000

## Deploy on Vercel

Import the repository, add the same variables from `.env` in Vercel's Environment Variables, and deploy.
The build command (`prisma generate && prisma migrate deploy && next build`) creates the tables on the live database.

## Folder structure

```
app/
  (auth)/          login and register pages, with their own layout
  (main)/          pages after login, with the sidebar layout, loading.js and error.js
  actions/         Server Actions (auth, cases, hearings, profile)
  api/             Route Handlers (summarize, documents, cases, health)
  layout.js        root layout, fonts and metadata
  page.js          public home page (ISR, revalidates every hour)
components/        Sidebar, citation list, extract citations button
lib/               prisma, session, password, validation, PDF text, citations, similarity, AI summary
prisma/            schema.prisma
proxy.js           redirects to /login when there is no session cookie
instrumentation.js logs server errors
```

## Syllabus (INT257) mapping

| Topic | Where |
|---|---|
| App Router, project structure | `app/` |
| File-based, dynamic and nested routes | `app/(main)/cases/[id]/summary`, `[id]/similar` |
| Layouts, route groups | `app/layout.js`, `(auth)/layout.js`, `(main)/layout.js` |
| Navigation | `next/link`, `useRouter`, `usePathname`, `redirect` |
| Loading and error UI | `(main)/loading.js`, `(main)/error.js`, `not-found.js` |
| SSR | Dashboard, All Cases, Case Details (read cookies on every request) |
| SSG / ISR | Home page `app/page.js` with `revalidate = 3600` |
| Client-side rendering and fetching | AI Summary page calls `/api/summarize` with `fetch` |
| Server and Client Components | pages are Server Components, files with `'use client'` are Client Components |
| Caching and revalidation | `revalidatePath` after every mutation, `cache()` for the session |
| Route Handlers, REST, HTTP methods | `app/api/cases` (GET, POST), `app/api/cases/[id]` (GET, PUT, DELETE) |
| Server Actions, form handling | `app/actions/*`, `useActionState` on login, register and profile |
| Form validation | `lib/validate.js` (server) and checks in the forms (client) |
| File upload | Upload Judgment, PDF saved in the database |
| Data mutations, optimistic UI | Hearing status uses `useOptimistic` |
| Authentication, sessions | `lib/session.js`, `Session` table, httpOnly cookie |
| Protected routes | `proxy.js` and `requireUser()` |
| Authorization, role-based access | every query filters by `userId`, `/admin` only for ADMIN |
| ORM, CRUD, database connectivity | Prisma with Postgres, `prisma/schema.prisma` |
| Environment variables | `.env`, `process.env` |
| Image optimization | `next/image` for the logo |
| Metadata API, SEO | `metadata` on every page, title template in `app/layout.js`, `generateMetadata` on Case Details |
| Code splitting, lazy loading | `next/dynamic` loads the Edit Case form only when opened |
| Fonts | `next/font/google` |
| Proxy | `proxy.js` |
| Edge Runtime | `app/api/health/route.js` |
| Error logging | `instrumentation.js` (`onRequestError`) and `error.js` |

## Not from the syllabus

- **Groq AI** writes the summary. It is called with the normal `fetch` API from `lib/summary.js`.
- **pdf-parse** reads the text out of the PDF.
- **Tailwind CSS** is used for styling (it is offered by `create-next-app`).
