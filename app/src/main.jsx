import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import Acceso from './components/Acceso.jsx'

const ruta = location.pathname.replace(/\/+$/, '') || '/'
const Prueba = import.meta.env.DEV && ['localhost', '127.0.0.1'].includes(location.hostname)
  && ruta === '/prueba' && lazy(() => import('./components/Prueba.jsx'))

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {Prueba ? <Suspense fallback="Abriendo prueba…"><Prueba /></Suspense> :
      ruta === '/acceso' ? <Acceso /> : ruta === '/' ? <App /> :
        <main className="acceso"><section>
          <h1>Página no disponible</h1>
          {ruta === '/prueba' && <p>La prueba solo está disponible en desarrollo local.</p>}
          <a href="/">Volver al inicio</a>
        </section></main>}
  </StrictMode>,
)
