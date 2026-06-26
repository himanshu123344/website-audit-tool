# Website Audit Tool — Phase 1 + 2 MVP

Single-URL audit engine: checks performance, SEO, accessibility, and SSL using
**100% free APIs**. This is the foundation — bulk URL upload, report/proposal
generation, and email sending come in later phases.

## What's included in this scaffold

- Next.js 14 app (App Router)
- MongoDB connection + schema for storing audit results
- Audit engine (`lib/audit.js`):
  - Google PageSpeed Insights API (performance, SEO, accessibility, best practices)
  - Native Node TLS check for SSL validity + expiry
  - Cheerio-based crawler for missing meta tags, missing alt attributes, and a
    sample broken-link check
- Simple dark "diagnostic" UI to run a scan and see results + recent scan history

## Setup (step by step)

### 1. Install dependencies
```bash
npm install
```

### 2. Get a free MongoDB Atlas database
1. Sign up at https://www.mongodb.com/cloud/atlas/register (free forever tier, 512MB)
2. Create a free M0 cluster
3. Click "Connect" → "Drivers" → copy the connection string
4. Replace `<username>` and `<password>` with your database user credentials

### 3. Get a free Google PageSpeed Insights API key
1. Go to https://console.cloud.google.com/
2. Create a new project (or use an existing one)
3. Go to "APIs & Services" → "Library" → search "PageSpeed Insights API" → Enable
4. Go to "APIs & Services" → "Credentials" → "Create Credentials" → "API key"
5. Copy the key — free tier gives 25,000 requests/day, more than enough for testing

### 4. Create your local environment file
```bash
cp .env.example .env.local
```
Then open `.env.local` and paste in your MongoDB URI and PageSpeed API key.

### 5. Run the dev server
```bash
npm run dev
```
Open http://localhost:3000 — enter any URL (with https://) and click "Run audit".

## Testing checklist (do this before moving to Phase 3)

- [ ] Test a fast, well-built site (e.g. a modern SaaS homepage) — scores should be high
- [ ] Test a slow/heavy site — performance score should drop, issue should appear
- [ ] Test a site with an expired or self-signed SSL cert — SSL issue should flag
- [ ] Test an invalid URL like `abc123` — should show a clean error, not crash
- [ ] Test a WordPress site — check browser console / DB record for `wordpress: true`
- [ ] Refresh the page — confirm "Recent scans" history loads from MongoDB

## What's NOT in this scaffold yet (next phases)

| Phase | What it adds |
|---|---|
| 3 | PPT/PDF report generation from the issue JSON (pptxgenjs is already in package.json) |
| 4 | Proposal text generation (template-based, no paid AI needed) |
| 5 | Bulk CSV upload (1000 URLs) + background queue processing |
| 6 | Batch email sending via Gmail SMTP (Nodemailer), rate-limited to avoid spam flags |

Build and test each phase on top of this one — don't skip ahead, since bulk
processing (Phase 5) depends on the single-URL audit logic here working reliably first.

## Notes

- The broken-link checker only samples the first 15 links per page to keep scans
  fast — this matters a lot once you get to bulk processing 1000 URLs.
- SSL check uses Node's built-in `tls` module instead of the SSL Labs API, because
  SSL Labs scans can take 1–2 minutes per site (too slow for bulk use). If you want
  a deeper SSL grade later, SSL Labs API can be swapped in for single-site deep scans.
- Everything here runs on free tiers. No credit card, no paid API calls.
