# Linkard — AI coding agent instructions

## Big picture
- SPA built with React + Vite + Tailwind. Routing is in `src/App.jsx` and is wrapped by `src/components/Layout.jsx`.
- Auth + user profile lives in `src/auth/AuthProvider.jsx` (Supabase session + `profiles.plan`), and gated routes use `src/components/RequireAuth.jsx`.
- All Supabase reads/writes go through `src/lib/cardsApi.js` (tables + RPC + Storage + Stripe Edge Functions).

## Core flows (what to preserve)
- Create/edit card: `src/pages/CreateCardPage.jsx` loads the user’s first card (or by `cardId`), `upsertMyCard(...)`, then (optionally) uploads an image and updates `photo_url`.
- Public card page: `src/pages/CardPublicPage.jsx` fetches via RPC `public_get_card_by_slug` and logs analytics via RPC `log_visit` (non-blocking).
- Dashboard: `src/pages/DashboardPage.jsx` shows public URL, and only loads analytics when `profiles.plan === 'pro'`.

## Supabase contracts (DB/RLS/RPC)
- Schema + RLS policies + RPCs are in `supabase/schema.sql`.
	- Public read is via RPC `public_get_card_by_slug(p_slug)` (not direct `cards` select for anon).
	- Visit logging is via RPC `log_visit(p_slug, p_user_agent)`; it hashes IP when available.
- Storage policies are in `supabase/storage.sql`.
	- Bucket: `card-photos` (public read). Upload path convention: `<user_id>/<card_id>/<filename>`.

## Stripe (optional Pro subscription)
- Frontend calls Edge Functions using a Bearer token in `src/lib/cardsApi.js`:
	- `create-checkout-session` and `create-portal-session` live under `supabase/functions/*`.
- The webhook `supabase/functions/stripe-webhook/index.ts` updates `profiles.plan` and subscription fields.
- IMPORTANT: redirects depend on the Supabase secret `SITE_URL` (see README). When domain changes, update that secret.

## Local dev
- Install: `npm install`
- Dev server: `npm run dev`
- Production build: `npm run build` (SPA rewrite for Vercel is configured in `vercel.json`).

## Code conventions in this repo
- Keep data access in `src/lib/cardsApi.js` and keep pages/components thin.
- For user-facing pages, errors are handled by catching thrown Supabase errors and rendering a simple message (see `CreateCardPage.jsx`, `DashboardPage.jsx`).
- UI primitives: prefer `src/components/Button.jsx`, `TextInput.jsx`, `FileInput.jsx`, `CardPreview.jsx` and Tailwind utility classes (mobile-first).

## Environment variables
- Vite expects: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (see `.env.example` and `src/supabaseClient.js`).
