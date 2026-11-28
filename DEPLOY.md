# Grab & Go — Deploy Guide

Production version of Grab & Go: Next.js 15.5 + TypeScript + Tailwind + Drizzle ORM on
PostgreSQL (Neon), deployable to Vercel. Same features as the in-Muse review copy —
4-item menu, order-ahead pickup codes, live pickup board, PIN-gated Counter, and
in-app data backup/restore.

> Note: the Vercel connector's `list_projects` returns 403 for team scope
> `mohisas-projects-91b75bad`, so deploy through the **GitHub import** path below —
> do not wait for a direct Vercel API deploy.

## 1. Create a NEW Neon project (database)

1. Go to https://neon.tech and sign in.
2. Create a **new project** (separate from MediCart / Baithan / other projects — do not reuse a database).
3. Copy the connection string (it looks like `postgresql://user:password@ep-....aws.neon.tech/dbname?sslmode=require`).
   Keep it private — never paste it in chat, never commit it to GitHub.

Neon keeps **automatic backups / point-in-time restore** for the database, so even if
data is damaged you can roll the whole database back from the Neon console
(Branches / Restore). This is the database-level backup; the app also has its own
in-app backup (Counter → Data & backup) for menu + orders.

## 2. Run it locally in VS Code first

```bash
npm install
```

Create `.env.local` in the project root (copy `.env.example`) and fill in:

```
DATABASE_URL=<your Neon connection string>
SESSION_SECRET=<any long random text, 32+ characters>
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Then set up the database and start the site:

```bash
npm run db:migrate
npm run db:seed
npm run dev
```

- `db:migrate` creates the tables.
- `db:seed` is idempotent: it inserts the 4 menu items (Hot Coffee Rs 60,
  Chicken Momo Rs 150, Veg Chowmein Box Rs 120, Chicken Wrap Rs 180) and the owner
  row **without** a PIN. Running it again does not duplicate items or touch orders.
- Open http://localhost:3000 for the shop front and http://localhost:3000/counter
  for the owner view.

## 3. Push to a PRIVATE GitHub repo

1. Create a new **private** repository on GitHub (do not make it public — project
   history and config must stay private; never commit `.env.local` — it is already
   in `.gitignore`).
2. Push this project to it:

```bash
git init
git add .
git commit -m "Grab & Go production"
git branch -M main
git remote add origin <your private repo URL>
git push -u origin main
```

## 4. Import into Vercel

1. In the Vercel dashboard: **Add New → Project → Import** your private GitHub repo.
2. Framework preset: Next.js (auto-detected). Leave build settings at the defaults.
3. Add these environment variables in the Vercel dashboard (Production + Preview):

```
DATABASE_URL=<your Neon connection string>
SESSION_SECRET=<same long random text as before, or a new one>
NEXT_PUBLIC_APP_URL=https://<your-project>.vercel.app
```

4. Deploy. After the first deploy, if you use a custom domain, update
   `NEXT_PUBLIC_APP_URL` to the final URL and redeploy.

## 5. First visit — create the owner PIN

1. Open `https://<your-project>.vercel.app/counter`.
2. There is **no preset PIN**. The first screen asks you to create your own
   owner PIN (4–8 digits). It is stored bcrypt-hashed, never as plain text.
3. After that, the Counter (orders, sales, prices, backups) only opens with that PIN.
   Customers order on the shop front with no PIN.
4. Go to **Counter → Data & backup → Save backup now** after your first real orders,
   and download the backup file somewhere safe.

## Useful commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Local dev server |
| `npm run build` | Production build |
| `npm run db:migrate` | Apply database migrations |
| `npm run db:push` | Push schema directly (dev only) |
| `npm run db:seed` | Idempotent seed (4 menu items, no PIN) |
| `npm run typecheck` | TypeScript check |
