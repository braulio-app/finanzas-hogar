import {
  GoogleAuthProvider, browserPopupRedirectResolver, inMemoryPersistence,
  initializeAuth, onAuthStateChanged, signInWithPopup, signOut,
} from 'firebase/auth'
import { obtenerAplicacion } from './config.js'

const mensajes = new Map([
  ['auth/popup-blocked', 'Permite las ventanas emergentes para iniciar sesión.'],
  ['auth/popup-closed-by-user', 'Se cerró la ventana de Google.'],
  ['auth/network-request-failed', 'Comprueba tu conexión e inténtalo de nuevo.'],
  ['auth/unauthorized-domain', 'Este dominio no está autorizado para iniciar sesión.'],
])

function errorDeIngreso(codigo) {
  // No exponer datos personales ni credenciales adjuntas al error del SDK.
  return new Error(mensajes.get(codigo) ?? 'No se pudo iniciar sesión con Google.')
}

let ocupada = false

export function crearSesion(entorno) {
  const auth = initializeAuth(obtenerAplicacion(entorno), {
    persistence: inMemoryPersistence,
  })
  return sesionGoogle(auth)
}

export function sesionGoogle(auth) {
  const proveedor = new GoogleAuthProvider()
  proveedor.setCustomParameters({ prompt: 'select_account' })

  return {
    observar(notificar) {
      return onAuthStateChanged(auth, usuario => notificar(usuario?.uid ?? null))
    },
    async iniciarConGoogle() {
      if (ocupada || auth.currentUser) {
        throw new Error('Ya hay una sesión activa o en proceso.')
      }
      ocupada = true
      try {
        // Cargar el mecanismo de ventana solo tras una acción del usuario.
        const resultado = await signInWithPopup(auth, proveedor, browserPopupRedirectResolver)
        return resultado.user.uid
      } catch (error) {
        throw errorDeIngreso(error?.code)
      } finally {
        ocupada = false
      }
    },
    async cerrar() {
      if (ocupada) throw new Error('Espera a que termine la operación en curso.')
      ocupada = true
      try {
        await signOut(auth)
      } catch {
        throw new Error('No se pudo confirmar el cierre de sesión.')
      } finally {
        ocupada = false
      }
    },
  }
}
