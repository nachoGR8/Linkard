import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Button from '../components/Button'
import SocialLinks from '../components/SocialLinks'
import { phoneToWhatsApp, normalizeUrl } from '../lib/links'
import { downloadVCard } from '../lib/vcard'
import { logVisit, publicGetCardBySlug } from '../lib/cardsApi'

function BigAction({ href, label }) {
  if (!href) return null
  return (
    <Button as="a" href={href} className="w-full">
      {label}
    </Button>
  )
}

export default function CardPublicPage() {
  const { slug } = useParams()
  const [card, setCard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [shareStatus, setShareStatus] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true
    async function load() {
      setLoading(true)
      setError('')
      try {
        const data = slug ? await publicGetCardBySlug(slug) : null
        if (!isMounted) return
        setCard(data)
        if (slug) logVisit(slug).catch(() => {})
      } catch (err) {
        if (!isMounted) return
        setError(err?.message || 'No se pudo cargar la tarjeta')
        setCard(null)
      } finally {
        if (isMounted) setLoading(false)
      }
    }
    load()
    return () => {
      isMounted = false
    }
  }, [slug])

  const whatsappUrl = useMemo(() => phoneToWhatsApp(card?.phone), [card?.phone])
  const websiteUrl = useMemo(() => normalizeUrl(card?.website), [card?.website])

  if (loading) {
    return <div className="text-sm text-slate-600">Cargando…</div>
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-xl font-semibold tracking-tight">No se pudo cargar</h2>
        <p className="mt-2 text-sm text-slate-600">{error}</p>
        <div className="mt-4">
          <Button as={Link} to="/">
            Volver a la landing
          </Button>
        </div>
      </div>
    )
  }

  if (!card) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-xl font-semibold tracking-tight">Tarjeta no encontrada</h2>
        <p className="mt-2 text-sm text-slate-600">No hay datos guardados para este enlace.</p>
        <div className="mt-4">
          <Button as={Link} to="/">
            Volver a la landing
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-md">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow duration-200 sm:hover:shadow-md">
        <div className="flex flex-col items-center text-center">
          <div className="mb-4 h-1 w-12 rounded-full bg-indigo-600" />
          {card.photo_url ? (
            <img
              src={card.photo_url}
              alt={card.full_name ? `Foto de ${card.full_name}` : 'Foto'}
              className="h-20 w-20 rounded-3xl object-cover"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-slate-900 text-lg font-semibold text-white">
              {(card.full_name?.trim()?.[0] || 'T').toUpperCase()}
            </div>
          )}

          <h1 className="mt-4 text-2xl font-semibold tracking-tight">{card.full_name?.trim() || 'Nombre'}</h1>
          <p className="mt-1 text-sm text-slate-600">
            {(card.job_title?.trim() || 'Cargo') + (card.company?.trim() ? ` · ${card.company.trim()}` : '')}
          </p>

          {websiteUrl ? (
            <a
              className="mt-2 text-sm text-slate-900 underline focus:outline-none focus:ring-2 focus:ring-indigo-200 rounded"
              href={websiteUrl}
              target="_blank"
              rel="noreferrer"
            >
              {websiteUrl.replace(/^https?:\/\//, '')}
            </a>
          ) : null}
        </div>

        <div className="mt-6 grid gap-3">
          <BigAction href={card.phone?.trim() ? `tel:${card.phone.trim()}` : ''} label="Llamar" />
          <BigAction href={card.email?.trim() ? `mailto:${card.email.trim()}` : ''} label="Enviar email" />
          <BigAction href={whatsappUrl} label="Abrir WhatsApp" />
        </div>

        <div className="mt-6">
          <div className="mb-2 text-sm font-medium text-slate-700">Redes</div>
          <SocialLinks linkedin={card.linkedin} instagram={card.instagram} website={card.website} />
        </div>

        <div className="mt-6 grid gap-2">
          <Button
            className="w-full"
            onClick={() => {
              downloadVCard({
                name: card.full_name,
                title: card.job_title,
                company: card.company,
                phone: card.phone,
                email: card.email,
                website: card.website,
              })
            }}
          >
            Guardar contacto
          </Button>
          <Button
            variant="secondary"
            className="w-full"
            onClick={async () => {
              const url = `${window.location.origin}/card/${card.slug}`
              setShareStatus('')

              if (navigator.share) {
                try {
                  await navigator.share({ title: card.full_name || 'Tarjeta', url })
                  setShareStatus('Enlace compartido.')
                  return
                } catch {
                  // If user cancels share, silently fall back.
                }
              }

              try {
                await navigator.clipboard.writeText(url)
                setShareStatus('Enlace copiado.')
              } catch {
                window.prompt('Copia el enlace:', url)
                setShareStatus('')
                return
              }
            }}
          >
            Compartir enlace
          </Button>
          {shareStatus ? <div className="text-center text-xs text-slate-600">{shareStatus}</div> : null}
        </div>
      </div>

      <div className="mt-4 text-center">
        <Link
          to="/"
          className="inline-flex min-h-12 items-center text-sm text-slate-700 underline focus:outline-none focus:ring-2 focus:ring-indigo-200 rounded"
        >
          Crear mi tarjeta gratis
        </Link>
      </div>
    </div>
  )
}
