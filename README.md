# SNP SMS Dashboard

Password-protected internal dashboard for SNP Detailing's SMS reminder system. Reads from and writes to the same Supabase database used by the backend scripts in the `snpdatabase` repo.

## Features

- Shared-password login with persistent session cookie
- Overview stats (SMS volume, conversion rate, booking sources, new vs returning clients)
- SMS log browser with filters and pagination
- Manual maintenance reminder trigger (eligibility check + real Twilio sends)
- Reminder schedule settings (days per step + customizable SMS with variables)
- Bulk manual SMS to selected clients

## Prerequisites

- Node.js 18 or later
- Supabase project with `clients`, `details_completed`, `maintenance_enrollment`, `sms_log`, `booking_attempts`, and `reminder_schedule` tables
- Twilio account with a sending phone number

## Run locally

1. Install dependencies:

```bash
npm install
```

2. Copy the environment template and fill in your values:

```bash
cp .env.local.example .env.local
```

Required variables in `.env.local`:

| Variable | Purpose |
|----------|---------|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key (server-side only) |
| `DASHBOARD_PASSWORD` | Shared dashboard password |
| `TWILIO_ACCOUNT_SID` | Twilio account SID |
| `TWILIO_AUTH_TOKEN` | Twilio auth token |
| `TWILIO_PHONE_NUMBER` | Twilio sending number (E.164) |

Optional:

| Variable | Purpose |
|----------|---------|
| `BOOKING_WEBSITE_DOMAIN` | Domain used in maintenance reminder booking links (default: `www.snpdetailing.ca`) |

3. Start the dev server:

```bash
npm run dev
```

4. Open [http://localhost:3000](http://localhost:3000) and sign in with `DASHBOARD_PASSWORD`.

### Reminder schedule settings

Under **Settings → Reminder Schedule**, edit each step's timing and **fully customize the SMS text** using `{variables}`:

| Variable | Replaced with |
|----------|----------------|
| `{name}` | Client name |
| `{first_name}` | First word of name |
| `{service}` | Last completed service type |
| `{last_detail_date}` | Last detail date (YYYY-MM-DD) |
| `{days_since}` | Days since last detail |
| `{step}` | Schedule step number |
| `{booking_url}` | Tracked booking link |

Messages are stored in Supabase (`reminder_schedule.message_body`) and used by both the dashboard manual trigger and nightly `send_reminders.js`.

Run `schema_reminder_schedule_message_body.sql` in Supabase once before using message customization.

**Important:** Set `DASHBOARD_PASSWORD` to a long, random value before deploying. Do not use the placeholder from `.env.local.example`.

## Deploy to Netlify

This dashboard is meant to be deployed as its own Netlify site, separate from your backend scripts repo.

1. Push this repo to GitHub (if you have not already).
2. In the [Netlify dashboard](https://app.netlify.com/), click **Add new site → Import an existing project**.
3. Connect the GitHub repo for this project (`snpdash`).
4. Netlify should detect Next.js automatically. The repo includes `netlify.toml` with the Next.js plugin.
5. Before deploying, add these environment variables under **Site configuration → Environment variables** (same names and values as `.env.local`):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `DASHBOARD_PASSWORD`
   - `TWILIO_ACCOUNT_SID`
   - `TWILIO_AUTH_TOKEN`
   - `TWILIO_PHONE_NUMBER`
   - `BOOKING_WEBSITE_DOMAIN` (optional)
6. Deploy the site.

The `@netlify/plugin-nextjs` package is listed as a dev dependency and is installed during the Netlify build.

## Security notes

- The service role key and Twilio credentials are used only in Next.js API routes (server-side). They are never exposed to the browser.
- All routes except `/login` and `/api/auth/login` require a valid session cookie set by middleware.
- Manual trigger sends **real SMS** to client phone numbers (no test mode). Bulk send behaves the same way.

## Data logic notes

- **Eligibility** matches the logic in `snpdatabase/eligibility.js`: active maintenance enrollment, not opted out, due for the next reminder schedule step, and no duplicate step in the current detail cycle.
- **Conversion rate** on the overview page is `converted / sent` for `sms_log` rows with `trigger_type = maintenance_reminder` and `status = sent`.
- **New vs returning clients** (month selector on overview): a client is **new** if their earliest `details_completed.completed_at` falls in the selected month; otherwise **returning** among clients with at least one detail in that month.
- **Booking source chart** counts all rows in `booking_attempts` by `source`.

## UI

The dashboard uses a charcoal-and-gold internal ops theme: warm off-white background (`#f5f4f1`), white elevated cards, charcoal primary actions, and a refined gold accent for highlights and charts. Shared primitives live in `src/components/ui/` (`PageHeader`, `Card`, `Button`, `Badge`, `DataTable`, etc.). To swap brand colors later, edit the CSS variables in `src/app/globals.css` (`--brand`, `--accent`).

## Scripts

```bash
npm run dev      # local development
npm run build    # production build
npm run start    # run production build locally
npm run lint     # ESLint
```
