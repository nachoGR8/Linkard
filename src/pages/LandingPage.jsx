import { Link } from 'react-router-dom'
import Button from '../components/Button'
import CardPreview from '../components/CardPreview'
import { prefetchSupabase } from '../supabaseClient'

const demoCard = {
  name: 'María López',
  title: 'Product Designer',
  company: 'Studio Norte',
  phone: '+34 600 123 456',
  email: 'maria@studionorte.com',
  photoDataUrl: '',
  linkedin: 'linkedin.com/in/marialopez',
  instagram: 'instagram.com/marialopez',
  website: 'studionorte.com',
}

export default function LandingPage() {
  return (
    <div className="grid gap-10 lg:grid-cols-2 lg:items-start">
      <section>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          Tu tarjeta digital, lista para compartir
        </h1>
        <p className="mt-3 text-base text-slate-600 sm:text-lg">
          Crea una tarjeta de visita profesional y compártela con un enlace. Sin complicaciones.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Button as={Link} to="/create" variant="primary" prefetch={prefetchSupabase}>
            Crear mi tarjeta gratis
          </Button>
          <Button as={Link} to="/dashboard" variant="secondary" prefetch={prefetchSupabase}>
            Ir al panel
          </Button>
        </div>

        <div className="mt-2 text-sm text-slate-700">Ir al panel (requiere sesión)</div>

        <div className="mt-10 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow duration-200 sm:hover:shadow-md">
            <div className="text-sm font-semibold">Rápida</div>
            <div className="mt-1 text-sm text-slate-600">La ves en tiempo real mientras la completas.</div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow duration-200 sm:hover:shadow-md">
            <div className="text-sm font-semibold">Compartible</div>
            <div className="mt-1 text-sm text-slate-600">Tu enlace público listo para WhatsApp y email.</div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow duration-200 sm:hover:shadow-md">
            <div className="text-sm font-semibold">Práctica</div>
            <div className="mt-1 text-sm text-slate-600">Botón para guardar el contacto (vCard).</div>
          </div>
        </div>
      </section>

      <section className="lg:pl-8">
        <div className="mb-3 text-sm font-medium text-slate-700">Vista previa</div>
        <CardPreview card={demoCard} />
      </section>
    </div>
  )
}
