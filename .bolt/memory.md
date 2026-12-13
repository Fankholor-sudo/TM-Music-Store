# Project memory

## Product intent & audience

- MusoHive is an e-commerce storefront (South Africa; .co.za domain) with a separate, private admin console at `/mh-console`.
- Storefront customers browse published products and place orders; admin users manage products, orders, and fulfilment.
- Fulfilment supports two South African flows: PAXI/PEP collection-point delivery (name, code, province, address) and door delivery (address, city, postal code, map coordinates link).
- Payments handled via Paystack (references shown on orders); order status and payment status are intentionally kept independent.

## Brand personality & voice

- MusoHive branding present on admin chrome; tone is practical and operational.
- Admin console is deliberately unbranded to the public: no public links, excluded via robots.txt, admin pages hidden from search engines.

## Visual design & UX direction

- Framework: Angular with Angular Material.
- Admin console uses a distinct dark sidebar layout, separate from the storefront, fully responsive for mobile.
- Admin UX patterns in place: dashboard stat cards + recent-orders table; searchable/paginated product list; product form with auto-generated slugs, price, category, availability, publish & featured toggles, image upload with preview, delete confirmation dialog; searchable/filterable order list; order detail with customer contact, payment info, items, and shipping details.
- Order status dropdown (Pending, Processing, Ready for collection, Shipped, Delivered, Cancelled, Refunded) with optional note; audit history shown as a simple styled list.
- Consistent loading, empty, and error states throughout; show/hide password toggle on login.
- Avoid Angular Material `MatTimelineModule` (not available in the installed version) — use styled lists for history/timeline data.

## Decisions, constraints & rationale

- Stack: Angular (lazy-loaded admin routes as separate chunks), Supabase (auth, DB, storage), Paystack.
- DB security model: public anon access is read-only on published products (`published` field on Product model); all product writes, order access, and status changes require admin. Admin role stored in protected user app metadata (`{"role": "admin"}`) that users cannot self-edit.
- `is_admin()` Postgres function uses invoker rights (reads only the caller's JWT) to avoid a Supabase security-advisor finding.
- Server-side sign-in function verifies credentials + admin role, and rate-limits failed logins (5 per 15 min per network) using a private login-attempts table.
- Audit trail table records every order status change (timestamp + which admin).
- Product images stored in a secure storage bucket.
- Env/generated values: build expects a generated env file; `.env` may be absent in sandbox — recreate with placeholders matching the generator script; real secret values live only in the deployed environment (never in memory or repo).
- Admin account creation is a manual Supabase dashboard step (add user + set app metadata role), not programmatic.
- Import path bugs in admin pages were fixed; expect care with relative imports there.

## Open questions & assumptions

- Sign-in flow not yet tested end-to-end — no admin account existed at build time; awaiting user to create one and report issues.
- Assumed Paystack payment status should never be modified by order status changes — confirm this is the desired coupling.
- Robots/robots.txt exclusion assumed sufficient for keeping `/mh-console` unindexed.