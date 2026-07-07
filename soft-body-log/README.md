# Soft Body Log

A calm personal longitudinal health and symptom tracking MVP. This is not a medical app and does not provide diagnosis or medical advice.

## Run locally

```powershell
pnpm install
pnpm dev
```

Open `http://127.0.0.1:3000`.

## Environment

Copy `.env.example` to `.env.local`.

- `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` enable Postgres persistence.
- `OPENAI_API_KEY` enables AI weekly pattern reports.
- Without those keys, the UI still works locally with browser storage and rule-based report fallback.

## Database

Run `supabase/schema.sql` in Supabase SQL editor. The schema includes:

- `users`
- `daily_logs`
- `pain_events`
- `pain_locations`
- `pain_medication`
- `supplement_cycles`
- `supplement_items`
- `supplement_events`
- `ovarian_tracking`

All reports are observation-only and must not be treated as medical guidance.
