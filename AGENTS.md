# PixelMart — Server / Backend Agent Instructions

> **Scope: BACKEND ONLY.** This directory (`/pixelmart/server`) contains the Express + TypeScript + MongoDB API. Never write Next.js/React pages, UI components, CSS, or frontend deployment config here — all frontend work lives in `/pixelmart/client`. Frontend-specific instructions are kept in `client/AGENTS.md`.

---

## 1. Project Identity & Stack

- **PixelMart** is a multi-vendor digital product marketplace (templates, UI kits, source code, graphics, e-books, presentation templates, and other downloadable assets).
- Stack: **Node.js, Express 5, TypeScript (ESM), MongoDB + Mongoose, Zod, JWT, Better Auth JWT verification, SSLCommerz, AI API**.
- Architecture: **modular (feature-based)**. Every feature under `src/modules/<feature>/` owns its `model`, `interface`, `validation`, `controller`, `service`, and `route`. Shared code lives in `config/`, `middlewares/`, `services/`, `utils/`, `constants/`, `types/`, `validators/`. All routes are registered in `src/routes/index.ts` and mounted under `/api` in `src/app.ts`.

### Request flow (maintain this order)

```text
Request → CORS → Rate Limit → authenticate (JWT/Better Auth) → authorizeRoles
        → ownership check → validateRequest (Zod) → Controller → Service
        → Mongoose Model / External API → ApiResponse
        (errors) → catchAsync → ApiError → globalErrorHandler
```

- Use `.js` extensions on relative imports (`"type": "module"` with `tsc` output to `dist/`).
- Always wrap async controllers with `catchAsync`, throw `ApiError(statusCode, message)`, and respond through `ApiResponse` (`statusCode`, `success`, `message`, `data`).
- Validate every `body`, `query`, and `params` with Zod before reaching controllers. Never trust client input.

---

## 2. Environment Variables (mandatory — never hardcode secrets)

Read only from `src/config/env.config.ts`; load via `dotenv` from `.env`. Commit `.env.example`, **never `.env`**.

| Variable | Purpose |
| --- | --- |
| `PORT` | Server port (default `5000`) |
| `NODE_ENV` | `development` / `production` |
| `DATABASE_URL` | MongoDB connection string (credentials must come from env) |
| `BETTER_AUTH_SECRET` | Secret shared with Better Auth |
| `BETTER_AUTH_URL` | Better Auth base URL |
| `JWT_SECRET` | Secret for verifying Better Auth-issued JWTs |
| `FRONTEND_URL` | Comma-separated allowed CORS origins |
| `SSLCOMMERZ_STORE_ID` | SSLCommerz store ID |
| `SSLCOMMERZ_STORE_PASSWORD` | SSLCommerz store password |
| `SSLCOMMERZ_IS_LIVE` | `true` / `false` |
| `AI_API_KEY` | AI provider key (server-side only) |

- CORS (`src/config/cors.config.ts`) must allow only `FRONTEND_URL` origins with `credentials: true`; no wildcard `*` in production, no CORS/404/504 errors on the live API.
- Provide a health/root endpoint and a `notFoundHandler` that returns structured JSON (never an HTML 404 for `/api/*`).
- Keep `src/config/betterAuth.config.ts` complete if Better Auth is instantiated server-side; use the MongoDB Adapter and environment variables only.

---

## 3. Authentication, JWT Verification & RBAC (Challenge 4)

- **Exactly three roles** in `src/constants/roles.ts`: `buyer`, `seller`, `admin` (`ROLE.BUYER`, `ROLE.SELLER`, `ROLE.ADMIN`). Never introduce a fourth role such as `user`.
- Better Auth with the MongoDB Adapter handles registration/login (email + password, and Google social login when configured) and issues JWTs via the `jwt()` plugin. The Express backend verifies that JWT, then loads the user from MongoDB to get the authoritative `role` and `status`.
- Reusable middlewares:
  - `authenticate` / `optionalAuthenticate` (`auth.middleware.ts`) — extract `Bearer` token or `token` cookie, `verifyToken`, 401 for missing/invalid/expired tokens, 403 for `blocked` users, attach `req.user = { userId, role, status, email, name }`.
  - `authorizeRoles(...roles)` (`role.middleware.ts`) — guard by role.
  - Ownership middleware (`ownership.middleware.ts`) — verify `req.user.userId` owns the target resource (product, order, review, cart, application).
- **Never trust client-supplied `userId`, `role`, or `status`.** Always derive identity from the verified token/session and database record.
- Registration (including Google login) defaults to `ROLE.BUYER`. Password rules: ≥ 6 characters, ≥ 1 uppercase, ≥ 1 lowercase. No email verification or forgot-password flow.
- Users can never promote themselves to Seller/Admin via registration, profile update, or manipulated requests. Only Admin role changes and approved Seller applications can change roles.
- **Blocked users** lose all authenticated abilities (purchasing, selling, uploading, dashboards, reviews, cart) until an Admin unblocks them.
- Prevent accidental removal/demotion of the **only active Admin** account.
- Document in the README how Better Auth JWTs are verified by Express.

---

## 4. Public Catalog API (Challenges 1 & 2)

Only `approved` products are visible to public/guest requests.

- `GET /api/products` — server-side **search, filtering, sorting, and pagination working together** through URL query parameters:
  - Search: product `name`, `description`/`shortDescription`, and `tags` (case-insensitive).
  - Filters: `category`, `minPrice`, `maxPrice`, `minRating`/`rating`, `fileType`.
  - Sort: `price_asc`, `price_desc`, `newest` (recently added), `best_selling` (popularity via `totalSales`).
  - Pagination: `page`, `limit` and response `meta: { page, limit, total, totalPages }`.
  - Currently `product.service.ts`/`product.validation.ts` implement search, category, price, and `newest/oldest/price_asc/price_desc/rating` — **complete rating filter, `fileType` filter, and `best_selling` sort using `totalSales`** so the backend satisfies every requirement.
- `GET /api/products/:id` — full approved product details: name, category, short & full description, thumbnail + preview images, price/discount price, seller name/id, rating, verified reviews, file type, file size, tags, last-updated, downloadable-file info (never the private storage path).
- Home data endpoints (or dedicated `/api/home`): 6 featured approved products via MongoDB `.limit(6)`, trending products sorted by `totalSales`, selected sellers with published product count, ≥ 4 genuine customer reviews with reviewer name/rating/comment/product.
- `GET /api/categories` — active categories for dropdowns.

---

## 5. Domain Rules by Module

### Product & Seller
- `POST /api/products` — Seller/Admin only; new seller products are always `pending` with `fileKey` (private storage identifier, never a public download URL). Validate required fields, allowed file types, and file size. Sellers cannot approve their own products.
- `PATCH /api/products/:id` and `DELETE /api/products/:id` — owner (Seller) or Admin only. Updating important product info by a Seller returns status to `pending` for re-approval. Admin rejection must record `rejectionReason` and display it to the Seller.
- Seller applications (`src/modules/seller/`): Buyer submits Store Name, Store Description, contact info; status `pending` / `approved` / `rejected`; Admin approves/rejects; approval automatically promotes the user to `ROLE.SELLER`; pending/rejected users cannot access Seller endpoints.

### Cart, Orders & Payment (SSLCommerz)
- Cart (`src/modules/cart/`) — Buyer only, one cart per user, no duplicate entries.
- Checkout order summary must reflect Subtotal, Applicable Discount, and Final Amount computed **on the server**; never trust client prices.
- Payment initiation/verification happens through Express (`src/modules/payment/`, `src/services/sslcommerz.service.ts`): init, IPN, and `validate/:tranId` against SSLCommerz; store Transaction ID, Order ID, Buyer, Gateway, Amount, Payment Status, Validation Date.
- Mark an order paid **only after gateway verification**; Admins must never manually mark unverified orders as paid. Never expose sensitive payment credentials or gateway secrets.
- Only buyers with a verified paid order can download purchased private files; use `fileStorage.service.ts` with authorization checks and a storage key.

### Reviews
- Only verified purchasers (successfully paid order for that product) may submit **one review per purchased product**.
- Buyers may update/delete **their own** reviews only. Sellers may never review their own products and may only read reviews on their own products (no edit/delete).
- Admin may remove rule-violating reviews **with a required moderation reason**.

### Dashboards (real database data only — no hardcoded/dummy stats)
- Use **MongoDB aggregation pipelines** (`Challenge 3`) in services for statistics: total sales, revenue, average ratings, product performance, monthly sales/revenue, registration stats, category distribution. Create indexes on frequently queried fields (`status`, `category`, `seller`, `regularPrice`, `rating`, `totalSales`, `createdAt`, `email`, `slug`, order `user`/`status`).
- **Buyer** (`/dashboard/buyer`): totals (purchases, spent, downloadable products, reviews), own orders, downloads, own reviews, permitted profile fields (`name`, `image`, `phone`, `bio`). Never expose/edit `role` or `status`.
- **Seller** (`/dashboard/seller`): own product counts by status, sales, ratings, monthly sales/earnings charts, best-selling products; product table with rejection reasons; sales from **paid orders only**; earnings with **10% platform commission / 90% net earnings**; read-only reviews; profile + public listings.
- **Admin** (`/dashboard/admin`): totals (users, sellers, buyers, products, pending approvals, orders, verified gross revenue), monthly charts, registration & category distribution; user management (role change within 3 roles, block/unblock), seller application review, product approve/reject (reason required)/archive/delete, orders search by ID/buyer email + status filter, payments search by Transaction ID + status filter, review moderation with reason.
- Every dashboard query must be scoped to `req.user.userId` for Buyer/Seller roles.

### AI Recommendation API (mandatory)
- Implement an AI-powered product recommendation endpoint through Express using available marketplace product data and user queries (extend `src/services/ai.service.ts` / add an `ai` module and register it in `src/routes/index.ts`).
- Keep `AI_API_KEY` strictly in backend env vars; handle provider errors gracefully with meaningful `ApiError` / 502–503 responses; do not leak stack traces or keys.

---

## 6. Delivery & Quality Checklist

- Keep `server/AGENTS.md` backend-only and `client/AGENTS.md` frontend-only; do not mix responsibilities.
- `npm run type-check` and `npm run build` must pass; server must run cleanly in production (`npm start`) on the deployed host.
- Write **≥ 12 meaningful commits** in the server repository with descriptive messages (one logical change per commit — e.g. `feat(product): add server-side rating and fileType filters`).
- Maintain `server/README.md` with purpose, tech stack, env variables, setup/run commands, endpoint table, and Better Auth JWT verification notes.
- Never commit `.env`, uploads of private product files, or secrets.
