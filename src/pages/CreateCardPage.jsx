import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import Button from '../components/Button'
import CardPreview from '../components/CardPreview'
import FileInput from '../components/FileInput'
import TextInput from '../components/TextInput'
import { useAuth } from '../auth/AuthProvider'
import { getMyCard, getMyCardById, upsertMyCard, uploadCardPhoto } from '../lib/cardsApi'

const emptyForm = {
  id: null,
  full_name: '',
  job_title: '',
  company: '',
  phone: '',
  email: '',
  photo_url: '',
  linkedin: '',
  instagram: '',
  website: '',
}

async function optimizeImageFile(file) {
  if (!file || !file.type?.startsWith('image/')) return file

  const maxSize = 768
  const img = document.createElement('img')
  const url = URL.createObjectURL(file)

  try {
    await new Promise((resolve, reject) => {
      img.onload = resolve
      img.onerror = reject
      img.src = url
    })

    const { width, height } = img
    if (!width || !height) return file

    const scale = Math.min(1, maxSize / Math.max(width, height))
    const targetW = Math.max(1, Math.round(width * scale))
    const targetH = Math.max(1, Math.round(height * scale))

    // If already small enough, keep as-is.
    if (scale === 1) return file

    const canvas = document.createElement('canvas')
    canvas.width = targetW
    canvas.height = targetH
    const ctx = canvas.getContext('2d')
    if (!ctx) return file
    ctx.drawImage(img, 0, 0, targetW, targetH)

    const supportsWebp = (() => {
      try {
        return canvas.toDataURL('image/webp').startsWith('data:image/webp')
      } catch {
        return false
      }
    })()

    const outType = supportsWebp ? 'image/webp' : 'image/jpeg'
    const outExt = supportsWebp ? 'webp' : 'jpg'

    const blob = await new Promise((resolve) => {
      canvas.toBlob(
        (b) => resolve(b),
        outType,
        outType === 'image/jpeg' ? 0.82 : 0.8
      )
    })

    if (!blob) return file
    return new File([blob], `photo.${outExt}`, { type: outType })
  } catch {
    return file
  } finally {
    URL.revokeObjectURL(url)
  }
}

export default function CreateCardPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { user } = useAuth()

  const editingId = searchParams.get('cardId')

  const [form, setForm] = useState(() => ({ ...emptyForm }))
  const [photoFile, setPhotoFile] = useState(null)
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState('')
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [saving, setSaving] = useState(false)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  const canSave = Boolean(form.full_name.trim())

  useEffect(() => {
    let isMounted = true

    async function load() {
      setLoading(true)
      setLoadError('')
      try {
        const existing = editingId ? await getMyCardById(editingId) : await getMyCard()
        if (!isMounted) return
        if (existing) {
          setForm({
            ...emptyForm,
            ...existing,
          })
          setPhotoPreviewUrl(existing.photo_url || '')
        } else {
          setForm({ ...emptyForm })
        }
      } catch (err) {
        if (!isMounted) return
        setLoadError(err?.message || 'No se pudo cargar tu información')
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    load()
    return () => {
      isMounted = false
    }
  }, [editingId])

  useEffect(() => {
    if (!photoFile) return
    const url = URL.createObjectURL(photoFile)
    setPhotoPreviewUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [photoFile])

  async function onSave() {
    setSubmitted(true)
    setErrorMessage('')
    if (!canSave) return
    setSaving(true)

    try {
      let nextPhotoUrl = form.photo_url || ''

      // Create/Update card row first to ensure we have cardId for storage path.
      const saved = await upsertMyCard({
        ...(form.id ? { id: form.id } : {}),
        user_id: user.id,
        full_name: form.full_name.trim(),
        job_title: form.job_title?.trim() || null,
        company: form.company?.trim() || null,
        phone: form.phone?.trim() || null,
        email: form.email?.trim() || null,
        photo_url: nextPhotoUrl || null,
        linkedin: form.linkedin?.trim() || null,
        instagram: form.instagram?.trim() || null,
        website: form.website?.trim() || null,
      })

      if (photoFile) {
        setUploadingPhoto(true)
        try {
          const optimized = await optimizeImageFile(photoFile)
          nextPhotoUrl = await uploadCardPhoto({ userId: user.id, cardId: saved.id, file: optimized })
          await upsertMyCard({ id: saved.id, user_id: user.id, photo_url: nextPhotoUrl })
        } finally {
          setUploadingPhoto(false)
        }
      }

      try {
        localStorage.setItem('linkard_cache_card_v1', JSON.stringify({ at: Date.now(), value: { ...saved, photo_url: nextPhotoUrl || saved.photo_url } }))
      } catch {
        // ignore
      }

      navigate('/dashboard?saved=1')
    } catch (err) {
      setErrorMessage(err?.message || 'No se pudo guardar la tarjeta')
    } finally {
      setUploadingPhoto(false)
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Crea tu tarjeta</h2>
          <p className="mt-1 text-sm text-slate-600">Empieza por lo básico. El resto es opcional.</p>
        </div>
        <Button as={Link} to="/" variant="secondary">
          Volver
        </Button>
      </div>

      {loading ? <div className="text-sm text-slate-600">Cargando tu información…</div> : null}
      {loadError ? (
        <div className="mb-4 rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-800">
          <div className="font-semibold">No se pudo cargar</div>
          <div className="mt-1 text-slate-600">{loadError}</div>
        </div>
      ) : null}
      {errorMessage ? (
        <div className="mb-4 rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-800">
          <div className="font-semibold">No se pudo guardar</div>
          <div className="mt-1 text-slate-600">{errorMessage}</div>
        </div>
      ) : null}

      {saving ? (
        <div className="mb-4 rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-800">
          <div className="font-semibold">Guardando…</div>
          <div className="mt-1 text-slate-600">
            {uploadingPhoto ? 'Subiendo imagen…' : 'Procesando tu tarjeta…'}
          </div>
        </div>
      ) : null}

      <div className="grid gap-8 lg:grid-cols-2">
        <section className="space-y-5">
          <fieldset disabled={saving || loading} className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="mb-3 text-sm font-semibold text-slate-900">Datos básicos</div>
            <div className="grid gap-4 sm:grid-cols-2">
            <TextInput
              label="Nombre"
              placeholder="Tu nombre"
              autoFocus
              autoComplete="name"
              required
              error={submitted && !form.full_name.trim() ? 'Escribe tu nombre para continuar.' : ''}
              id="full_name"
              value={form.full_name}
              onChange={(e) => setForm((c) => ({ ...c, full_name: e.target.value }))}
            />
            <TextInput
              label="Cargo (opcional)"
              placeholder="Ej: Diseñador/a, Abogado/a…"
              autoComplete="organization-title"
              id="job_title"
              value={form.job_title}
              onChange={(e) => setForm((c) => ({ ...c, job_title: e.target.value }))}
            />
          </div>

          <TextInput
            className="mt-4"
            label="Empresa (opcional)"
            placeholder="Tu empresa"
            autoComplete="organization"
            id="company"
            value={form.company}
            onChange={(e) => setForm((c) => ({ ...c, company: e.target.value }))}
          />
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="mb-3 text-sm font-semibold text-slate-900">Contacto</div>
            <div className="grid gap-4 sm:grid-cols-2">
            <TextInput
              label="Teléfono (opcional)"
              placeholder="Ej: +34 600 123 456"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              id="phone"
              value={form.phone}
              onChange={(e) => setForm((c) => ({ ...c, phone: e.target.value }))}
            />
            <TextInput
              label="Email (opcional)"
              placeholder="Ej: tu@email.com"
              type="email"
              inputMode="email"
              autoComplete="email"
              id="email"
              value={form.email}
              onChange={(e) => setForm((c) => ({ ...c, email: e.target.value }))}
            />
          </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="mb-3 text-sm font-semibold text-slate-900">Imagen (opcional)</div>
            <FileInput
              label="Foto / logo"
              hint="Opcional. Si no subes una imagen, se muestran iniciales."
              onFile={async (file) => {
                setPhotoFile(file)
                if (!file) setPhotoPreviewUrl(form.photo_url || '')
              }}
            />
            {photoPreviewUrl ? (
              <button
                type="button"
                className="mt-3 inline-flex min-h-12 items-center text-sm text-slate-600 underline"
                onClick={() => {
                  setPhotoFile(null)
                  setPhotoPreviewUrl('')
                  setForm((c) => ({ ...c, photo_url: '' }))
                }}
              >
                Quitar foto
              </button>
            ) : null}
          </div>

          <details className="rounded-2xl border border-slate-200 bg-white p-4">
            <summary className="cursor-pointer select-none text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-200 rounded-xl">
              Redes y web (opcional)
            </summary>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <TextInput
                label="LinkedIn (opcional)"
                placeholder="Ej: linkedin.com/in/tuusuario"
                inputMode="url"
                autoComplete="url"
                hint="Añadiremos https:// si falta."
                id="linkedin"
                value={form.linkedin}
                onChange={(e) => setForm((c) => ({ ...c, linkedin: e.target.value }))}
              />
              <TextInput
                label="Instagram (opcional)"
                placeholder="Ej: instagram.com/tuusuario"
                inputMode="url"
                autoComplete="url"
                hint="Añadiremos https:// si falta."
                id="instagram"
                value={form.instagram}
                onChange={(e) => setForm((c) => ({ ...c, instagram: e.target.value }))}
              />
            </div>

            <TextInput
              className="mt-4"
              label="Web (opcional)"
              placeholder="Ej: tusitio.com"
              inputMode="url"
              autoComplete="url"
              hint="Añadiremos https:// si falta."
              id="website"
              value={form.website}
              onChange={(e) => setForm((c) => ({ ...c, website: e.target.value }))}
            />
          </details>

          <div className="hidden pt-2 sm:block">
            <Button onClick={onSave} disabled={!canSave || saving || loading} className="w-full">
              {saving ? 'Guardando…' : 'Guardar y ver mi tarjeta'}
            </Button>
            {!canSave ? <div className="mt-2 text-xs text-slate-500">Solo el nombre es obligatorio.</div> : null}
          </div>
          </fieldset>
        </section>

        <section>
          <div className="mb-3 text-sm font-medium text-slate-700">Vista previa (tiempo real)</div>
          <CardPreview
            card={{
              name: form.full_name,
              title: form.job_title,
              company: form.company,
              phone: form.phone,
              email: form.email,
              photoDataUrl: photoPreviewUrl,
              linkedin: form.linkedin,
              instagram: form.instagram,
              website: form.website,
            }}
          />
        </section>
      </div>

      {/* Mobile sticky action (one-hand friendly) */}
      <div className="sticky bottom-0 left-0 right-0 mt-8 border-t border-slate-200/70 bg-white/90 pb-4 pt-3 backdrop-blur sm:hidden">
        <div className="mx-auto max-w-5xl px-4">
          <Button onClick={onSave} disabled={!canSave || saving || loading} className="w-full">
            {saving ? 'Guardando…' : 'Guardar y ver mi tarjeta'}
          </Button>
          {!canSave ? <div className="mt-2 text-center text-xs text-slate-500">Solo el nombre es obligatorio.</div> : null}
        </div>
      </div>
    </div>
  )
}
