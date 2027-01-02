# Real Estate Agency - Luxury Marketplace

A full-stack monorepo for a luxury real estate agency, featuring a multilingual property catalog and an administrative dashboard.

**Live site: [English](https://rea-site-tau.vercel.app/en), [Russian](https://rea-site-tau.vercel.app/ru), [Thai](https://rea-site-tau.vercel.app/th)**. The first page can take a few seconds: the free database sleeps when nobody visits.

**Admin panel: [rea-admin-sand.vercel.app](https://rea-admin-sand.vercel.app/)**. It is behind a password; the last picture shows it.

This is a demonstration project: the homes are not for sale.

<img src="docs/site.jpg" alt="The first page of the site: a map of Phuket with six markers, a panel of filters and cards of homes with prices in baht and dollars" width="100%">

<p>
  <img src="docs/phone.jpg" alt="The page of a villa on a phone: a photo, the price in baht and dollars, the buttons to save and to share" width="32%">
  <img src="docs/admin.jpg" alt="The window of the admin panel that edits a home: its texts in three languages, type, price and place" width="66%">
</p>

## 🏗 Architecture

The project is built as a **Modern Monorepo**, ensuring code sharing and managed dependencies across the stack:

- **api-server**: NestJS backend providing a RESTful API with Prisma ORM.
- **client-portal**: Next.js (App Router) frontend for end-users to browse properties.
- **admin-panel**: Vite + React dashboard for agents to manage property listings.
- **shared/db**: Shared Prisma schema and database logic (PostgreSQL).

## ✨ Features

- **Property Catalog on a Map**: All properties on a map of Phuket (Leaflet, OpenStreetMap) and in a list, with filters by type, bedrooms, price and ownership and an order by price or date. The choice is in the page's address. Prices are in baht; in English and Russian also in dollars, by the daily rate of the European Central Bank.
- **Inquiries**: A visitor leaves an inquiry on the property's page, with a day for a viewing if they like, or writes to the agency in WhatsApp, Telegram or LINE; the admin reads it in the admin panel and marks it as handled or deletes it. A message in Telegram tells of a new one, without the visitor's contacts.
- **Multilingual Support**: Real-time localization (RU, EN, TH) for property titles and descriptions stored in the database. Each language has its own addresses (`/en`, `/ru`, `/th`), page titles, previews of shared links and a place in `sitemap.xml`.
- **Dynamic Property Management**: Adding, editing and deleting properties in the admin panel, behind a login: texts in three languages, type, status, price, coordinates, photos, a floor plan and facts (bedrooms, bathrooms, areas, ownership). Photos are uploaded from the computer to Vercel Blob, made small in the browser, or given as addresses. An uploaded photo that no property has any more is deleted there. A deleted property can be restored from the trash for 30 days, then it is erased with its photos and inquiries.
- **Server-Side Revalidation**: When a property is added, edited, deleted or restored, the API triggers Next.js On-Demand Revalidation, so the client portal shows the new data at once.
- **Search in Words**: "villa, 3 bedrooms, up to 50 million", in any of the three languages, turns into the filters. A model of Cloudflare Workers AI reads it; without its key the site has only the filters.
- **Favourites**: Saved properties stay in the visitor's browser; a property's page has a share button and similar properties.
- **Photos**: A gallery in full size; the site's own photos are sent in the size of the screen.
- **Rate Limits**: Logins and inquiries are limited by the visitor's address.
- **Responsive UI**: Built with Tailwind CSS 4 and Lucide icons.
- **Data Fetching**: Robust state management with TanStack Query.

## 🛠 Tech Stack

- **Frontend**: Next.js 16, Vite, React 19, Tailwind CSS 4, TanStack Query, Leaflet.
- **Backend**: NestJS, Prisma ORM, PostgreSQL, Zod.
- **Tooling**: TypeScript, Vitest, ESLint, Prettier, GitHub Actions, CodeQL.
- **Hosting**: Vercel, Neon.

## 🚀 Getting Started

### Prerequisites

- Node.js 22 (v22.12+)
- npm
- PostgreSQL, or Docker to run it

### Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/Alexandr-Paleev/Real-Estate-Agency.git
   cd Real-Estate-Agency
   ```

2. Install dependencies:

   ```bash
   npm ci
   ```

3. Set up environment variables:
   Create a `.env` file in the root based on `.env.example`. Set `ADMIN_PASSWORD` (at least 12 characters) to log in to the admin panel.

   Do this before the next step: the API finds the file through the Prisma client. If you add `.env` later, run step 5's first command again.

4. Start PostgreSQL. With Docker, at the address from `.env.example`:

   ```bash
   docker run -d --name real-estate-db -p 5432:5432 \
     -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=real_estate postgres:17
   ```

   With a PostgreSQL of your own, create a database and put its address into `DATABASE_URL`.

5. Create the tables and fill them:

   ```bash
   npx prisma generate --schema=libs/shared/db/prisma/schema.prisma
   npx prisma migrate deploy --schema=libs/shared/db/prisma/schema.prisma
   npm run db:seed
   ```

After changing `schema.prisma`, write a migration for it:

```bash
npx prisma migrate dev --schema=libs/shared/db/prisma/schema.prisma
```

### Running Locally

Run all applications in development mode:

```bash
npm run dev
```

- **Client Portal**: [http://localhost:4200](http://localhost:4200)
- **Admin Panel**: [http://localhost:4300](http://localhost:4300)
- **API Server**: [http://localhost:3000/api/properties](http://localhost:3000/api/properties)

### Checks

CI runs these on every pull request:

```bash
npm run lint
npx tsc --noEmit -p apps/api-server/tsconfig.app.json
npx tsc --noEmit -p apps/admin-panel/tsconfig.app.json
npm test --workspaces --if-present
npm run build
```

The search in words has 15 examples for the real model. They run only with Cloudflare's two variables set, so not in CI:

```bash
npm test -w @real-estate-agency/client-portal -- examples
```

Then CI runs the browser tests: the map in three languages, an inquiry, an edit that shows on the site. They need Google Chrome, the build above, free ports 3000, 4200 and 4300, and a database of their own, because they write into it:

```bash
docker exec real-estate-db createdb -U postgres e2e
export DATABASE_URL=postgresql://postgres:postgres@localhost:5432/e2e
npx prisma migrate deploy --schema=libs/shared/db/prisma/schema.prisma
npm run db:seed
npm run e2e
```

After a merge, when Vercel is ready, and once a day the workflow `Live site` opens every page of the live site: Vercel can render a page differently than `next start` on GitHub. It only reads. The addresses are in `e2e/live.config.ts` and `e2e/live.check.ts`. By hand:

```bash
npx playwright test -c e2e/live.config.ts
```

## ☁️ Deployment

The three applications are three Vercel projects made from this repository. Each has its own `vercel.json`, and only `main` is deployed. The database is any PostgreSQL the API can reach; `vercel.json` puts the functions in Frankfurt (`fra1`), so keep the database near.

| Vercel project | Root Directory       | Environment variables                                                                                                                                                                                                |
| -------------- | -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| API            | `apps/api-server`    | `DATABASE_URL`, `ADMIN_PASSWORD`, `LOGIN_SECRET`, `REVALIDATE_SECRET`, `CLIENT_PORTAL_URL`, `ADMIN_PANEL_URL`; for messages `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`; for uploads connect a public Vercel Blob store |
| Client portal  | `apps/client-portal` | `NEXT_PUBLIC_API_URL`, `REVALIDATE_SECRET` (the API's); for chat buttons `CONTACT_WHATSAPP`, `CONTACT_TELEGRAM`, `CONTACT_LINE`; for the search in words `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`             |
| Admin panel    | `apps/admin-panel`   | `VITE_API_URL`                                                                                                                                                                                                       |

1. Run step 5 of the installation with the online database's address in `DATABASE_URL`. Do it before anyone opens the site: an empty list may stay in the site's cache for an hour.
2. In the client portal's project switch on Web Analytics: on Vercel the site loads its counter of visits.
3. Deploy the API, then the other two with its address.
4. Give the API the addresses of the other two and deploy it again. Write addresses with `https://` and without a slash at the end.

Vercel does not run migrations. After a change of the schema, before merging it, run this with the online database's address in `DATABASE_URL`:

```bash
npx prisma migrate deploy --schema=libs/shared/db/prisma/schema.prisma
```

## 🗄 Database Schema

The project uses a dedicated `Translation` model to support multiple languages for any entity, currently applied to `Property`.

```mermaid
erDiagram
    Property ||--o{ Translation : has
    Property ||--o{ PropertyImage : has
    Property ||--o{ Inquiry : receives
    Agent ||--o{ Property : manages
    Property {
        string id
        string slug
        decimal price
        float lat
        float lng
        string type
        string status
        datetime createdAt
        datetime deletedAt
        int bedrooms
        int bathrooms
        int area
        int landArea
        string tenure
        string agentId
    }
    PropertyImage {
        string id
        string url
        int position
        string propertyId
    }
    Inquiry {
        string id
        string propertyId
        string name
        string contact
        string message
        datetime createdAt
        boolean handled
    }
    Agent {
        string id
        string name
        string email
    }
    Translation {
        string id
        string entityId
        string entityType
        string lang
        string field
        string content
    }
```

## 📄 License

MIT
