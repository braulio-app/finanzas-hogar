import { useEffect, useState } from 'react'
import { crearSesion } from '../firebase/auth.js'
import './Acceso.css'

function prepararSesion() {
  try {
    return crearSesion()
  } catch {
    return null
  }
}

export default function Acceso() {
  const [sesion] = useState(prepararSesion)
  const [uid, cambiarUsuario] = useState(undefined)
  const [pendiente, esperar] = useState(false)
  const [error, mostrarError] = useState('')

  useEffect(() => sesion?.observar(cambiarUsuario), [sesion])

  async function continuar() {
    if (!sesion || pendiente || uid === undefined) return
    esperar(true)
    mostrarError('')
    try {
      if (uid) await sesion.cerrar()
      else await sesion.iniciarConGoogle()
    } catch (fallo) {
      mostrarError(fallo.message)
    } finally {
      esperar(false)
    }
  }

  return (
    <main className="acceso">
      <section aria-labelledby="titulo-acceso">
        <svg aria-hidden="true" width="64" height="64" viewBox="0 0 64 64">
          <rect width="64" height="64" rx="20" fill="#176b52"/>
          <path d="M13 30 32 14 51 30M18 27V49H46V27M26 41v-5m6 5V32m6 9V28"
            fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        <h1 id="titulo-acceso">Finanzas del Hogar</h1>
        <p role="status">{uid ? 'Sesión iniciada con Google.' : 'Accede con tu cuenta de Google.'}</p>
        {!sesion ? <p role="alert">Falta revisar la configuración de Firebase.</p> :
          <button type="button" disabled={pendiente || uid === undefined} onClick={continuar}>
            {!uid && <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.56c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.76c-.99.66-2.25 1.06-3.72 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.11a6.6 6.6 0 0 1 0-4.22V7.05H2.18a11 11 0 0 0 0 9.9z"/>
              <path fill="#EA4335" d="M12 5.36c1.62 0 3.06.56 4.2 1.64l3.15-3.15A10.55 10.55 0 0 0 12 1a11 11 0 0 0-9.82 6.05l3.66 2.84C6.71 7.29 9.14 5.36 12 5.36z"/>
            </svg>}
            {uid === undefined ? 'Comprobando sesión…' : pendiente ? 'Espera un momento…' :
              uid ? 'Cerrar sesión' : 'Continuar con Google'}
          </button>}
        {error && <p role="alert">{error}</p>}
        <small>Prueba de acceso · La sesión termina al recargar. Aquí no se muestran ni se sincronizan tus movimientos.</small>
      </section>
    </main>
  )
}
