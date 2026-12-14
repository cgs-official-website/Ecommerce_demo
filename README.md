# E-Commerce — Golden Taupe Storefront + Admin

A complete frontend-only e-commerce demonstration: a customer storefront plus a
full administration dashboard, sharing one persisted data layer.

- React 19 · TypeScript · Vite · Tailwind CSS v4 · Zustand (persisted) · React Router
- Mulish (Fontsource, bundled locally) · Lineicons (local registry) · Golden Taupe palette
- Light / Dark / System themes
- Vitest + Testing Library · Playwright · ESLint · Storybook

> **This is a frontend demo.** All authentication, payments, orders and support
> tickets are simulated in the browser (localStorage / sessionStorage /
> in-memory). Client-side route guards are a UX convenience, **not** security —
> production systems must enforce auth, authorization, pricing, inventory and
> payments on a backend.

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173
```

Other commands:

```bash
npm run build      # typecheck + production build → dist/
npm run preview    # serve the production build
npm run typecheck  # tsc --noEmit
npm run lint       # eslint
npm test           # vitest unit tests
npm run test:e2e   # playwright (builds + previews automatically)
npm run storybook  # component workshop
```

To expose on your local network: `npm run dev -- --host`

## Demonstration accounts

Sign in at `/login` — the role is detected automatically; there are no role
pickers or separate admin login pages.

| Role     | Name               | Email                  | Password  |
| -------- | ------------------ | ---------------------- | --------- |
| ADMIN    | Store Administrator| `admin@ecommerce.demo` | `Admin123`|
| CUSTOMER | Demo Customer      | `user@ecommerce.demo`  | `User123` |
| CUSTOMER | Aarav Sharma       | `aarav@example.com`    | `User123` |

Any new registration always becomes a CUSTOMER. Registered-account passwords
live only in memory for the current browser session (see limitations).

Demo coupons: `WELCOME10` (10% off, max ₹500), `FREESHIP` (free delivery).
Demo orders `EC-SEED-001…008` and support tickets `TKT-DEMO-001…003` are seeded
and flagged as seed data in the admin UI.

## Customer routes

| Route                 | Purpose                                  |
| --------------------- | ---------------------------------------- |
| `/`                   | Homepage (hero, categories, rails, brands)|
| `/products`           | Full catalogue + filters/sort            |
| `/category/:slug`     | Category listing                         |
| `/search?q=`          | Search results                           |
| `/product/:slug`      | Product detail + reviews                 |
| `/cart` `/checkout`   | Cart, coupons, simulated checkout        |
| `/order/:id`          | Order confirmation & tracking            |
| `/wishlist`           | Wishlist                                 |
| `/account`            | Overview, orders, addresses, support, profile |
| `/support`            | Support centre + ticket form/history     |
| `/help` `/faq` `/contact` | Help content (demo)                  |
| `/login`              | Unified sign-in / register / reset       |
| `/design-system`      | Internal design-token preview            |

## Admin routes (`/admin/*`, ADMIN role required)

| Route                        | Module                              |
| ---------------------------- | ----------------------------------- |
| `/admin/dashboard`           | KPIs, trends, status donut, alerts  |
| `/admin/analytics`           | Range-filtered demo analytics       |
| `/admin/products` (+`/new`, `/:id/edit`) | Product CRUD, archive, duplicate |
| `/admin/categories` `/admin/brands` | Catalogue taxonomy management   |
| `/admin/inventory`           | Stock levels & adjustments          |
| `/admin/orders` (+`/:id`)    | Order list, fulfilment transitions  |
| `/admin/customers` (+`/:id`) | Customer directory, enable/disable  |
| `/admin/coupons`             | Coupon CRUD + validation rules      |
| `/admin/reviews`             | Review moderation                   |
| `/admin/support` (+`/:id`)   | Ticket inbox, replies, statuses     |
| `/admin/settings`            | Store name, announcement, fees, payments, thresholds |

## Shared state architecture

All modules read/write the same Zustand stores — admin changes appear on the
storefront immediately (same origin, same browser).

| Store (`src/stores/`)   | Persist key     | Contents                                             |
| ---------------------- | --------------- | ---------------------------------------------------- |
| `auth-store`           | `ecom.auth` (v2)| Account profiles + session (non-sensitive only)      |
| `catalog-store`        | `ecom.catalog`  | Products, categories, brands                         |
| `orders-store`         | `ecom.orders` (v2) | Orders, status history, payment status, stock hooks |
| `coupon-store`         | `ecom.coupons`  | Coupons + usage counts                               |
| `support-store`        | `ecom.support`  | Tickets + message threads                            |
| `review-store`         | `ecom.reviews`  | Reviews (pending/approved/hidden)                    |
| `settings-store`       | `ecom.settings` | Store name, announcement, delivery fees, payments, low-stock threshold |
| `cart-store`           | `ecom.cart`     | Cart items, coupon code                              |
| `wishlist-store`       | `ecom.wishlist` | Saved products                                       |
| `recent-store`         | `ecom.recent`   | Recently viewed products                             |
| `theme-store`          | `ecom.theme`    | Light/dark/system preference                         |

Orders keep immutable item snapshots, so catalogue edits never corrupt order
history. Placing an order decrements stock; cancelling before delivery
restocks once; delivered COD orders flip to paid (simulated).

## Simulated-auth limitations (read before "productionising")

- Passwords are checked against an **in-memory** registry — never persisted.
  Seeded demo accounts can always log in; accounts created via registration
  exist as profiles but must re-register after a full reload.
- `rememberMe` off stores the session in `sessionStorage` instead of
  `localStorage`.
- Route guards (`RequireAuth`, `AdminRoute`, `CustomerRoute`) only hide UI —
  they are not authorization.
- Guest checkout orders carry `customerId: 'guest'` and are reachable via the
  order-confirmation link; they are not listed under any account.
- No real payments, emails, SMS or backend sync — all data is per-browser.

## Project layout

```
src/
  components/   common UI, layout (header/footer/drawer), storefront, admin, auth guards
  pages/        customer pages + pages/admin/* (lazy-loaded admin bundle)
  stores/       zustand stores (see table above)
  types/        shared TypeScript types
  mocks/        seed product dataset (catalog/orders seed from it)
  routes/       router.tsx — storefront + guarded /admin tree
e2e/            playwright specs (smoke, design-system, admin workflows)
```
