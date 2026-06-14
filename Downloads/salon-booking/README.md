# Studio Lumen — Salon Booking Website

Full-stack booking website: services, real-time availability, Stripe payments,
client login + booking history, and an admin dashboard. Built with **Next.js 14
(App Router)**, **Supabase** (database + auth), and **Stripe** (payments).

This is a complete, white-label-ready codebase — change the name, colors, and
services to resell to any salon, spa, or clinic.

---

## 1. Prerequisites

- Node.js 18+
- A free [Supabase](https://supabase.com) project
- A [Stripe](https://stripe.com) account (test mode is fine to start)

---

## 2. Set up Supabase

1. Create a new project at supabase.com.
2. Go to **SQL Editor** → paste the contents of `supabase/schema.sql` → Run.
   This creates all tables, security rules, and adds sample services/staff.
3. Go to **Project Settings → API** and copy:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` public key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key (keep secret!) → `SUPABASE_SERVICE_ROLE_KEY`

### Make yourself an admin
After signing up on the site once, go to Supabase → **Table Editor → profiles**,
find your row, and change `role` from `client` to `admin`. You can now access
`/admin`.

---

## 3. Set up Stripe

1. Get your test API keys from the [Stripe dashboard](https://dashboard.stripe.com/test/apikeys):
   - Secret key → `STRIPE_SECRET_KEY`
   - Publishable key → `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
2. For webhooks (marks bookings as paid after checkout):
   - Install the [Stripe CLI](https://stripe.com/docs/stripe-cli)
   - Run: `stripe listen --forward-to localhost:3000/api/webhook`
   - Copy the printed `whsec_...` value → `STRIPE_WEBHOOK_SECRET`
   - In production, create a webhook endpoint in the Stripe dashboard pointing
     to `https://yourdomain.com/api/webhook` for the `checkout.session.completed`
     event.

---

## 4. Local setup

```bash
cp .env.local.example .env.local
# fill in all values described above

npm install
npm run dev
```

Visit `http://localhost:3000`.

---

## 5. Customizing for a new client (reselling)

- **Branding**: edit `app/layout.tsx` (site name, nav) and `tailwind.config.js`
  (colors: `cream`, `ink`, `terracotta`, `sage`).
- **Services & staff**: edit directly in Supabase → Table Editor, or build out
  the admin UI further (`app/admin`) to manage them in-app.
- **Working hours**: edit the `staff_availability` table — one row per staff
  member per day of week with `start_time`/`end_time`.
- **Pricing/currency**: update `price` values in `services`, and the currency
  code (`inr`) in `app/api/checkout/route.ts`.

---

## 6. Deploying

1. Push this code to a GitHub repo.
2. Import the repo into [Vercel](https://vercel.com).
3. Add all environment variables from `.env.local` in the Vercel project settings.
4. Update `NEXT_PUBLIC_SITE_URL` to your production domain.
5. Add the production webhook URL in Stripe (`/api/webhook`) and update
   `STRIPE_WEBHOOK_SECRET` with the production signing secret.

---

## How booking works (architecture overview)

1. **Client picks** service, stylist, and date on `/book`.
2. The form calls `/api/bookings/slots`, which checks the stylist's weekly
   `staff_availability` minus any existing `bookings` for that day, and
   returns open 30-minute slots (`lib/availability.ts`).
3. On confirm, `/api/checkout` re-validates the slot is still free, creates a
   `pending` booking row, and starts a Stripe Checkout session.
4. After successful payment, Stripe calls `/api/webhook`, which marks the
   booking `confirmed` / `paid`.
5. Clients see their bookings on `/account`. Admins manage all bookings,
   mark them complete/cancelled, and see revenue on `/admin`.

## Notes / next steps you may want to add

- Email/SMS reminders (e.g. via Resend or Twilio, triggered from the webhook)
- Admin UI to add/edit services, staff, and availability (currently via Supabase table editor)
- Multi-location support (add a `location_id` to staff/bookings)
- Rescheduling/cancellation from the client account page
