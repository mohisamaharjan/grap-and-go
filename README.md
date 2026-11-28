# Grab & Go — Next.js (Production)

Order-ahead coffee & hot-food pickup shop: customers pick from a 4-item menu, get a
pickup code (G-101, G-102, …), watch the live pickup board, and grab their bag with
zero waiting. The owner runs everything from a PIN-gated Counter: today's orders and
sales, preparing → ready → picked up, a menu editor, security (change PIN / lock),
and full data backup & restore.

## Stack

- Next.js 15.5, TypeScript, Tailwind CSS
- Drizzle ORM + PostgreSQL (Neon in production, any `DATABASE_URL`)
- bcrypt-hashed owner PIN (no preset — owner creates it on first open)
- DB-backed sessions: hashed tokens, httpOnly cookies
- Zod validation on every API

## Local setup

See **DEPLOY.md** for the full Neon + VS Code + GitHub + Vercel walkthrough.

```bash
npm install
# fill .env.local from .env.example
npm run db:migrate
npm run db:seed
npm run dev
```

## Routes

- `/` — shop front: menu, order ahead, pickup board, track by code
- `/counter` — owner view (PIN-gated)
- Public APIs: `GET /api/menu`, `GET /api/board`, `POST /api/orders`, `GET /api/orders/track?code=`
- Owner APIs (session required, 401 otherwise): `/api/owner/data`, `/api/owner/orders/[id]`,
  `/api/owner/menu/[id]`, `/api/owner/backups` (+ restore / export / import), `/api/auth/*`
