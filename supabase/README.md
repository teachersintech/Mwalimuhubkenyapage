# Mwalimu Hub Kenya — Supabase Backend & Database Architecture

This directory contains the complete PostgreSQL relational schema, Row Level Security (RLS) policies, Storage bucket rules, server-side RPCs, Edge Functions, and automated PostgreSQL role-access verification suite for Mwalimu Hub Kenya.

## 1. Environment & Production Provider Credentials

Do **not** commit live keys or invent placeholder credentials. Configure secrets exclusively via your hosting environment and Supabase Edge Function Secrets:

### Public Client Variables (`VITE_*`)
- `VITE_SUPABASE_URL` — Public HTTPS project URL from Supabase Settings → API.
- `VITE_SUPABASE_ANON_KEY` (or `VITE_SUPABASE_PUBLISHABLE_KEY`) — Public `anon` / publishable key (safe in browser; strictly bounded by RLS).

### Server-Side & Supabase Edge Function Secrets Only (Never expose to client bundle)
Set all secrets via `supabase secrets set KEY=VALUE`:
- `SUPABASE_SERVICE_ROLE_KEY` — Used exclusively inside Edge Functions (`supabase/functions/*`) to settle verified webhooks, run reconciliations, and execute administrative refunds.
- `APP_URL` — Public HTTPS origin of the Mwalimu Hub Kenya web app (used as base for card checkout success/cancel redirects).
- `ALLOWED_ORIGINS` — Comma-separated allowed web origins for authenticated Edge Functions.
- `PAYMENT_WEBHOOK_SECRET` — Cryptographic HMAC-SHA256 secret signing Daraja callback URLs (`?provider=mpesa&ref=...&token=...`) and internal settlement webhooks (`x-webhook-signature`).

#### M-Pesa Daraja (Safaricom Official API) Configuration
1. Register a Daraja application on the Safaricom Developer Portal and obtain your **Consumer Key** and **Consumer Secret**.
2. Provision your **PayBill / BuyGoods Shortcode** and **Lipa na M-Pesa Online Passkey** for **Sandbox** or **Production**.
3. Set the following Edge Function Secrets:
   - `MPESA_ENV` — `sandbox` (testing) or `production` (live Safaricom `api.safaricom.co.ke`)
   - `MPESA_CONSUMER_KEY` — Daraja App Consumer Key
   - `MPESA_CONSUMER_SECRET` — Daraja App Consumer Secret
   - `MPESA_PASSKEY` — Lipa na M-Pesa Online Passkey
   - `MPESA_SHORTCODE` — Safaricom PayBill or Till Business Shortcode
   - `MPESA_TRANSACTION_TYPE` — `CustomerPayBillOnline` (PayBill) or `CustomerBuyGoodsOnline` (Till)
   - `MPESA_CALLBACK_URL` — Optional override; defaults to `https://<project-ref>.supabase.co/functions/v1/payment-webhook`. Notice `payment-webhook` has `verify_jwt = false` in `supabase/config.toml` and verifies the per-transaction HMAC `?token=` bound to `PAYMENT_WEBHOOK_SECRET` plus `CheckoutRequestID` database matching.

#### Card Payment Provider (Stripe Official API) Configuration
1. Create a Stripe account supporting **KES** settlement and generate your API keys.
2. Configure a Stripe Webhook Endpoint pointing to:
   `https://<project-ref>.supabase.co/functions/v1/payment-webhook`
   subscribed to:
   - `checkout.session.completed`
   - `checkout.session.async_payment_succeeded`
   - `checkout.session.expired`
   - `checkout.session.async_payment_failed`
   - `payment_intent.payment_failed`
   - `charge.refunded`
3. Set the following Edge Function Secrets:
   - `CARD_PAYMENT_SECRET_KEY` — Stripe Secret Key (`sk_test_...` or `sk_live_...`)
   - `CARD_WEBHOOK_SECRET` — Stripe Webhook Signing Secret (`whsec_...`)

#### Transactional & Campaign Email Delivery (Bilingual EN / SW)
- `EMAIL_SERVICE_API_KEY`, `EMAIL_FROM_ADDRESS`, `EMAIL_PROVIDER_URL` — Transactional and campaign mail provider credentials (e.g., Resend `https://api.resend.com/emails`). Email sends are never marked delivered unless the provider returns HTTP 2xx.
- `EMAIL_UNSUBSCRIBE_SECRET` — HMAC-SHA256 signing secret for one-click newsletter and event-update unsubscribe links (`/en/unsubscribe?token=...`).
- Bilingual Supabase Auth HTML templates for **Account Verification** and **Password Recovery** are ready in `supabase/templates/` for Supabase Auth Email Template configuration.

## 2. Database Inspection Before Migration (Non-Destructive)

Always audit an existing database before applying schema changes:

```bash
psql "$DATABASE_URL" -f supabase/scripts/inspect_database.sql
```

This checks existing tables, RLS flags, foreign key constraints, indexes, policies, functions, and storage buckets without modifying data.

## 3. Database Migrations (`supabase/migrations/`)

1. **`001_initial_schema.sql`** — Creates all 22 core relational tables with primary keys, foreign key constraints, bilingual `*_en` / `*_sw` fields, publication status checks, and RLS enabled on every table:
   - Identity & Governance: `profiles`, `user_roles`, `site_settings`, `activity_logs`
   - Public CMS & Institutional: `pages`, `team_members`, `programmes`, `partners`, `articles`, `opportunities`, `resources`, `testimonials`, `media`
   - Events, Ticketing & Payments: `events`, `ticket_types`, `registrations`, `payments`, `tickets`, `check_ins`
   - Communications: `contact_messages`, `newsletter_subscribers`, `newsletter_campaigns`
2. **`002_schema_refinements_and_indexes.sql`** — Additive-only (`ADD COLUMN IF NOT EXISTS`) column refinements, automatic `updated_at` triggers across all mutable tables, and search/filter indexes.
3. **`003_auth_roles_and_rls.sql`** — Auth user-provisioning trigger (`handle_new_user` forcing default `member` role regardless of client metadata), `SECURITY DEFINER` role helpers (`has_role`, `is_admin`, `is_editorial_staff`, `is_event_operator`), role escalation protection trigger (`guard_user_role_mutation`), and least-privilege RLS policies across all 22 tables.
4. **`004_storage_buckets_and_policies.sql`** — Separates public assets (`public-media`, public read, staff write) from restricted storage (`private-documents` and `private-tickets` scoped to owner UID folder or authorised staff).
5. **`005_ticketing_and_payment_functions.sql`** — Atomic `SECURITY DEFINER` RPCs for registration, payment settlement, and check-in.
6. **`006_cms_admin_bootstrap_and_schedules.sql`** — Scheduled publishing, Mission/Vision settings, `bootstrap_initial_owner_admin()`, and `record_cms_activity()`.
7. **`007_member_phone_on_signup.sql`** — Captures telephone numbers on signup and synchronises member newsletter opt-ins.
8. **`008_phase6_ticketing_hardening.sql`** — Enforces duplicate registration guards, group min/max ticket quantities, SHA-256 QR token verification, and capacity-releasing cancellations.
9. **`009_phase7_payments_reconciliation_and_checkin.sql`** — Extends `payments` with `gateway_checkout_id`, `merchant_request_id`, `mpesa_receipt_number`, `payer_phone`, `failure_reason`, `refund_*`, and `reconciled_*` tracking; adds `record_payment_failure`, `record_payment_refund` (releasing capacity & cancelling tickets atomically), `get_event_attendance_stats`, `list_event_checkins`, and cross-event mismatch protection in `verify_and_checkin_ticket`.
10. **`010_phase8_communications_and_campaigns.sql`** — Adds contact triage notes & timestamps, newsletter consent metadata & delivery tracking, campaign segmentation & provider send counts, registration/payment email confirmation timestamps, and `apply_verified_newsletter_unsubscribe()` RPC.

## 4. Edge Functions (`supabase/functions/`)

- `create-registration` (`verify_jwt = true`) — Authenticates the member JWT, creates an atomic registration via `create_event_registration`, and dispatches registration confirmation email best-effort when configured.
- `initiate-payment` (`verify_jwt = true`) — Verifies registration ownership and server-calculated KES amount, then initiates Safaricom Daraja STK Push (`mpesa`) or Stripe Checkout Session (`card`). Returns HTTP `503` (`gatewayConfigured: false`) if provider secrets are absent—never simulates successful payments.
- `payment-webhook` (`verify_jwt = false`, cryptographically signed) — Verifies Stripe `Stripe-Signature` (`v1=` HMAC-SHA256 + timestamp window), M-Pesa Daraja callback HMAC `?token=`, or `x-webhook-signature`; enforces duplicate callback idempotency; settles payments; and dispatches payment receipt + digital ticket emails when configured.
- `reconcile-payment` (`verify_jwt = true`) — Allows owning members or `admin`/`organiser` staff to query live M-Pesa Daraja STK Query or Stripe Session retrieval and reconcile status on the backend.
- `process-refund` (`verify_jwt = true`, `admin` only) — Executes Stripe API refunds for card transactions (when configured) and invokes `record_payment_refund` atomically.
- `verify-checkin` (`verify_jwt = true`) — Authenticates `organiser`/`admin` staff and validates `MHK1|code|token` QR payloads or ticket codes atomically.
- `deliver-ticket-email` (`verify_jwt = true`) — Dispatches bilingual e-ticket confirmation emails when `EMAIL_SERVICE_API_KEY` is configured.
- `newsletter-subscribe` (`verify_jwt = false`) — Validates explicit consent & email, upserts subscriber records, creates a signed unsubscribe URL, and dispatches bilingual newsletter confirmation email when configured.
- `newsletter-unsubscribe` (`verify_jwt = false`) — Verifies HMAC-SHA256 unsubscribe tokens and marks subscriber + linked member profile preferences as unsubscribed.
- `send-newsletter-campaign` (`verify_jwt = true`, `admin` only) — Sends bilingual newsletter campaigns to consented active subscribers and updates campaign delivery counts only when confirmed by the email provider.
- `send-event-update` (`verify_jwt = true`, `admin`/`organiser`) — Sends bilingual event update emails with unsubscribe and privacy links to confirmed event registrants.

Deploy all database migrations and Edge Functions after linking your project:

```bash
supabase link --project-ref <YOUR_PROJECT_REF>
supabase db push
supabase functions deploy create-registration initiate-payment payment-webhook reconcile-payment process-refund verify-checkin deliver-ticket-email newsletter-subscribe newsletter-unsubscribe send-newsletter-campaign send-event-update
```

## 5. Automated PostgreSQL, Ticketing, Payments & Communications Verification Suites

```bash
npm run test:supabase-rls
npx tsx supabase/tests/auth_helpers_test.ts
npx tsx supabase/tests/phase6_ticketing_test.ts
npx tsx supabase/tests/phase7_payments_checkin_test.ts
npx tsx supabase/tests/phase8_communications_test.ts
```
