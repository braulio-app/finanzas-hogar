import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { initializeApp, deleteApp } from 'firebase/app'
import {
  initializeFirestore, connectFirestoreEmulator, collection, doc, setDoc, updateDoc,
  getDocFromServer, getDocsFromServer, deleteDoc, onSnapshot, serverTimestamp, Timestamp, setLogLevel,
} from 'firebase/firestore'

const apps = []
setLogLevel('silent')
function cliente(uid, proveedor = 'google.com') {
  const app = initializeApp({ projectId: 'demo-finanzas-hogar' }, randomUUID())
  apps.push(app)
  const db = initializeFirestore(app, {})
  const opciones = uid ? { mockUserToken: { sub: uid, firebase: { sign_in_provider: proveedor } } } : {}
  connectFirestoreEmulator(db, '127.0.0.1', 8787, opciones)
  return db
}
after(() => Promise.all(apps.map(app => deleteApp(app))))

const uid = randomUUID()
const a = cliente(uid)
const segundo = cliente(uid)
const b = cliente('otra-cuenta')
const ruta = 'usuarios/' + uid + '/movimientos'
const referencia = (db = a, id = randomUUID()) => doc(db, ruta, id)
const prohibido = operacion => assert.rejects(operacion, { code: 'permission-denied' })
const gasto = {
  nombre: 'Ejemplo', monto: 3500, moneda: 'CLP', tipo: 'gasto',
  categoria: 'Agua', metodoPago: 'Débito', etiquetaPago: '',
  fecha: Timestamp.fromMillis(Date.UTC(2024, 1, 29)), eliminado: false,
  creado: serverTimestamp(), actualizado: serverTimestamp(), version: 1,
}
const cambio = { version: 2, actualizado: serverTimestamp() }

test('dos dispositivos leen el mismo movimiento y un reintento no lo sustituye', async () => {
  const ref = referencia()
  await setDoc(ref, gasto)
  await prohibido(setDoc(ref, gasto))
  const copia = await getDocFromServer(referencia(segundo, ref.id))
  assert.equal(copia.data().monto, gasto.monto)
  assert.equal((await getDocsFromServer(collection(a, ruta))).size, 1)
})

test('ingreso sin campos de pago', async () => {
  const ingreso = { ...gasto, tipo: 'ingreso', categoria: 'Sueldo' }
  await prohibido(setDoc(referencia(), ingreso))
  delete ingreso.metodoPago
  delete ingreso.etiquetaPago
  await setDoc(referencia(), ingreso)
})

for (const [nombre, db] of [['otra cuenta', b], ['sin sesión', cliente()], ['otro proveedor', cliente(uid, 'password')]]) {
  test(nombre + ' no puede leer, listar, crear, modificar ni borrar', async () => {
    const ref = referencia()
    await setDoc(ref, gasto)
    const ajeno = referencia(db, ref.id)
    await prohibido(getDocFromServer(ajeno))
    await prohibido(getDocsFromServer(collection(db, ruta)))
    await prohibido(setDoc(referencia(db), gasto))
    await prohibido(updateDoc(ajeno, { ...cambio, monto: 1 }))
    await prohibido(deleteDoc(ajeno))
  })
}

test('rechaza campos inválidos, datos adicionales y rutas no habilitadas', async () => {
  for (const datos of [
    { monto: 0 }, { monto: -1 }, { monto: 1.25 }, { monto: '5' }, { moneda: 'USD' },
    { nombre: '   ' }, { categoria: 'Sueldo' }, { tipo: 'deuda' }, { fecha: '2025-02-30' },
    { fecha: Timestamp.fromMillis(123) }, { version: 2 }, { eliminado: true },
    { etiquetaPago: '1234 5678 9012' }, { foto: 'ejemplo' }, { uid: 'otro' },
    { creado: gasto.fecha }, { actualizado: gasto.fecha }, { metodoPago: 'desconocido' },
  ]) await prohibido(setDoc(referencia(), { ...gasto, ...datos }))
  await prohibido(setDoc(referencia(a, 'corto'), gasto))
  await prohibido(setDoc(doc(a, 'usuarios', uid), gasto))
  await prohibido(getDocsFromServer(collection(a, 'usuarios')))
})

test('solo una edición concurrente de la misma versión puede confirmarse', async () => {
  const ref = referencia()
  await setDoc(ref, gasto)
  const resultados = await Promise.allSettled([a, segundo].map((db, i) =>
    updateDoc(referencia(db, ref.id), { ...cambio, monto: 100 + i })))
  assert.equal(resultados.filter(r => r.status === 'fulfilled').length, 1)
  assert.equal(resultados.find(r => r.status === 'rejected').reason.code, 'permission-denied')
  assert.equal((await getDocFromServer(ref)).data().version, 2)
})

test('el borrado es reversible y conserva los importes', async () => {
  const ref = referencia()
  await setDoc(ref, gasto)
  await prohibido(deleteDoc(ref))
  await prohibido(updateDoc(ref, { ...cambio, eliminado: true, monto: 1 }))
  await updateDoc(ref, { ...cambio, eliminado: true })
  await updateDoc(ref, { ...cambio, version: 3, eliminado: false })
  assert.equal((await getDocFromServer(ref)).data().monto, gasto.monto)
})

test('el segundo dispositivo recibe la modificación en tiempo real', async () => {
  const ref = referencia()
  await setDoc(ref, gasto)
  const { promise, resolve, reject } = Promise.withResolvers()
  const parar = onSnapshot(referencia(segundo, ref.id), snapshot => {
    if (snapshot.data()?.version === 2) resolve(snapshot.data().monto)
  }, reject)
  const limite = setTimeout(() => reject(new Error('Sin confirmación remota')), 5000)
  try {
    await updateDoc(ref, { ...cambio, monto: 4200 })
    assert.equal(await promise, 4200)
  } finally {
    clearTimeout(limite)
    parar()
  }
})
