import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { AuthProvider } from './auth/AuthProvider'
import { supabaseConfigError } from './supabaseClient'
import './styles.css'

function ConfigErrorScreen() {
  return (
    <div className="min-h-dvh bg-slate-50">
      <div className="mx-auto max-w-2xl px-4 py-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">Configuración incompleta</h1>
          <p className="mt-2 text-sm text-slate-600">
            Falta configurar Supabase en el entorno de despliegue.
          </p>
          <div className="mt-4 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-800">
            {supabaseConfigError}
          </div>
          <div className="mt-4 text-sm text-slate-600">
            En Vercel → <span className="font-medium">Project Settings</span> →{' '}
            <span className="font-medium">Environment Variables</span>, añade:
            <ul className="mt-2 list-disc pl-5">
              <li>VITE_SUPABASE_URL</li>
              <li>VITE_SUPABASE_ANON_KEY</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {supabaseConfigError ? (
      <ConfigErrorScreen />
    ) : (
      <BrowserRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
    )}
  </React.StrictMode>
)
