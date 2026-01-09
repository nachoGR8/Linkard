import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Button from '../components/Button'
import TextInput from '../components/TextInput'
import { useAuth } from '../auth/AuthProvider'

export default function AuthPage() {
  const { signIn, signUp } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const from = useMemo(() => {
    return location.state?.from || '/dashboard'
  }, [location.state])

  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')

  async function onSubmit(e) {
    e.preventDefault()
    setMessage('')
    setLoading(true)

    try {
      if (mode === 'login') {
        const { error } = await signIn(email, password)
        if (error) throw error
        navigate(from, { replace: true })
      } else {
        const { data, error } = await signUp(email, password)
        if (error) throw error

        // If email confirmation is enabled, Supabase may return no session.
        if (!data?.session) {
          setMessage('Cuenta creada. Revisa tu email para confirmar y luego inicia sesión.')
          setMode('login')
          return
        }

        navigate('/dashboard', { replace: true })
      }
    } catch (err) {
      setMessage(err?.message || 'No se pudo completar la operación')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-md">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow duration-200 sm:hover:shadow-md">
        <h2 className="text-xl font-semibold tracking-tight">{mode === 'login' ? 'Accede a tu panel' : 'Crear cuenta'}</h2>
        <p className="mt-1 text-sm text-slate-600">
          {mode === 'login'
            ? 'Entra para crear o editar tu tarjeta.'
            : 'Crea tu cuenta con email y contraseña. Tardas menos de 1 minuto.'}
        </p>

        <form className="mt-6 space-y-4" onSubmit={onSubmit}>
          <TextInput
            label="Email"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="tu@email.com"
            required
          />
          <TextInput
            label="Contraseña"
            type="password"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            required
          />

          <Button className="w-full" disabled={loading}>
            {loading ? 'Procesando…' : mode === 'login' ? 'Entrar' : 'Crear cuenta'}
          </Button>

          {message ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
              {message}
            </div>
          ) : null}
        </form>

        <div className="mt-5 flex items-center justify-between text-sm">
          <button
            type="button"
            className="inline-flex min-h-12 items-center text-slate-600 underline"
            onClick={() => {
              setMessage('')
              setMode((m) => (m === 'login' ? 'register' : 'login'))
            }}
          >
            {mode === 'login' ? 'No tengo cuenta' : 'Ya tengo cuenta'}
          </button>
          <Link to="/" className="inline-flex min-h-12 items-center text-slate-600 underline">
            Volver
          </Link>
        </div>
      </div>
    </div>
  )
}
