/// <reference deno-types="https://deno.land/x/types/index.d.ts" />
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1'
import Stripe from 'https://esm.sh/stripe@14.21.0?target=deno'

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function getEnv(name: string): string {
  const value = Deno.env.get(name)
  if (!value) throw new Error(`Missing env var: ${name}`)
  return value
}

function toIsoFromUnixSeconds(sec: number | null | undefined): string | null {
  if (!sec) return null
  return new Date(sec * 1000).toISOString()
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

  try {
    const SUPABASE_URL = getEnv('SUPABASE_URL')
    const SUPABASE_SERVICE_ROLE_KEY = getEnv('SUPABASE_SERVICE_ROLE_KEY')
    const STRIPE_SECRET_KEY = getEnv('STRIPE_SECRET_KEY')
    const STRIPE_WEBHOOK_SECRET = getEnv('STRIPE_WEBHOOK_SECRET')

    const stripe = new Stripe(STRIPE_SECRET_KEY, { apiVersion: '2023-10-16' })

    const signature = req.headers.get('stripe-signature')
    if (!signature) return json({ error: 'Missing stripe-signature' }, 400)

    const body = await req.text()

    let event: Stripe.Event
    try {
      event = stripe.webhooks.constructEvent(body, signature, STRIPE_WEBHOOK_SECRET)
    } catch (err) {
      return json({ error: err instanceof Error ? err.message : 'Invalid signature' }, 400)
    }

    const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false },
    })

    // We primarily care about subscription lifecycle.
    if (event.type.startsWith('customer.subscription.')) {
      const sub = event.data.object as Stripe.Subscription
      const customerId = typeof sub.customer === 'string' ? sub.customer : sub.customer.id

      const status = sub.status
      const isPro = status === 'active' || status === 'trialing'

      const priceId =
        sub.items.data?.[0]?.price?.id && typeof sub.items.data[0].price.id === 'string'
          ? sub.items.data[0].price.id
          : null

      const update = {
        plan: isPro ? 'pro' : 'free',
        subscription_status: status,
        current_period_end: toIsoFromUnixSeconds(sub.current_period_end),
        stripe_customer_id: customerId,
        stripe_subscription_id: sub.id,
        stripe_price_id: priceId,
      }

      const { error } = await supabaseAdmin
        .from('profiles')
        .update(update)
        .eq('stripe_customer_id', customerId)

      if (error) throw error
    }

    // When checkout completes, we at least persist subscription/customer ids.
    if (event.type === 'checkout.session.completed') {
      const session = event.data.object as Stripe.Checkout.Session
      const customerId = typeof session.customer === 'string' ? session.customer : session.customer?.id
      const subscriptionId =
        typeof session.subscription === 'string' ? session.subscription : session.subscription?.id

      if (customerId && session.metadata?.supabase_user_id) {
        const update = {
          stripe_customer_id: customerId,
          stripe_subscription_id: subscriptionId ?? null,
        }

        const { error } = await supabaseAdmin
          .from('profiles')
          .update(update)
          .eq('id', session.metadata.supabase_user_id)

        if (error) throw error
      }
    }

    return json({ received: true })
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : 'Unknown error' }, 500)
  }
})
