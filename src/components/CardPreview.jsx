import { normalizeUrl } from '../lib/links'
import SocialLinks from './SocialLinks'

function initialsFromName(name) {
  const parts = String(name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (parts.length === 0) return 'TC'
  const first = parts[0]?.[0] ?? ''
  const last = parts.length > 1 ? parts[parts.length - 1]?.[0] ?? '' : ''
  return `${first}${last}`.toUpperCase() || 'TC'
}

export default function CardPreview({ card }) {
  const website = normalizeUrl(card.website)

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow duration-200 sm:hover:shadow-md">
      <div className="mb-4 h-1 w-12 rounded-full bg-indigo-600" />
      <div className="flex items-center gap-4">
        {card.photoDataUrl ? (
          <img
            src={card.photoDataUrl}
            alt={card.name ? `Foto de ${card.name}` : 'Foto'}
            className="h-14 w-14 rounded-xl object-cover"
          />
        ) : (
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-slate-900 text-sm font-semibold text-white">
            {initialsFromName(card.name)}
          </div>
        )}

        <div className="min-w-0">
          <div className="truncate text-base font-semibold leading-tight">
            {card.name?.trim() || 'Tu nombre'}
          </div>
          <div className="truncate text-sm text-slate-600">
            {(card.title?.trim() || 'Cargo') + (card.company?.trim() ? ` · ${card.company.trim()}` : '')}
          </div>
          {website ? (
            <a className="truncate text-sm text-slate-900 underline" href={website} target="_blank" rel="noreferrer">
              {website.replace(/^https?:\/\//, '')}
            </a>
          ) : (
            <div className="text-sm text-slate-400">web</div>
          )}
        </div>
      </div>

      <div className="mt-4">
        <SocialLinks linkedin={card.linkedin} instagram={card.instagram} website={card.website} />
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-slate-600">
        <div className="rounded-xl bg-slate-50 px-3 py-3">
          <div className="font-medium text-slate-800">Tel</div>
          <div className="truncate">{card.phone?.trim() || '—'}</div>
        </div>
        <div className="rounded-xl bg-slate-50 px-3 py-3">
          <div className="font-medium text-slate-800">Email</div>
          <div className="truncate">{card.email?.trim() || '—'}</div>
        </div>
      </div>
    </div>
  )
}
