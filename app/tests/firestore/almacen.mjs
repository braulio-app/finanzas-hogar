import { setTimeout as pausa } from 'node:timers/promises'
import { test, after } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { initializeApp, deleteApp } from 'firebase/app'
import {
  initializeFirestore, connectFirestoreEmulator, doc, collection, getDocsFromServer,
  getDocFromServer, setDoc, updateDoc, deleteDoc, serverTimestamp, disableNetwork, enableNetwork,
} from 'firebase/firestore'
import { almacenPrivado } from '../../src/firebase/almacen.js'

const apps = []
after(() => Promise.all(apps.map(deleteApp)))
function cuenta(uid = randomUUID()) {
  const app = initializeApp({ projectId: 'demo-finanzas-hogar' }, randomUUID())
  apps.push(app)
  const db = initializeFirestore(app, {})
  connectFirestoreEmulator(db, '127.0.0.1', 8787, uid ? {
    mockUserToken: { sub: uid, firebase: { sign_in_provider: 'google.com' } },
  } : {})
  return { db, uid, almacen: uid && almacenPrivado(db, () => uid),
    permiso: { aceptado: true, uid } }
}

const mes = '2024-02'
const copia = {
  tipo: 'finanzas-hogar-respaldo', version: 1,
  datos: {
    saldoInicialBase: 500, meses: [mes], metasPorMes: { __legacy__: 10 },
    limitesPorMes: { __legacy__: { Agua: 80 } },
    movimientos: [
      { id: 1710000000000.25, fecha: '2024-02-29', tipo: 'gasto', categoria: 'Agua', monto: 20, nombre: 'Ejemplo' },
      { id: 1710000000001, fecha: '2024-02-08', tipo: 'ingreso', categoria: 'Venta', monto: 70, nombre: 'Prueba' },
    ],
  },
}
const denegado = p => assert.rejects(p, { code: 'permission-denied' })
const movimientos = ({ db, uid }) => getDocsFromServer(collection(db, 'usuarios', uid, 'movimientos'))

test('privacidad del saldo y plan mensual frente a otra cuenta y sin sesión', async () => {
  const a = cuenta()
  await a.almacen.importar(copia, a.permiso)
  for (const { db } of [cuenta(), cuenta(null)]) {
    for (const ruta of ['configuracion/financiera', 'meses/' + mes]) {
      const ref = doc(db, 'usuarios/' + a.uid + '/' + ruta)
      await denegado(getDocFromServer(ref))
      await denegado(updateDoc(ref, { version: 2, actualizado: serverTimestamp() }))
      await denegado(deleteDoc(ref))
    }
    await denegado(getDocsFromServer(collection(db, 'usuarios', a.uid, 'meses')))
  }
})

test('las reglas rechazan campos inesperados y cantidades inválidas incluso sin el módulo', async () => {
  const { db, uid } = cuenta()
  const meta = { version: 1, actualizado: serverTimestamp(), meta: 0, limites: {} }
  const base = 'usuarios/' + uid
  for (const cambio of [{ meta: -1 }, { limites: { Agua: 1.3 } }, { limites: { desconocida: 1 } }, { extra: 1 }]) {
    await denegado(setDoc(doc(db, base + '/meses/' + mes), { ...meta, ...cambio }))
  }
  await denegado(setDoc(doc(db, base + '/meses/2024-13'), meta))
  await denegado(setDoc(doc(db, base + '/configuracion/financiera'), {
    version: 1, actualizado: serverTimestamp(), saldoInicialBase: -1, moneda: 'CLP',
  }))
})

test('actualizaciones privadas con versión y rechazo de sesión cambiada', async () => {
  const { db, uid, almacen } = cuenta()
  let actual = uid
  const otro = almacenPrivado(db, () => actual)
  await almacen.guardarSaldo(100, 0)
  await almacen.guardarMes(mes, 50, { Salud: 25 }, 0)
  await almacen.guardarMes(mes, 0, {}, 1)
  await almacen.guardarSaldo(200, 1)
  await assert.rejects(otro.guardarSaldo(0, 1), /Conflicto/)
  assert.deepEqual(await otro.leerSaldo(), { saldoInicialBase: 200, version: 2 })
  assert.deepEqual(await otro.leerMes(mes), { meta: 0, limites: {}, version: 2 })
  actual = 'otra'
  await assert.rejects(otro.leerSaldo(), /sesión/)
})

test('sin consentimiento específico, fechas imposibles o ID repetido no se escribe nada', async () => {
  const a = cuenta()
  for (const permiso of [undefined, { uid: a.uid, aceptado: false }, cuenta().permiso]) {
    await assert.rejects(a.almacen.importar(copia, permiso))
  }
  for (const cambio of [{ fecha: '2024-02-30' }, { id: 1710000000001 }, { monto: 2.2 }]) {
    const mala = structuredClone(copia)
    Object.assign(mala.datos.movimientos[0], cambio)
    await assert.rejects(a.almacen.importar(mala, a.permiso))
  }
  assert.equal(await a.almacen.leerSaldo(), null)
  assert.equal((await movimientos(a)).size, 0)
})

test('dos importaciones concurrentes conservan totales, metas heredadas y límites', async () => {
  const a = cuenta()
  const otro = cuenta(a.uid)
  const resultados = await Promise.all([a, otro].map(c => c.almacen.importar(copia, c.permiso)))
  assert.deepEqual(resultados.map(r => r.creados).sort(), [0, 4])
  assert.deepEqual(await a.almacen.leerMes(mes), { meta: 10, limites: { Agua: 80 }, version: 1 })
  const filas = await movimientos(a)
  assert.equal(filas.size, 2)
  let total = (await a.almacen.leerSaldo()).saldoInicialBase
  for (const fila of filas.docs) {
    const { tipo, monto } = fila.data()
    total += tipo === 'gasto' ? -monto : monto
  }
  assert.equal(total, 550)
})

test('si ya existe saldo no se escribe parcialmente ni se reemplaza', async () => {
  const a = cuenta()
  await a.almacen.guardarSaldo(900, 0)
  await assert.rejects(a.almacen.importar(copia, a.permiso), /previos/)
  assert.equal((await a.almacen.leerSaldo()).saldoInicialBase, 900)
  assert.equal(await a.almacen.leerMes(mes), null)
})

test('corte después de confirmar en servidor y reintento sin duplicados', async () => {
  const a = cuenta()
  await a.almacen.importar(copia, a.permiso)
  await disableNetwork(a.db)
  try {
    await assert.rejects(a.almacen.leerSaldo(), { code: 'unavailable' })
  } finally {
    await enableNetwork(a.db)
  }
  assert.deepEqual(await a.almacen.importar(copia, a.permiso), { creados: 0, verificados: 4 })
  assert.equal((await movimientos(a)).size, 2)
})

test('dos operaciones iguales con ID distinto se remiten a revisión', async () => {
  const a = cuenta()
  const repetida = structuredClone(copia)
  repetida.datos.movimientos.push({ ...repetida.datos.movimientos[0], id: 999 })
  await assert.rejects(a.almacen.importar(repetida, a.permiso), /duplicados/)
  assert.equal(await a.almacen.leerSaldo(), null)
})

test('una colección previa sin saldo bloquea la importación', async () => {
  const a = cuenta()
  await a.almacen.guardarMes('2023-01', 10, {}, 0)
  await assert.rejects(a.almacen.importar(copia, a.permiso), /previos/)
  assert.equal((await movimientos(a)).size, 0)
})

test('historial grande, reintento y verificación con un segundo cliente', async () => {
  const a = cuenta()
  const grande = structuredClone(copia)
  grande.datos.movimientos = Array.from({ length: 1499 }, (_, i) => ({
    ...copia.datos.movimientos[0], id: 1000 + i, monto: 1 + i,
  }))
  assert.deepEqual(await a.almacen.importar(grande, a.permiso), { creados: 1501, verificados: 1501 })
  const otro = cuenta(a.uid)
  assert.equal((await otro.almacen.importar(grande, otro.permiso)).creados, 0)
  assert.equal((await movimientos(otro)).size, 1499)
})

test('no carga copias que superen el límite o desborden un saldo mensual', async () => {
  const a = cuenta()
  const enorme = structuredClone(copia)
  enorme.datos.movimientos = Array(1500).fill(copia.datos.movimientos[0])
  await assert.rejects(a.almacen.importar(enorme, a.permiso))
  const desborde = structuredClone(copia)
  desborde.datos.saldoInicialBase = Number.MAX_SAFE_INTEGER
  await assert.rejects(a.almacen.importar(desborde, a.permiso), /precisión/)
  assert.equal(await a.almacen.leerSaldo(), null)
})

const gasto = copia.datos.movimientos[0]
function observar(t, cliente) {
  let sesion = cliente.uid
  let cambiar
  let vista
  const almacen = almacenPrivado(cliente.db, () => sesion)
  const cerrar = almacen.sincronizar(fn => {
    cambiar = fn
    return () => { cambiar = null }
  }, datos => { vista = datos })
  t.after(cerrar)
  return {
    almacen, vista: () => vista,
    cambiar(uid) { sesion = uid; cambiar?.(uid) },
    async esperar(estado, validar = () => true) {
      for (let i = 0; i < 200; i++) {
        if (vista.estado === estado && validar(vista)) return vista
        if (vista.estado === 'error') break
        await pausa(40)
      }
      assert.fail('Se esperaba ' + estado + ', último estado ' + vista.estado)
    },
  }
}

test('sincroniza dos dispositivos, reintentos, edición, papelera y restauración', async t => {
  const a = cuenta()
  const b = observar(t, cuenta(a.uid))
  const id = randomUUID()
  await b.esperar('sin-inicializar')
  await assert.rejects(a.almacen.guardarMovimiento(id, gasto, 0), /saldo inicial/)
  await a.almacen.guardarSaldo(100, 0)
  await b.esperar('listo')
  assert.deepEqual(await Promise.all([a, b].map(c =>
    c.almacen.guardarMovimiento(id, gasto, 0))), [1, 1])
  const inicial = await b.esperar('listo', v => v.movimientos.length === 1)
  assert.equal(inicial.resumen[mes].saldoFinal, 80)
  assert.equal(inicial.presupuestos[mes].meta, 0)
  await a.almacen.guardarMes(mes, 30, { Agua: 40 }, 1)
  await a.almacen.guardarSaldo(110, 1)
  await b.esperar('listo', v => v.presupuestos[mes].meta === 30 && v.saldoInicialBase === 110)
  const editado = { ...gasto, monto: 25 }
  await a.almacen.guardarMovimiento(id, editado, 1)
  await assert.rejects(b.almacen.guardarMovimiento(id, gasto, 1), /Conflicto/)
  await b.esperar('listo', v => v.resumen[mes].saldoFinal === 85)
  await a.almacen.guardarMovimiento(id, { ...editado, eliminado: true }, 2)
  const borrado = await b.esperar('listo', v => v.eliminados.length === 1)
  assert.equal(borrado.resumen[mes].saldoFinal, 110)
  await a.almacen.guardarMovimiento(id, editado, 3)
  await b.esperar('listo', v => v.movimientos[0]?.version === 4)
  assert.equal((await movimientos(a)).size, 1)
})

test('sincronización tras perder conexión sin publicar caché ni duplicar', async t => {
  const a = cuenta()
  const segundo = cuenta(a.uid)
  await a.almacen.importar(copia, a.permiso)
  const b = observar(t, segundo)
  await b.esperar('listo', v => v.movimientos.length === 2)
  await disableNetwork(segundo.db)
  assert.deepEqual(await b.esperar('sin-confirmar'), { estado: 'sin-confirmar' })
  const id = randomUUID()
  try {
    await assert.rejects(b.almacen.guardarMovimiento(id, gasto, 0), { code: 'unavailable' })
    await a.almacen.guardarMovimiento(id, gasto, 0)
  } finally {
    await enableNetwork(segundo.db)
  }
  await b.esperar('listo', v => v.movimientos.length === 3)
  assert.equal(await b.almacen.guardarMovimiento(id, gasto, 0), 1)
  assert.equal((await movimientos(a)).size, 3)
})

test('sincronización aislada por cuenta y cierre definitivo de la sesión anterior', async t => {
  const a = cuenta()
  const b = cuenta()
  const id = randomUUID()
  for (const [cliente, monto] of [[a, 10], [b, 40]]) {
    await cliente.almacen.guardarSaldo(100, 0)
    await cliente.almacen.guardarMovimiento(id, { ...gasto, monto }, 0)
  }
  const primera = observar(t, a)
  const segunda = observar(t, b)
  assert.equal((await primera.esperar('listo')).resumen[mes].saldoFinal, 90)
  assert.equal((await segunda.esperar('listo')).resumen[mes].saldoFinal, 60)
  const intruso = observar(t, { db: b.db, uid: a.uid })
  assert.deepEqual(await intruso.esperar('error'), { estado: 'error' })
  primera.cambiar(null)
  assert.deepEqual(primera.vista(), { estado: 'cerrado' })
  primera.cambiar(a.uid)
  await assert.rejects(primera.almacen.guardarMovimiento(id, gasto, 1), /sesión/)
  await a.almacen.guardarSaldo(200, 1)
  assert.deepEqual(primera.vista(), { estado: 'cerrado' })
})

test('dos ediciones simultáneas en otro mes conservan una versión y avisan del conflicto', async t => {
  const a = cuenta()
  const b = cuenta(a.uid)
  const lector = observar(t, b)
  const id = randomUUID()
  await a.almacen.guardarSaldo(100, 0)
  await a.almacen.guardarMovimiento(id, gasto, 0)
  await lector.esperar('listo', v => v.movimientos.length === 1)
  const resultados = await Promise.allSettled([a, b].map(({ almacen }, i) =>
    almacen.guardarMovimiento(id, { ...gasto, fecha: '2024-03-01', monto: 30 + i }, 1)))
  const ganador = resultados.findIndex(r => r.status === 'fulfilled')
  assert.notEqual(ganador, -1)
  assert.match(resultados[1 - ganador].reason.message, /Conflicto/)
  const final = await lector.esperar('listo', v => v.movimientos[0]?.version === 2)
  assert.equal(final.resumen[mes].gastos, 0)
  assert.equal(final.resumen['2024-03'].saldoFinal, 70 - ganador)
  assert.equal((await movimientos(a)).size, 1)
})
