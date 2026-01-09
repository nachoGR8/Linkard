import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider'
import Button from './Button'
import { prefetchSupabase } from '../supabaseClient'

export default function Layout({ children }) {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, signOut } = useAuth()

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-10 border-b border-slate-200/70 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <Link to="/" className="flex items-baseline gap-2">
            <span className="text-base font-semibold tracking-tight text-slate-900">Linkard</span>
            <span className="hidden text-sm text-slate-500 sm:inline">tarjeta digital simple</span>
          </Link>

          <div className="flex items-center gap-2">
            <div className="hidden text-sm text-slate-500 sm:block">
              {location.pathname === '/create' ? 'Crear tarjeta' : null}
              {location.pathname === '/dashboard' ? 'Panel' : null}
            </div>

            {user ? (
              <>
                <Button as={Link} to="/dashboard" variant="secondary" className="px-4" prefetch={prefetchSupabase}>
                  Panel
                </Button>
                <Button
                  variant="secondary"
                  className="px-4"
                  onClick={async () => {
                    await signOut()
                    navigate('/')
                  }}
                >
                  Salir
                </Button>
              </>
            ) : (
              <Button as={Link} to="/auth" variant="secondary" className="px-4" prefetch={prefetchSupabase}>
                Entrar
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:py-10">{children}</main>

      <footer className="border-t border-slate-200/70 bg-white">
        <div className="mx-auto max-w-5xl px-4 py-6 text-xs text-slate-500">
          Hecho con Supabase · Datos protegidos por seguridad a nivel de fila (RLS)
        </div>
      </footer>
    </div>
  )
}
