# TopupStore

Next.js 16, React 19, TypeScript, Prisma 7 and PostgreSQL. Customers select a game, validate player fields, create an order, pay using Midtrans Snap (when configured), and track the order. Admins manage the catalog, orders, payments, users, and audit logs. Supplier delivery is manual until a provider is selected and tested.

## Local setup

1. Install Node.js 24 and PostgreSQL, create an empty database (for example `topupstore_db`).
2. Copy `.env.example` to `.env`. Configure `DATABASE_URL` and a random secret of at least 32 characters for `AUTH_SECRET` and `MAINTENANCE_SECRET`. Generate secrets with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
3. Run:

   ```sh
   npm ci
   npx prisma migrate deploy
   npx prisma generate
   npm run dev
   ```

4. Open http://localhost:3000. Register through /register, then promote your own account with `npm run admin:promote -- admin@example.com`. The script only updates an existing user's role.

For existing installations, back up the database, then run the migrations before restarting the application. The new additive migration introduces a request fingerprint and shared rate-limit table. Existing legacy idempotency keys lacking fingerprints are rejected on replay instead of silently accepting another request.

## Midtrans sandbox

- Set `APP_URL` to the HTTPS test deployment URL, `MIDTRANS_ENV=sandbox`, `MIDTRANS_ENABLED=true`, and your sandbox `MIDTRANS_SERVER_KEY` and `MIDTRANS_SIGNATURE_SECRET`. The signature secret is separate from the API server key (new Midtrans accounts); never prefix either with NEXT_PUBLIC.
- Configure Payment Notification URL in the sandbox dashboard as `https://<your-domain>/api/payments/midtrans/webhook`; configure finish/unfinish/error redirects to the storefront as appropriate. No credentials are exposed to the browser.
- Create a test order, open detail, click Bayar melalui Midtrans, pay using sandbox test instruments, and verify the webhook or use Perbarui status pembayaran.
- Verify that unpaid, mismatched amount, wrong signature, refund/chargeback, and duplicate webhooks cannot trigger delivery. Verify concurrent create requests use one merchant order number.
- The provider's GET Status response, not the browser callback, determines payment success. Refund, chargeback, or conflicting terminal status require manual review; automated refunds and net revenue accounting are not implemented.
- Admins must only record fulfillment after verifying that a top-up was actually delivered. The manual fulfillment action requires a paid order and an external delivery reference. It does not send game credits itself.
- Do not switch `MIDTRANS_ENV` to production or accept real money until sandbox, concurrency, recovery, reconciliation, and fulfillment have all passed end-to-end tests. Check official docs: https://docs.midtrans.com/docs/snap-snap-integration-guide and https://docs.midtrans.com/docs/https-notification-webhooks.

## Maintenance

The protected `POST /api/internal/maintenance` expires up to 100 unpaid orders per call that have no payment reservation and removes expired rate-limit buckets. Configure your own scheduler to call it periodically with `Authorization: Bearer <MAINTENANCE_SECRET>`. It does not automatically expire existing provider payment attempts (to prevent losing track of late payments); reconcile these via admin and Midtrans. Legacy orders without expiry require review.

Deploy behind a trusted proxy that overwrites `x-real-ip` / `x-forwarded-for` with authenticated client IP information and prevents direct origin access. Rate-limit buckets are shared in PostgreSQL, with an additional local lookup failure limiter. Ensure HTTPS and keep secrets out of logs.

## Supplier foundation

The existing Supplier, SupplierProduct and SupplierTransaction tables hold provider identities, SKU mappings and delivery records. `src/lib/suppliers/adapter.ts` defines the interface for future provider submission & lookup with stable idempotency and cost controls. Read-only supplier list and manual fulfillment are available to administrators; automatic supplier calls, SKU mapping CRUD, and supplier reconciliation are not implemented.

## Quality checks

```sh
npx prisma validate
npm test
npm run typecheck
npm run lint
npm run build
```

The unit tests cover request fingerprint, required player fields, payment-status classification, signature verification, redirect origin, and order transitions. CI runs static checks and unit tests. A live PostgreSQL integration and Midtrans sandbox end-to-end verification are required prior to production.

Not yet implemented: password reset/email verification, automated supplier fulfillment, automated refund/chargeback processing, promo & wallet flows, net financial reporting, and end-to-end monitoring.
