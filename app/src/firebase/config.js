import { initializeApp } from 'firebase/app'

export function configuracionWeb(entorno = import.meta.env) {
  const apiKey = entorno?.VITE_FIREBASE_API_KEY
  const projectId = entorno?.VITE_FIREBASE_PROJECT_ID
  const authDomain = entorno?.VITE_FIREBASE_AUTH_DOMAIN
  const appId = entorno?.VITE_FIREBASE_APP_ID

  if (projectId !== 'finanzas-del-hogar-68764' ||
      authDomain !== projectId + '.firebaseapp.com' ||
      appId !== '1:476557151389:web:f453ba982db39160d21874' ||
      typeof apiKey !== 'string' || !/^AIza[\w-]{35}$/.test(apiKey)) {
    throw new Error('Revisa la configuración web de Firebase para Finanzas del Hogar.')
  }
  return { apiKey, projectId, authDomain, appId }
}

export function obtenerAplicacion(entorno) {
  // El SDK reutiliza la instancia si coinciden nombre y configuración.
  return initializeApp(configuracionWeb(entorno), 'finanzas-hogar')
}
