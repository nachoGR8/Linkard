# Linkard (MVP)

Linkard es un frontend básico y responsive (mobile-first) para generar tarjetas de visita digitales.

Ahora incluye Auth + DB + Storage con Supabase.

## Requisitos

- Node.js 18+ (recomendado)

## Configurar Supabase

1) Crea un proyecto en Supabase.

2) En el SQL Editor ejecuta:

- [supabase/schema.sql](supabase/schema.sql)
- [supabase/storage.sql](supabase/storage.sql)

3) En Supabase Auth:

- Habilita Email/Password.
- (Opcional) Desactiva confirmación por email para pruebas rápidas.

4) Variables de entorno:

- Copia `.env.example` a `.env` y completa:
	- `VITE_SUPABASE_URL`
	- `VITE_SUPABASE_ANON_KEY`

## Suscripción Pro (€5/mes) con Stripe + Edge Functions

Linkard incluye scaffolding para Stripe usando Supabase Edge Functions:

- `supabase/functions/create-checkout-session` → crea sesión de Checkout
- `supabase/functions/create-portal-session` → abre Stripe Customer Portal
- `supabase/functions/stripe-webhook` → recibe webhooks y actualiza `profiles.plan`

Requiere (en Supabase → Edge Functions → Secrets):

- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `STRIPE_PRICE_PRO_MONTHLY` (Price ID del plan Pro €5/mes)
- `SITE_URL` (ej: `https://linkard-one.vercel.app` o `http://localhost:5173`)
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

### Dominio (SITE_URL)

`SITE_URL` es un **secret de Supabase** (Edge Functions → Secrets). Debe coincidir con el dominio desde el que usas la app para que los redirects de Stripe funcionen.

- Producción: `https://linkard-one.vercel.app`
- Local: `http://localhost:5173`

Checklist al cambiar de dominio:

- Supabase → Edge Functions → Secrets: actualizar `SITE_URL`.
- Supabase → Authentication → URL Configuration: actualizar **Site URL** y añadir el dominio a **Redirect URLs** (si usas links de auth).
- Stripe: confirmar que los redirects de Checkout/Portal vuelven al nuevo dominio (se construyen desde `SITE_URL`).

Notas:

- El Dashboard muestra analítica solo si `profiles.plan = 'pro'`.
- Para activar Pro automáticamente, configura el webhook de Stripe al endpoint de `stripe-webhook` y usa el secret de firma.

## Ejecutar en local

```bash
npm install
npm run dev
```

## Suscripción

- Free: 1 tarjeta.
- Pro: €5/mes (analítica + sin branding).

## Flujo

- Landing: CTA "Crear mi tarjeta gratis" → `/create`
- Login/Registro: `/auth`
- Formulario: guarda en Supabase (DB + Storage) → `/dashboard`
- Panel: muestra URL pública por `slug` + "Editar" → `/create?cardId=...`
- Vista pública: `/card/:slug` carga datos reales y registra visita.

## Datos

- `cards`: se guarda en PostgreSQL con RLS (solo propietario puede editar).
- Público por `slug`: lectura vía RPC `public_get_card_by_slug`.
- Fotos: bucket `card-photos` (lectura pública, escritura solo propietario).
- Visitas: tabla `visits` (solo insert; se registra al abrir `/card/:slug`).
