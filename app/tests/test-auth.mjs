import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'
import { configuracionWeb, obtenerAplicacion } from '../src/firebase/config.js'
import { crearSesion } from '../src/firebase/auth.js'

const entorno = parseEnv(readFileSync(new URL('../.env.example', import.meta.url), 'utf8'))
entorno.VITE_FIREBASE_API_KEY = 'AIza' + 'x'.repeat(35)

test('rechaza campos ausentes o alterados antes de inicializar', () => {
  for (const campo of Object.keys(entorno)) {
    for (const valor of ['', undefined, 'otro']) {
      assert.throws(() => configuracionWeb({ ...entorno, [campo]: valor }), /configuración/)
    }
  }
})

test('reutiliza la aplicación y descarta variables ajenas', () => {
  assert.equal(obtenerAplicacion(entorno), obtenerAplicacion(entorno))
  assert.deepEqual(configuracionWeb({ ...entorno, PRIVADO: 'ignorar' }), configuracionWeb(entorno))
})

test('sesión inicial vacía, exclusión de operaciones simultáneas y cierre', async () => {
  const sesion = crearSesion(entorno)
  const otra = crearSesion(entorno)
  let cancelar
  const inicial = await new Promise(resolve => { cancelar = sesion.observar(resolve) })
  assert.equal(inicial, null)
  cancelar()
  const cierre = sesion.cerrar()
  await assert.rejects(otra.iniciarConGoogle(), /en proceso/)
  await cierre
  await otra.cerrar()
})
