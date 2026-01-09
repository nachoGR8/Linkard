import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import Button from '../components/Button'
import CardPreview from '../components/CardPreview'
import { useAuth } from '../auth/AuthProvider'
import { createBillingPortalSession, createProCheckoutSession, getMyCard, getVisitsSummary } from '../lib/cardsApi'

const CARD_CACHE_KEY = 'linkard_cache_card_v1'
const VISITS_CACHE_KEY = 'linkard_cache_visits_v1'
const CACHE_TTL_MS = 3 * 60 * 1000

function safeParseJson(value, fallback) {
  try {
    return JSON.parse(value)
  } catch {
    return fallback
  }
}

function readCache(key) {
  const raw = localStorage.getItem(key)
  const parsed = safeParseJson(raw, null)
  if (!parsed || typeof parsed !== 'object') return null
  if (!parsed.at || Date.now() - parsed.at > CACHE_TTL_MS) return null
  return parsed.value ?? null
}

function writeCache(key, value) {
  localStorage.setItem(key, JSON.stringify({ at: Date.now(), value }))
}

export default function DashboardPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [card, setCard] = useState(null)
  const [copied, setCopied] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const { signOut, profile, profileLoading, refreshProfile } = useAuth()

  const [hydratedFromCache, setHydratedFromCache] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  const [visitsLoading, setVisitsLoading] = useState(false)
  const [visitsError, setVisitsError] = useState('')
  const [visits, setVisits] = useState({ count7d: 0, count30d: 0, recent: [] })

  const [billingMessage, setBillingMessage] = useState('')

  const justSaved = searchParams.get('saved') === '1'
  const upgraded = searchParams.get('upgraded') === '1'
  const canceled = searchParams.get('canceled') === '1'

  useEffect(() => {
    // Instant dashboard: hydrate from cache if recent.
    const cachedCard = readCache(CARD_CACHE_KEY)
    if (cachedCard?.id) {
      setCard(cachedCard)
      setLoading(false)
      setHydratedFromCache(true)
    }

    const cachedVisits = readCache(VISITS_CACHE_KEY)
    if (cachedVisits && typeof cachedVisits === 'object') {
      setVisits(cachedVisits)
    }
  }, [])

  useEffect(() => {
    let alive = true

    async function syncAfterBilling() {
      if (upgraded) {
        setBillingMessage('Procesando tu suscripción…')
        try {
          await refreshProfile()
          if (!alive) return
          setBillingMessage('Pro activado. ¡Gracias!')
        } catch {
          if (!alive) return
          setBillingMessage('Estamos procesando tu suscripción. Refresca en unos segundos.')
        }
        return
      }

      if (canceled) {
        setBillingMessage('No se completó el pago.')
      }
    }

    syncAfterBilling()
    return () => {
      alive = false
    }
  }, [upgraded, canceled])

  useEffect(() => {
    let isMounted = true
    async function load() {
      if (!hydratedFromCache) {
        setLoading(true)
      } else {
        setRefreshing(true)
      }
      setError('')
      try {
        const mine = await getMyCard()
        if (!isMounted) return
        setCard(mine)
        if (mine) writeCache(CARD_CACHE_KEY, mine)
      } catch (err) {
        if (!isMounted) return
        // If we already showed cached data, keep it and only surface the error subtly.
        if (!hydratedFromCache) {
          setError(err?.message || 'No se pudo cargar tu tarjeta')
          setCard(null)
        }
      } finally {
        if (isMounted) {
          setLoading(false)
          setRefreshing(false)
        }
      }
    }
    load()
    return () => {
      isMounted = false
    }
  }, [hydratedFromCache])

  const publicUrl = useMemo(() => {
    if (!card?.slug) return ''
    return `${window.location.origin}/card/${card.slug}`
  }, [card])

  const isPro = (profile?.plan || 'free') === 'pro'

  useEffect(() => {
    let isMounted = true

    async function loadVisits() {
      if (!card?.id) return
      if (!isPro) return
      setVisitsLoading(true)
      setVisitsError('')
      try {
        const summary = await getVisitsSummary({ cardId: card.id })
        if (!isMounted) return
        setVisits(summary)
        writeCache(VISITS_CACHE_KEY, summary)
      } catch (err) {
        if (!isMounted) return
        setVisitsError(err?.message || 'No se pudo cargar la analítica')
      } finally {
        if (isMounted) setVisitsLoading(false)
      }
    }

    loadVisits()
    return () => {
      isMounted = false
    }
  }, [card?.id, isPro])

  if (loading) {
    return <div className="text-sm text-slate-600">Cargando…</div>
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-xl font-semibold tracking-tight">Panel de usuario</h2>
        <p className="mt-2 text-sm text-slate-600">{error}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            variant="secondary"
            onClick={async () => {
              await signOut()
              navigate('/')
            }}
          >
            Cerrar sesión
          </Button>
          <Button as={Link} to="/create">
            Ir al formulario
          </Button>
        </div>
      </div>
    )
  }

  if (!card) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-xl font-semibold tracking-tight">Panel de usuario</h2>
        <p className="mt-2 text-sm text-slate-600">Aún no tienes una tarjeta guardada.</p>
        <div className="mt-4">
          <Button as={Link} to="/create">
            Crear mi tarjeta gratis
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <section>
        <h2 className="text-xl font-semibold tracking-tight">Panel de usuario</h2>
        <p className="mt-1 text-sm text-slate-600">Gestiona tu tarjeta y comparte tu URL pública.</p>

        {refreshing && !error ? <div className="mt-2 text-xs text-slate-500">Actualizando…</div> : null}

        {billingMessage ? (
          <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 text-sm shadow-sm">
            <div className="font-semibold text-slate-900">Suscripción</div>
            <div className="mt-1 text-slate-600">{billingMessage}</div>
          </div>
        ) : null}

        {justSaved ? (
          <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 text-sm shadow-sm transition-shadow duration-200 sm:hover:shadow-md">
            <div className="font-semibold text-slate-900">Tarjeta guardada</div>
            <div className="mt-1 text-slate-600">Tu enlace público ya está listo para compartir.</div>
          </div>
        ) : null}

        <div className="mt-4 space-y-3">
          {!profileLoading && !isPro ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow duration-200 sm:hover:shadow-md">
              <div className="text-sm font-semibold text-slate-900">Linkard Pro · €5/mes</div>
              <div className="mt-1 text-sm text-slate-600">Desbloquea analítica de visitas y quita el branding.</div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button
                  onClick={async () => {
                    const url = await createProCheckoutSession()
                    if (url) window.location.href = url
                  }}
                >
                  Mejorar a Pro
                </Button>
              </div>
              <div className="mt-2 text-xs text-slate-500">Pago seguro con Stripe. Cancela cuando quieras.</div>
            </div>
          ) : null}

          {isPro ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow duration-200 sm:hover:shadow-md">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-slate-900">Analítica</div>
                  <div className="mt-1 text-sm text-slate-600">Visitas registradas a tu enlace público.</div>
                </div>
                <Button
                  variant="secondary"
                  onClick={async () => {
                    const url = await createBillingPortalSession()
                    if (url) window.location.href = url
                  }}
                >
                  Gestionar
                </Button>
              </div>

              {visitsLoading ? <div className="mt-3 text-sm text-slate-600">Cargando analítica…</div> : null}
              {visitsError ? <div className="mt-3 text-sm text-slate-600">{visitsError}</div> : null}

              {!visitsLoading && !visitsError ? (
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl bg-slate-50 px-4 py-3">
                    <div className="text-xs text-slate-500">Últimos 7 días</div>
                    <div className="mt-1 text-xl font-semibold text-slate-900">{visits.count7d}</div>
                  </div>
                  <div className="rounded-xl bg-slate-50 px-4 py-3">
                    <div className="text-xs text-slate-500">Últimos 30 días</div>
                    <div className="mt-1 text-xl font-semibold text-slate-900">{visits.count30d}</div>
                  </div>
                </div>
              ) : null}

              {!visitsLoading && !visitsError ? (
                <div className="mt-4">
                  <div className="text-xs font-medium text-slate-600">Visitas recientes</div>
                  {visits.recent?.length ? (
                    <div className="mt-2 space-y-2">
                      {visits.recent.map((v, idx) => (
                        <div key={`${v.visited_at}-${idx}`} className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-3">
                          <div className="text-sm text-slate-900">
                            {new Date(v.visited_at).toLocaleString()}
                          </div>
                          <div className="max-w-[50%] truncate text-xs text-slate-500" title={v.user_agent || ''}>
                            {v.user_agent || '—'}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="mt-2 text-sm text-slate-600">Aún no hay visitas.</div>
                  )}
                </div>
              ) : null}
            </div>
          ) : null}

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow duration-200 sm:hover:shadow-md">
            <div className="text-sm font-medium text-slate-700">URL pública</div>
            <button
              type="button"
                className={`mt-2 w-full min-h-12 break-all rounded-xl px-4 py-3 text-left text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-200 ${
                  copied ? 'bg-slate-100' : 'bg-slate-50'
                }`}
              onClick={async () => {
                setCopied(false)
                if (!publicUrl) return
                try {
                  await navigator.clipboard.writeText(publicUrl)
                  setCopied(true)
                  setTimeout(() => setCopied(false), 1200)
                } catch {
                  window.prompt('Copia el enlace:', publicUrl)
                }
              }}
              title="Toca para copiar"
            >
              {publicUrl}
            </button>
              <div className="mt-1 text-xs text-slate-600">
                Toca para copiar la URL{copied ? ' · Copiado' : ''}.
              </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button as={Link} to={`/card/${card.slug}`} variant="secondary">
                Ver vista pública
              </Button>
              <Button as={Link} to={`/create?cardId=${card.id}`}>
                Editar tarjeta
              </Button>
            </div>
          </div>

          <div className="flex gap-2">
            <Button
              variant="secondary"
              className="w-full"
              onClick={async () => {
                await signOut()
                try {
                  localStorage.removeItem(CARD_CACHE_KEY)
                  localStorage.removeItem(VISITS_CACHE_KEY)
                } catch {
                  // ignore
                }
                navigate('/')
              }}
            >
              Cerrar sesión
            </Button>
          </div>
        </div>
      </section>

      <section>
        <div className="mb-3 text-sm font-medium text-slate-700">Vista previa de tu tarjeta</div>
        <CardPreview
          card={{
            name: card.full_name,
            title: card.job_title,
            company: card.company,
            phone: card.phone,
            email: card.email,
            photoDataUrl: card.photo_url,
            linkedin: card.linkedin,
            instagram: card.instagram,
            website: card.website,
          }}
        />
      </section>
    </div>
  )
}
