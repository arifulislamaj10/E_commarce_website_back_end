# VelouraX — Backend API

Express **modular monolith** for the VelouraX premium e-commerce platform
(`Controller → Service → Repository → Model`, per spec §4).

## Stack
Node.js · Express · MongoDB (Mongoose) · JWT + refresh tokens · Zod validation · Helmet · rate limiting · bcrypt(12)

## Modules (`src/modules/`)
`auth` · `users` · `products` · `categories` · `cart` · `orders` · `reviews` · `support` · `analytics`

## Setup
```bash
npm install
cp .env.example .env        # set MONGODB_URI + JWT secrets
npm run seed                # seed categories, products, reviews, admin + demo customer
npm run dev                 # http://localhost:5000  (npm start for production)
```
Needs a MongoDB at `MONGODB_URI` (local install or MongoDB Atlas). For a zero-infra demo set
`USE_MEMORY_DB=true` to run a throwaway in-memory database.

## Seeded accounts
| Role | Email | Password |
|------|-------|----------|
| Super Admin | `admin@velourax.com` | `Admin@1234` |
| Customer | `customer@velourax.com` | `Customer@1234` |

## Key environment variables (`.env.example`)
| Var | Purpose |
|-----|---------|
| `PORT` | API port (default 5000) |
| `MONGODB_URI` | MongoDB connection string |
| `USE_MEMORY_DB` | `true` → in-memory MongoDB for demos |
| `CLIENT_ORIGINS` | comma-separated allowed CORS origins (storefront + admin) |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` | token signing secrets |

## API
Base URL: `http://localhost:5000/api` · success envelope `{ success, message, data }` · health: `GET /health`

Route groups: `/auth` · `/products` · `/categories` · `/cart` · `/orders` · `/reviews` · `/support` · `/admin`.
See the root [`../README.md`](../README.md) for the full endpoint reference.

## Scripts
- `npm run dev` — start with file watching
- `npm start` — production start
- `npm run seed` — reset + seed the database
