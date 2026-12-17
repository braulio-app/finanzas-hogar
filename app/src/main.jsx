import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import Acceso from './components/Acceso.jsx'

const Prueba = import.meta.env.DEV && ['localhost', '127.0.0.1'].includes(location.hostname)
  && location.pathname === '/prueba' && lazy(() => import('./components/Prueba.jsx'))

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {Prueba ? <Suspense fallback="Abriendo prueba…"><Prueba /></Suspense> :
      ['/acceso', '/acceso/'].includes(window.location.pathname) ? <Acceso /> : <App />}
  </StrictMode>,
)
