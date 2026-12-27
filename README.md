# Real Estate Agency - Luxury Marketplace

A full-stack monorepo for a luxury real estate agency, featuring a multilingual property catalog and an administrative dashboard.

## 🏗 Architecture

The project is built as a **Modern Monorepo**, ensuring code sharing and managed dependencies across the stack:

- **api-server**: NestJS backend providing a RESTful API with Prisma ORM.
- **client-portal**: Next.js (App Router) frontend for end-users to browse properties.
- **admin-panel**: Vite + React dashboard for agents to manage property listings.
- **shared/db**: Shared Prisma schema and database logic (PostgreSQL).

## ✨ Features

- **Multilingual Support**: Real-time localization (RU, EN, TH) for property titles and descriptions stored in the database.
- **Dynamic Property Management**: Adding and editing properties in the admin panel, behind a login: texts in three languages, type, status, price, coordinates and photo addresses.
- **Server-Side Revalidation**: The admin panel triggers Next.js On-Demand Revalidation to keep the client portal up-to-date.
- **Responsive UI**: Built with Tailwind CSS 4 and Lucide icons.
- **Data Fetching**: Robust state management with TanStack Query.

## 🛠 Tech Stack

- **Frontend**: Next.js 15, Vite, React 19, Tailwind CSS 4, Radix UI.
- **Backend**: NestJS, Prisma ORM, PostgreSQL.
- **Tooling**: TypeScript, ESLint, Prettier.

## 🚀 Getting Started

### Prerequisites

- Node.js (v20.19+ or v22.12+)
- npm
- PostgreSQL, or Docker to run it

### Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/yourusername/Real-Estate-Agency.git
   cd Real-Estate-Agency
   ```

2. Install dependencies:

   ```bash
   npm install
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
- **API Server**: [http://localhost:3000](http://localhost:3000)

## ☁️ Deployment

The three applications are three Vercel projects made from this repository. Each has its own `vercel.json`, and only `main` is deployed. The database is any PostgreSQL the API can reach; `vercel.json` puts the functions in Frankfurt (`fra1`), so keep the database near.

| Vercel project | Root Directory       | Environment variables                                                                                         |
| -------------- | -------------------- | ------------------------------------------------------------------------------------------------------------- |
| API            | `apps/api-server`    | `DATABASE_URL`, `ADMIN_PASSWORD`, `LOGIN_SECRET`, `REVALIDATE_SECRET`, `CLIENT_PORTAL_URL`, `ADMIN_PANEL_URL` |
| Client portal  | `apps/client-portal` | `NEXT_PUBLIC_API_URL`, `REVALIDATE_SECRET` (the API's)                                                        |
| Admin panel    | `apps/admin-panel`   | `VITE_API_URL`                                                                                                |

1. Run step 5 of the installation with the online database's address in `DATABASE_URL`. Do it before anyone opens the site: an empty list stays in the site's cache.
2. Deploy the API, then the other two with its address.
3. Give the API the addresses of the other two and deploy it again. Write addresses with `https://` and without a slash at the end.

Vercel does not run migrations. After a change of the schema, before merging it, run this with the online database's address in `DATABASE_URL`:

```bash
npx prisma migrate deploy --schema=libs/shared/db/prisma/schema.prisma
```

## 🗄 Database Schema

The project uses a dedicated `Translation` model to support multiple languages for any entity, currently applied to `Property`.

```mermaid
erDiagram
    Property ||--o{ Translation : has
    Agent ||--o{ Property : manages
    Property {
        string id
        string slug
        decimal price
        float lat
        float lng
        string type
        string status
    }
    Agent {
        string id
        string name
        string email
    }
    Translation {
        string id
        string lang
        string field
        string content
    }
```

## 📄 License

MIT
