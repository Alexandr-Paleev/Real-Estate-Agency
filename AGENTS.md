# AGENTS.md - Real-Estate-Agency

Rules for every agent that works here. Installation, variables and deployment
are in [README.md](README.md).

## Rules

- Git and GitHub writes are the owner's: no commit, push, merge or PR. Vercel
  deploys what is merged to `main`.
- Change only what the task needs. No new dependency without a yes.
- Do not touch unless asked: the live site and its database, Vercel's settings,
  `.env` files. Never print a secret's value.
- `prisma migrate dev` and `deploy`, `npm run db:seed` and `npm run e2e` write
  into the database of `DATABASE_URL`. Run them on a local one: of these only
  the browser tests refuse another.
- Write new comments, docs and commit messages in English. A commit's first
  line is `type: what changes`, with the types of `git log`.
- Done means checked: the commands below that the change concerns. What you did
  not run, say so.

## Map

A demonstration site of homes for sale in Phuket, in English, Russian and Thai,
with an admin panel. npm workspaces, no Nx.

- `apps/api-server` - the API: NestJS, Prisma
- `apps/client-portal` - the site: Next.js, App Router
- `apps/admin-panel` - the admin panel: Vite, React
- `libs/shared/db` - the Prisma schema, migrations, sample data, and the Zod
  schemas of properties and inquiries
- `e2e` - browser tests, and the check of the live site (`live.check.ts`)

## Commands

CI runs these, from the root, after `npm ci`:

- `npx prisma generate --schema=libs/shared/db/prisma/schema.prisma` - the
  database client; again after each change of the schema
- `npm run lint`
- `npx tsc --noEmit -p apps/api-server/tsconfig.app.json`
- `npx tsc --noEmit -p apps/admin-panel/tsconfig.app.json`
- `npm test --workspaces --if-present` - Vitest; the admin panel has no unit
  tests, `e2e` covers it
- `npm run build` - also the only check of the site's types
- `npx tsc -p e2e`, then `npm run e2e` - needs the build, Chrome and a local
  database: see "Checks" in the README

One test file: `npm test -w @real-estate-agency/api-server -- <name>`.

## Patterns

API:

- Import `libs/shared/db/src` by a relative path. By the package's name it
  builds on Vercel, but the function does not start. Specs may use the name.
- A new route has `AdminGuard` unless visitors need it. Open today:
  `GET /api/properties` and `/api/properties/<slug>`, `POST /api/inquiries` and
  `/api/login`. Both `POST`s are limited by address in `main.ts`.
- A JSON body goes through `ZodValidationPipe`: nothing else checks it before
  the database. The schemas of properties and inquiries live in
  `libs/shared/db/src/lib/schemas.ts`. The admin panel's forms of a property use
  the same ones: with a copy a form can let through what the API refuses.
- A change of a property calls `revalidate` with `properties` and
  `property-<slug>`, the tags of `kept()` on the site. Without it the site shows
  the old data for about an hour.
- A list that people see has an `orderBy`: PostgreSQL keeps no order of its own.
- Uploaded photos are deleted by `deleteUnusedPhotos`: it keeps those that a
  property shows. Where a change of a property leaves them, call it after the
  change is saved.
- A visitor's name, contact and message stay in the database and the admin
  panel: not in logs, not in Telegram.
- Read `process.env` inside the function that needs it, not at the top of a
  module: Prisma loads `.env` later.
- The address of a request to Telegram holds the token: log the name of the
  error, not the error.

Site:

- The site's own texts are in three languages. For a new one use `inLang` from
  `lib/labels.ts`. A property's texts come from the API: Russian and Thai may be
  missing there, and the API gives the English one.
- `proxy.ts` gives each language its address. Build links to the site's
  pages with `pagePath`.
- A client component that renders by the address's parameters takes them from
  `usePageParams`, not `useSearchParams`: on Vercel the server sees a `lang`
  that the browser does not, and the two render different pages.
- When the API fails to give what a page is about, throw: an empty list says that
  nothing is for sale, a 404 says that the home is gone. Extras, such as similar
  homes, are left out instead.
- Show a home's photos with `components/photo.tsx`: `next/image` alone refuses
  an address of another site.

Both the API and the site:

- A `fetch` to an outside service has an `AbortSignal.timeout`: somebody waits
  for the page or the answer.

Database:

- A change of `schema.prisma` comes with a new migration. Do not edit one that
  is in `main`: a database that has it does not run it again.
- Vercel does not run migrations. The owner runs them on the online database
  before the merge, so the code that is online must work with the new schema.
