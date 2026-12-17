import { initializeApp } from 'firebase/app'
import { connectAuthEmulator, initializeAuth, inMemoryPersistence, GoogleAuthProvider, signInWithCredential } from 'firebase/auth'
import { connectFirestoreEmulator, initializeFirestore } from 'firebase/firestore'
import { sesionGoogle } from './auth.js'
import { almacenPrivado } from './almacen.js'

// El SDK de Firestore obtiene la identidad de Auth en la misma app de prueba.
export function crearEmuladores() {
  const app = initializeApp({
    projectId: 'demo-finanzas-hogar',
    apiKey: 'demo-key',
    authDomain: 'demo-finanzas-hogar.firebaseapp.com',
  }, crypto.randomUUID())
  const auth = initializeAuth(app, { persistence: inMemoryPersistence })
  connectAuthEmulator(auth, 'http://127.0.0.1:9099')
  const db = initializeFirestore(app, {})
  connectFirestoreEmulator(db, '127.0.0.1', 8787)
  const sesion = sesionGoogle(auth)

  // Solo el emulador admite esta credencial ficticia sin firma.
  async function simularGoogle(sub) {
    if (auth.currentUser || !/^[a-zA-Z0-9_-]{1,64}$/.test(sub)) {
      throw new Error('Identidad de prueba inválida.')
    }
    const token = JSON.stringify({ sub, email: sub + '@example.test', email_verified: true })
    const resultado = await signInWithCredential(auth, GoogleAuthProvider.credential(token))
    return resultado.user.uid
  }

  function vincular(uid, mostrar) {
    const actual = () => auth.currentUser?.uid ?? null
    if (!uid || actual() !== uid) throw new Error('La sesión ha cambiado.')
    let activa = true
    const almacen = almacenPrivado(db, () => activa ? actual() : null)
    const detener = almacen.sincronizar(sesion.observar, vista => {
      if (vista.estado === 'cerrado' || vista.estado === 'error') activa = false
      mostrar(vista)
    })
    return { almacen, detener }
  }
  return { app, observar: sesion.observar, cerrar: sesion.cerrar, simularGoogle, vincular }
}
