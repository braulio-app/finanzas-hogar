import Constants from 'expo-constants'
import { GoogleAuthProvider, signInWithCredential } from 'firebase/auth'
import { sesionGoogle } from './sesion'
import type { Acceso } from './acceso'

function android(): Acceso | null {
  const webClientId = Constants.expoConfig?.extra?.webClientId
  if (!webClientId || Constants.executionEnvironment === 'storeClient') return null
  // El módulo nativo solo existe en el binario propio de Android.
  const { GoogleSignin, isSuccessResponse } =
    require('@react-native-google-signin/google-signin') as typeof import('@react-native-google-signin/google-signin')
  GoogleSignin.configure({ webClientId })
  return sesionGoogle(
    async (auth) => {
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true })
      const respuesta = await GoogleSignin.signIn()
      if (!isSuccessResponse(respuesta))
        throw Object.assign(Error('Acceso cancelado'), { code: 'auth/popup-closed-by-user' })
      const token = respuesta.data.idToken
      if (!token) throw Error('No se obtuvo la identificación de Google.')
      return signInWithCredential(auth, GoogleAuthProvider.credential(token))
    },
    async () => {
      await GoogleSignin.signOut()
    },
  )
}
export const acceso = android()
