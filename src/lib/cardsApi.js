import { getSupabase } from '../supabaseClient'

function getFunctionsBaseUrl() {
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
  if (!supabaseUrl) return ''
  return supabaseUrl.replace('.supabase.co', '.functions.supabase.co')
}

export async function getMyCard() {
  const supabase = await getSupabase()
  const { data, error } = await supabase
    .from('cards')
    .select('*')
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle()

  if (error) throw error
  return data
}

export async function getMyCardById(cardId) {
  const supabase = await getSupabase()
  const { data, error } = await supabase.from('cards').select('*').eq('id', cardId).maybeSingle()
  if (error) throw error
  return data
}

export async function upsertMyCard(payload) {
  const supabase = await getSupabase()
  const { data, error } = await supabase
    .from('cards')
    .upsert(payload, { onConflict: 'id' })
    .select('*')
    .single()

  if (error) throw error
  return data
}

export async function publicGetCardBySlug(slug) {
  const supabase = await getSupabase()
  const { data, error } = await supabase.rpc('public_get_card_by_slug', { p_slug: slug })
  if (error) throw error
  return data?.[0] ?? null
}

export async function logVisit(slug) {
  const supabase = await getSupabase()
  const userAgent = navigator.userAgent
  const { error } = await supabase.rpc('log_visit', { p_slug: slug, p_user_agent: userAgent })
  if (error) {
    // Non-blocking: do not crash public page if logging fails.
    return
  }
}

export async function uploadCardPhoto({ userId, cardId, file }) {
  const supabase = await getSupabase()
  const ext = file.name?.split('.').pop() || 'jpg'
  const safeExt = ext.toLowerCase().replace(/[^a-z0-9]+/g, '') || 'jpg'
  const fileName = `${Date.now()}-${Math.random().toString(16).slice(2)}.${safeExt}`
  const path = `${userId}/${cardId}/${fileName}`

  const { error: uploadError } = await supabase.storage.from('card-photos').upload(path, file, {
    upsert: true,
    cacheControl: '3600',
    contentType: file.type || undefined,
  })
  if (uploadError) throw uploadError

  const { data } = supabase.storage.from('card-photos').getPublicUrl(path)
  return data.publicUrl
}

export async function getVisitsSummary({ cardId }) {
  if (!cardId) return { count7d: 0, count30d: 0, recent: [] }

  const supabase = await getSupabase()

  const since7 = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
  const since30 = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()

  const [{ count: count7d, error: err7 }, { count: count30d, error: err30 }, { data: recent, error: errRecent }] =
    await Promise.all([
      supabase.from('visits').select('id', { count: 'exact', head: true }).eq('card_id', cardId).gte('visited_at', since7),
      supabase.from('visits').select('id', { count: 'exact', head: true }).eq('card_id', cardId).gte('visited_at', since30),
      supabase
        .from('visits')
        .select('visited_at, user_agent')
        .eq('card_id', cardId)
        .order('visited_at', { ascending: false })
        .limit(10),
    ])

  if (err7) throw err7
  if (err30) throw err30
  if (errRecent) throw errRecent

  return { count7d: count7d ?? 0, count30d: count30d ?? 0, recent: recent ?? [] }
}

async function callEdgeFunction(functionName, body) {
  const baseUrl = getFunctionsBaseUrl()
  if (!baseUrl) throw new Error('Missing VITE_SUPABASE_URL')

  const {
    data: { session },
  } = await (await getSupabase()).auth.getSession()

  const token = session?.access_token
  if (!token) throw new Error('No hay sesión activa')

  const res = await fetch(`${baseUrl}/${functionName}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body ?? {}),
  })

  const payload = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(payload?.error || 'No se pudo completar la operación')
  }
  return payload
}

export async function createProCheckoutSession() {
  const payload = await callEdgeFunction('create-checkout-session', {})
  return payload?.url
}

export async function createBillingPortalSession() {
  const payload = await callEdgeFunction('create-portal-session', {})
  return payload?.url
}
