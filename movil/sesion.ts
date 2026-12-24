import Constants from 'expo-constants'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { initializeApp, getApps } from 'firebase/app'
import {
  getAuth,
  initializeAuth,
  inMemoryPersistence,
  onAuthStateChanged,
  signOut,
  type Auth,
  type UserCredential,
} from 'firebase/auth'
import type { Acceso } from './acceso'
import { codigos, type Moneda } from './finanzas'

// Solo la moneda se conserva en el dispositivo. La sesión queda en memoria.
export function sesionGoogle(
  ingresar: (auth: Auth) => Promise<UserCredential>,
  cerrarNativo?: () => Promise<void>,
): Acceso | null {
  const opciones = Constants.expoConfig?.extra?.firebaseWeb
  if (
    !opciones ||
    opciones.projectId !== 'finanzas-del-hogar-68764' ||
    opciones.authDomain !== 'finanzas-del-hogar-68764.firebaseapp.com' ||
    opciones.appId !== '1:476557151389:web:f453ba982db39160d21874' ||
    !/^AIza[\w-]{35}$/.test(opciones.apiKey)
  )
    return null
  const anterior = getApps().find((a) => a.name === 'hogar-google')
  const auth = anterior
    ? getAuth(anterior)
    : initializeAuth(initializeApp(opciones, 'hogar-google'), { persistence: inMemoryPersistence })
  function clave(uid: string) {
    if (!uid || auth.currentUser?.uid !== uid) throw Error('La sesión terminó.')
    return 'hogar:moneda:' + uid
  }
  return {
    modo: 'google',
    async iniciar() {
      const resultado = await ingresar(auth)
      if (
        resultado.providerId !== 'google.com' ||
        !resultado.user.uid ||
        resultado.user.uid !== auth.currentUser?.uid
      )
        throw Error('Cuenta no verificada.')
      return resultado.user.uid
    },
    async leer(uid) {
      const m = await AsyncStorage.getItem(clave(uid))
      clave(uid)
      return codigos.find((k) => k === m) ?? null
    },
    async guardar(uid, moneda: Moneda) {
      await AsyncStorage.setItem(clave(uid), moneda)
      clave(uid)
    },
    observar(cambio) {
      return onAuthStateChanged(auth, (user) => cambio(user?.uid ?? null))
    },
    async salir() {
      await signOut(auth)
      await cerrarNativo?.()
    },
  }
}
