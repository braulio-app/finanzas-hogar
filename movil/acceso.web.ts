import { sesionGoogle } from './sesion'
import { initializeApp } from 'firebase/app'
import {
  connectAuthEmulator,
  GoogleAuthProvider,
  inMemoryPersistence,
  initializeAuth,
  onAuthStateChanged,
  signInWithCredential,
  signInWithPopup,
  browserPopupRedirectResolver,
  signOut,
} from 'firebase/auth'
import {
  connectFirestoreEmulator,
  doc,
  getDocFromServer,
  initializeFirestore,
  setDoc,
} from 'firebase/firestore'
import type { Acceso } from './acceso'
import { codigos } from './finanzas'

function local(): Acceso {
  const app = initializeApp(
    {
      projectId: 'demo-hogar-movil',
      apiKey: 'demo-key',
      authDomain: 'demo-hogar-movil.firebaseapp.com',
    },
    'movil-local',
  )
  const auth = initializeAuth(app, { persistence: inMemoryPersistence })
  connectAuthEmulator(auth, 'http://127.0.0.1:9098', { disableWarnings: true })
  const db = initializeFirestore(app, {})
  connectFirestoreEmulator(db, '127.0.0.1', 8788)
  function perfil(uid: string) {
    if (!uid || auth.currentUser?.uid !== uid) throw Error('Sesión finalizada')
    return doc(db, 'usuarios', uid, 'configuracion', 'movil')
  }
  return {
    modo: 'emulador',
    async iniciar(perfil) {
      if (!perfil) throw Error('Elige una cuenta ficticia.')
      // Identidades ficticias admitidas exclusivamente por Firebase Auth Emulator.
      const cuenta = JSON.stringify({
        sub: 'demo-' + perfil,
        email: 'demo-' + perfil + '@example.invalid',
        email_verified: true,
      })
      const resultado = await signInWithCredential(auth, GoogleAuthProvider.credential(cuenta))
      return resultado.user.uid
    },
    async leer(uid) {
      const ref = perfil(uid)
      const lectura = await getDocFromServer(ref)
      perfil(uid)
      if (!lectura.exists()) return null
      const m = lectura.get('moneda')
      if (!codigos.includes(m)) throw Error('Moneda inválida')
      return m
    },
    async guardar(uid, moneda) {
      await setDoc(perfil(uid), { moneda })
      perfil(uid)
    },
    observar(cambio) {
      return onAuthStateChanged(auth, (user) => cambio(user?.uid ?? null))
    },
    salir() {
      return signOut(auth)
    },
  }
}
function navegador(): Acceso | null {
  if (typeof window === 'undefined') return null
  if (process.env.EXPO_PUBLIC_EMULADORES === '1') {
    return ['localhost', '127.0.0.1'].includes(window.location.hostname) ? local() : null
  }
  if (!window.isSecureContext) return null
  return sesionGoogle((auth) => {
    const proveedor = new GoogleAuthProvider()
    proveedor.setCustomParameters({ prompt: 'select_account' })
    return signInWithPopup(auth, proveedor, browserPopupRedirectResolver)
  })
}
export const acceso = navegador()
