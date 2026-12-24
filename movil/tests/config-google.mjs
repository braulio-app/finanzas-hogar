import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const config = require('../app.config.js')
const env = process.env

test('Expo incluye solo configuración pública para el proyecto esperado', () => {
  const original = env.EXPO_PUBLIC_FIREBASE_API_KEY
  try {
    env.EXPO_PUBLIC_FIREBASE_API_KEY = 'AIza' + 'x'.repeat(35)
    const app = config({ config: {} })
    assert.deepEqual(Object.keys(app.extra.firebaseWeb).sort(), [
      'apiKey',
      'appId',
      'authDomain',
      'projectId',
    ])
    assert.equal(app.extra.firebaseWeb.projectId, 'finanzas-del-hogar-68764')
    assert.equal(app.android.package, 'com.braulioapp.finanzashogar')
    env.EXPO_PUBLIC_FIREBASE_API_KEY = 'incorrecta'
    assert.throws(() => config({ config: {} }), /configuración pública/)
  } finally {
    if (original === undefined) delete env.EXPO_PUBLIC_FIREBASE_API_KEY
    else env.EXPO_PUBLIC_FIREBASE_API_KEY = original
  }
})

test('Rechaza un cliente de otro proyecto', () => {
  const anterior = env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID
  try {
    env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID = '1234567890-prueba.apps.googleusercontent.com'
    assert.throws(() => config({ config: {} }), /cliente web/)
  } finally {
    if (anterior === undefined) delete env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID
    else env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID = anterior
  }
})
