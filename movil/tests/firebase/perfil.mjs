import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { initializeApp, deleteApp } from 'firebase/app'
import {
  connectFirestoreEmulator,
  doc,
  getDocFromServer,
  getDocsFromServer,
  collection,
  setDoc,
  deleteDoc,
  initializeFirestore,
  setLogLevel,
} from 'firebase/firestore'
import { codigos } from '../../finanzas.ts'

setLogLevel('silent')
const apps = []
function cliente(uid, proveedor = 'google.com') {
  const app = initializeApp({ projectId: 'demo-hogar-movil' }, randomUUID())
  apps.push(app)
  const db = initializeFirestore(app, {})
  connectFirestoreEmulator(
    db,
    '127.0.0.1',
    8788,
    uid ? { mockUserToken: { sub: uid, firebase: { sign_in_provider: proveedor } } } : {},
  )
  return db
}
after(() => Promise.all(apps.map((app) => deleteApp(app))))
const uid = randomUUID()
const a = cliente(uid)
const ruta = (db) => doc(db, 'usuarios', uid, 'configuracion', 'movil')
const denegado = (p) => assert.rejects(p, { code: 'permission-denied' })
test('Una sesión nueva de la misma cuenta puede recuperar su moneda', async () => {
  assert.equal((await getDocFromServer(ruta(a))).exists(), false)
  for (const moneda of codigos) await setDoc(ruta(a), { moneda })
  await setDoc(ruta(a), { moneda: 'CUP' })
  assert.deepEqual((await getDocFromServer(ruta(cliente(uid)))).data(), { moneda: 'CUP' })
})
test('Bloquea acceso cruzado, sesión anónima, proveedor incorrecto y enumeración', async () => {
  for (const db of [cliente(randomUUID()), cliente(null), cliente(uid, 'password')]) {
    await denegado(getDocFromServer(ruta(db)))
    await denegado(setDoc(ruta(db), { moneda: 'UYU' }))
  }
  await denegado(getDocsFromServer(collection(a, 'usuarios', uid, 'configuracion')))
})
test('Solo se permite la moneda válida, sin privilegios ni borrado', async () => {
  for (const datos of [{}, { moneda: 12 }, { moneda: 'XYZ' }, { moneda: 'CLP', premium: true }])
    await denegado(setDoc(ruta(a), datos))
  await denegado(deleteDoc(ruta(a)))
  await denegado(setDoc(doc(a, 'usuarios', uid, 'movimientos', 'uno'), { monto: 1 }))
})
