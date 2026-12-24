const fs = require('node:fs')
const path = require('node:path')
const { parseEnv } = require('node:util')

// Expo incluye extra en el cliente. Solo admitir los identificadores públicos de esta app.
module.exports = ({ config }) => {
  const archivo = path.resolve(__dirname, '../app/.env.local')
  const datos = fs.existsSync(archivo) ? parseEnv(fs.readFileSync(archivo, 'utf8')) : {}
  const projectId = 'finanzas-del-hogar-68764'
  const appId = '1:476557151389:web:f453ba982db39160d21874'
  const authDomain = projectId + '.firebaseapp.com'
  const apiKey = process.env.EXPO_PUBLIC_FIREBASE_API_KEY || datos.VITE_FIREBASE_API_KEY
  if (
    apiKey &&
    (!/^AIza[\w-]{35}$/.test(apiKey) ||
      (!process.env.EXPO_PUBLIC_FIREBASE_API_KEY &&
        (datos.VITE_FIREBASE_PROJECT_ID !== projectId ||
          datos.VITE_FIREBASE_APP_ID !== appId ||
          datos.VITE_FIREBASE_AUTH_DOMAIN !== authDomain)))
  )
    throw Error('Revisa la configuración pública de Firebase de Finanzas del Hogar.')
  const androidPackage = 'com.braulioapp.finanzashogar'
  const servicios = path.join(__dirname, 'google-services.json')
  let webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID
  if (fs.existsSync(servicios)) {
    const json = JSON.parse(fs.readFileSync(servicios, 'utf8'))
    const cliente = json.client?.find(
      (c) => c.client_info?.android_client_info?.package_name === androidPackage,
    )
    if (!cliente || json.project_info?.project_id !== projectId)
      throw Error('Revisa el proyecto y paquete de google-services.json.')
    webClientId ||= cliente.oauth_client?.find((c) => c.client_type === 3)?.client_id
  }
  if (webClientId && !/^476557151389-[a-z0-9]+\.apps\.googleusercontent\.com$/.test(webClientId))
    throw Error('Revisa el ID de cliente web de Google.')
  return {
    ...config,
    android: { ...config.android, package: androidPackage },
    extra: {
      ...config.extra,
      ...(apiKey ? { firebaseWeb: { apiKey, projectId, appId, authDomain } } : {}),
      ...(webClientId ? { webClientId } : {}),
    },
  }
}
