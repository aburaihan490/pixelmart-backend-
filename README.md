# PixelMart Server

Backend API for **PixelMart** — a digital product marketplace built with Node.js, Express, and TypeScript. The server follows a **modular (feature-based) architecture** and handles authentication, authorization, product/category/seller management, reviews, orders, SSLCommerz payments, downloads, dashboards, and AI-powered features.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Runtime | Node.js |
| Framework | Express.js |
| Language | TypeScript |
| Database | MongoDB + Mongoose |
| Authentication | Better Auth + MongoDB Adapter, `jose` JWKS JWT verification |
| Authorization | JWT / Session verification + RBAC |
| Payment | SSLCommerz Direct REST API |
| AI | AI API through Express backend |
| Validation | Zod |
| Error Handling | Centralized error handler |
| Architecture | Modular Pattern (Feature-based) |

---

## Architecture

Each feature lives in `src/modules/<feature>/` with its own model, interface, validation, controller, service, and route. Shared code is kept in `config/`, `middlewares/`, `services/`, `utils/`, `constants/`, and `types/`.

```text
src/
├── app.ts                      # Express app setup
├── server.ts                   # Server bootstrap & DB connection
├── config/
│   ├── env.config.ts           # Environment variable loading/validation
│   ├── db.config.ts            # MongoDB connection
│   ├── betterAuth.config.ts    # Better Auth + MongoDB adapter setup
│   └── cors.config.ts          # CORS options
├── modules/
│   ├── user/                   # user.model, .interface, .validation, .controller, .service, .route
│   ├── category/
│   ├── seller/                 # includes sellerApplication.model.ts
│   ├── product/
│   ├── review/
│   ├── cart/
│   ├── order/
│   ├── payment/
│   ├── download/
│   ├── dashboard/
│   ├── ai/
│   └── admin/
├── middlewares/
│   ├── auth.middleware.ts            # JWT / session verification
│   ├── role.middleware.ts            # RBAC guard
│   ├── ownership.middleware.ts       # Resource ownership check
│   ├── validateRequest.middleware.ts # Zod schema validation
│   ├── rateLimit.middleware.ts
│   └── globalErrorHandler.middleware.ts
├── routes/
│   └── index.ts                # Central route registry
├── services/
│   ├── email.service.ts
│   ├── fileStorage.service.ts
│   ├── sslcommerz.service.ts   # SSLCommerz Direct REST API integration
│   └── ai.service.ts           # AI API calls via backend
├── utils/
│   ├── ApiError.ts
│   ├── ApiResponse.ts
│   ├── catchAsync.ts
│   ├── jwt.ts
│   └── generateTransactionId.ts
├── constants/
│   ├── roles.ts
│   ├── status.ts
│   └── payment.ts
└── types/
    ├── express.d.ts
    └── common.interface.ts
uploads/
```

### Request Flow

```text
Request → CORS / Rate Limit → Auth (JWT/Session) → RBAC → Ownership
        → Zod Validation → Controller → Service → Mongoose Model / External API
        → ApiResponse  |  (on error) → globalErrorHandler → ApiError
```

---

## Getting Started

### Prerequisites

- Node.js (v20+)
- MongoDB (local instance or MongoDB Atlas)
- npm

### Installation

```bash
npm install
```

Install the core runtime dependencies for the assignment stack:

```bash
npm install mongoose better-auth zod
```

### Environment Variables

Copy `.env.example` to `.env` and fill in the values:

```bash
cp .env.example .env
```

| Variable | Description |
| --- | --- |
| `NODE_ENV` | `development` / `production` |
| `PORT` | Server port (default `5000`) |
| `MONGODB_URI` | MongoDB connection string |
| `BETTER_AUTH_SECRET` | Secret used by Better Auth |
| `BETTER_AUTH_URL` | Base URL of the backend (e.g. `http://localhost:5000`) |
| `CLIENT_URL` | Frontend origin; used to fetch `${CLIENT_URL}/api/auth/jwks` for JWT verification |
| `JWT_SECRET` | Shared secret for HS256 token signing/verification (fallback for `/api/backend-token`) |
| `SSLCOMMERZ_STORE_ID` | SSLCommerz store ID |
| `SSLCOMMERZ_STORE_PASSWORD` | SSLCommerz store password |
| `SSLCOMMERZ_API_URL` | SSLCommerz sandbox/live API base URL |
| `AI_API_KEY` | API key for the AI provider |
| `AI_API_URL` | AI provider endpoint |

### Run

```bash
npm run dev         # Start dev server with nodemon + tsx
npm run build       # Compile TypeScript to dist/
npm start           # Run compiled build
npm run type-check  # TypeScript check without emitting files
npm run seed:categories  # Idempotently seed default marketplace categories
```

---

## API Endpoints

All routes are registered in `src/routes/index.ts` and mounted under `/api` in `src/app.ts`.

| Module | Method | Endpoint |
| --- | --- | --- |
| Auth | POST | `/api/auth/register` |
| Auth | POST | `/api/auth/login` |
| User | GET | `/api/users/me` |
| User | PATCH | `/api/users/me` (permitted profile fields only) |
| Category | GET | `/api/categories` |
| Category | POST | `/api/categories` (admin) |
| Product | GET | `/api/products` (approved for guests/buyers; own listings in all statuses for an authenticated seller via `?seller=<own id>`) |
| Product | GET | `/api/products/mine` (seller/admin: own products in all statuses, including pending) |
| Product | GET | `/api/products/:id` |
| Product | POST | `/api/products` (seller/admin) |
| Product | PATCH | `/api/products/:id` (owner/admin) |
| Product | DELETE | `/api/products/:id` (owner/admin) |
| Seller | POST | `/api/sellers/apply` |
| Seller | GET | `/api/sellers/application` |
| Cart | GET | `/api/cart` |
| Cart | POST | `/api/cart` (`action`: `add` / `update` / `remove`) |
| Order | POST | `/api/orders` |
| Order | GET | `/api/orders/my-orders` |
| Payment | POST | `/api/payments/initiate` |
| Payment | POST | `/api/payments/ipn` |
| Payment | GET | `/api/payments/validate/:tranId` |
| Review | POST | `/api/reviews` |
| Review | PATCH | `/api/reviews/:id` |
| Review | DELETE | `/api/reviews/:id` |

**Admin** (`/api/admin`, requires admin role):

- `GET /api/admin/users`, `PATCH /api/admin/users/:id/role`, `PATCH /api/admin/users/:id/block`, `PATCH /api/admin/users/:id/unblock`
- `GET /api/admin/sellers`, `PATCH /api/admin/sellers/:id/approve`, `PATCH /api/admin/sellers/:id/reject`
- `GET /api/admin/products`, `PATCH /api/admin/products/:id/approve`, `PATCH /api/admin/products/:id/reject`
- `GET /api/admin/orders`, `GET /api/admin/payments`, `GET /api/admin/reviews`, `GET /api/admin/dashboard`

---

## Key Design Decisions

- **Authentication:** Frontend Better Auth (MongoDB Adapter) owns registration, login, sessions and JWKS (`/api/auth/jwks`). The client sends its Better Auth JWT as `Authorization: Bearer <token>` to Express. `src/utils/jwt.ts` verifies it with `jose` using `createRemoteJWKSet(new URL(`${CLIENT_URL}/api/auth/jwks`))` and `jwtVerify()` (with HS256 `JWT_SECRET` fallback for `/api/backend-token` tokens). `authenticate` / `optionalAuthenticate` resolve the `sub` claim against the Better Auth `user` collection (mapped by `src/modules/user/user.model.ts`), reject blocked users (403), and attach `req.user = { userId, role, status, email, name }` from the database so client-supplied role/status claims are never trusted. `GET /api/users/me` returns the authenticated user; `PATCH /api/users/me` only updates `name`, `phone`, `bio`, `image`.
- **Authorization:** RBAC via `role.middleware.ts` using constants from `src/constants/roles.ts` (`buyer`, `seller`, `admin`), plus `ownership.middleware.ts` for resource-level checks.
- **Validation:** All incoming `body`, `query`, and `params` are validated with Zod schemas through `validateRequest.middleware.ts` before reaching controllers.
- **Error Handling:** Controllers use `catchAsync` and throw `ApiError`; `globalErrorHandler.middleware.ts` returns consistent JSON error responses.
- **Payments:** `sslcommerz.service.ts` communicates with the SSLCommerz Direct REST API (init, validate/verify, IPN handling) and generates transaction IDs via `generateTransactionId.ts`.
- **AI:** `ai.service.ts` proxies AI API requests through the Express backend so credentials stay server-side.
- **Responses:** `ApiResponse.ts` keeps success responses consistent (`statusCode`, `success`, `message`, `data`).

---

## License

ISC
