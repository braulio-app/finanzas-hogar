import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { deleteApp } from 'firebase/app'
import { doc, getDocFromServer, getFirestore, runTransaction } from 'firebase/firestore'
import { crearEmuladores } from '../../src/firebase/emuladores.js'
import { ejemplo, memoriaConfirmada } from '../../src/demostracion.js'
import { resumenMensual } from '../../src/resumenMensual.js'

test('Auth entrega el UID a Firestore y el cierre invalida el acceso anterior', { timeout: 20000 }, async t => {
  const { app, simularGoogle, cerrar, vincular } = crearEmuladores()
  t.after(() => deleteApp(app))
  const identidad = randomUUID()
  assert.throws(() => vincular(identidad, () => {}), /sesión/)
  const uid = await simularGoogle(identidad)
  assert.throws(() => vincular(randomUUID(), () => {}), /sesión/)
  let vista
  const enlace = vincular(uid, datos => { vista = datos })
  const ref = doc(getFirestore(app), 'usuarios', uid, 'configuracion', 'financiera')
  await enlace.almacen.guardarSaldo(10000, 0)
  await t.waitFor(() => assert.equal(vista?.estado, 'listo'), { timeout: 5000 })
  assert.equal(vista.saldoInicialBase, 10000)
  await cerrar()
  await t.waitFor(() => assert.ok(vista.estado === 'cerrado'))
  assert.deepEqual(vista, { estado: 'cerrado' })
  await assert.rejects(getDocFromServer(ref), { code: 'permission-denied' })
  const otra = await simularGoogle(randomUUID())
  assert.notEqual(otra, uid)
  await assert.rejects(getDocFromServer(ref), { code: 'permission-denied' })
  const segunda = vincular(otra, datos => { vista = datos })
  await t.waitFor(() => assert.ok(vista.estado === 'sin-inicializar'))
  segunda.detener()
  await cerrar()
  assert.equal(await simularGoogle(identidad), uid)
  await assert.rejects(enlace.almacen.guardarSaldo(0, 1), /sesión/)
  const regreso = vincular(uid, datos => { vista = datos })
  await t.waitFor(() => assert.equal(vista?.estado, 'listo'), { timeout: 5000 })
  assert.equal(vista.saldoInicialBase, 10000)
  assert.deepEqual(await regreso.almacen.leerSaldo(), { saldoInicialBase: 10000, version: 1 })
  const confirmado = await runTransaction(getFirestore(app), tx => tx.get(ref))
  assert.equal(confirmado.data().saldoInicialBase, 10000)
  await cerrar()
})

test('migración consentida conserva saldos, presupuesto y copia al repetir y cambiar de cuenta', { timeout: 20000 }, async t => {
  const { app, simularGoogle, cerrar, vincular } = crearEmuladores()
  t.after(() => deleteApp(app))
  const uid = await simularGoogle(randomUUID())
  const copia = ejemplo(new Date(2026, 0, 1))
  const mes = copia.datos.meses[0]
  copia.datos.metasPorMes[mes] = 3000
  copia.datos.limitesPorMes[mes] = { Agua: 15000 }
  const original = structuredClone(copia)
  let vista
  const { almacen } = vincular(uid, datos => { vista = datos })
  await t.waitFor(() => assert.equal(vista?.estado, 'sin-inicializar'))
  assert.throws(() => memoriaConfirmada(vista))
  await assert.rejects(almacen.importar(copia, { uid, aceptado: false }))
  assert.equal(await almacen.leerSaldo(), null)
  const permiso = { uid, aceptado: true }
  assert.deepEqual(await almacen.importar(copia, permiso), { creados: 4, verificados: 4 })
  assert.deepEqual(await almacen.importar(copia, permiso), { creados: 0, verificados: 4 })
  await t.waitFor(() => assert.equal(vista?.estado, 'listo'))
  const panel = memoriaConfirmada(vista)
  const leer = clave => JSON.parse(panel.getItem(clave))
  assert.equal(leer('movimientos').length, 2)
  assert.equal(leer('finanzas_metas_por_mes')[mes], 3000)
  assert.equal(leer('finanzas_limites_por_mes')[mes].Agua, 15000)
  const resumen = resumenMensual(leer('finanzas_meses'), leer('movimientos'), leer('finanzas_saldo_inicial'), true)
  assert.deepEqual(resumen, vista.resumen)
  assert.equal(resumen[mes].saldoFinal, 48000)
  assert.deepEqual(copia, original)
  await cerrar()
  await t.waitFor(() => assert.equal(vista.estado, 'cerrado'))
  assert.throws(() => memoriaConfirmada(vista))
  const otro = await simularGoogle(randomUUID())
  const segunda = vincular(otro, datos => { vista = datos })
  await assert.rejects(segunda.almacen.importar(copia, permiso))
  assert.equal(await segunda.almacen.leerSaldo(), null)
  await cerrar()
})

test('dos sesiones de la misma identidad conservan el saldo al editar, eliminar y restaurar', { timeout: 30000 }, async t => {
  const identidad = randomUUID()
  async function abrir() {
    const entorno = crearEmuladores()
    t.after(() => deleteApp(entorno.app))
    const uid = await entorno.simularGoogle(identidad)
    let vista
    const enlace = entorno.vincular(uid, cambio => { vista = cambio })
    t.after(enlace.detener)
    return {
      uid, almacen: enlace.almacen,
      async esperarSaldo(total) {
        await t.waitFor(() => assert.equal(vista?.resumen?.['2026-01']?.saldoFinal, total))
        return JSON.parse(memoriaConfirmada(vista).getItem('movimientos'))
      },
    }
  }

  const a = await abrir()
  await a.almacen.importar(ejemplo(new Date(2026, 0, 1)), { uid: a.uid, aceptado: true })
  const b = await abrir()
  assert.equal(a.uid, b.uid)
  await b.esperarSaldo(48000)
  const id = randomUUID()
  const gasto = { tipo: 'gasto', categoria: 'Luz', nombre: 'Luz de ejemplo', monto: 2000, fecha: '2026-01-10' }
  await a.almacen.guardarMovimiento(id, gasto, 0)
  const anterior = (await b.esperarSaldo(46000)).find(m => m.id === id)
  await a.almacen.guardarMovimiento(id, { ...gasto, monto: 3000 }, 1)
  const editado = (await b.esperarSaldo(45000)).find(m => m.id === id)
  await assert.rejects(b.almacen.guardarMovimiento(id, { ...anterior, monto: 4000 }, anterior.version), /Conflicto/)
  await b.almacen.guardarMovimiento(id, { ...editado, eliminado: true }, editado.version)
  assert.equal((await a.esperarSaldo(48000)).length, 2)
  await a.almacen.guardarMovimiento(id, { ...editado, eliminado: false }, 3)
  assert.equal((await b.esperarSaldo(45000)).length, 3)
  await b.almacen.guardarMovimiento(randomUUID(), {
    tipo: 'ingreso', categoria: 'Sueldo', nombre: 'Sueldo de ejemplo', monto: 5000, fecha: '2026-01-11',
  }, 0)
  assert.equal((await a.esperarSaldo(50000)).length, 4)
})

test('el presupuesto se sincroniza por mes y cuenta sin afectar el saldo ni los gastos', { timeout: 30000 }, async t => {
  const identidad = randomUUID()
  async function abrir(sub) {
    const entorno = crearEmuladores()
    t.after(() => deleteApp(entorno.app))
    const uid = await entorno.simularGoogle(sub)
    let vista
    const enlace = entorno.vincular(uid, cambio => { vista = cambio })
    t.after(enlace.detener)
    return {
      uid, almacen: enlace.almacen,
      async enero(version) {
        await t.waitFor(() => assert.equal(vista?.presupuestos?.['2026-01']?.version, version))
        return vista
      },
    }
  }
  const a = await abrir(identidad)
  await a.almacen.importar(ejemplo(new Date(2026, 0, 1)), { uid: a.uid, aceptado: true })
  const b = await abrir(identidad)
  const anterior = await b.enero(1)
  const limites = { Agua: 10000, Luz: 5000 }
  await a.almacen.guardarMes('2026-01', 40000, limites, 1)
  const recibido = await b.enero(2)
  assert.deepEqual(recibido.presupuestos['2026-01'], { meta: 40000, limites, version: 2 })
  await assert.rejects(b.almacen.guardarMes('2026-01', 0, { Agua: 8000 }, 1), /Conflicto/)
  await b.almacen.guardarMes('2026-01', 0, { Luz: 5000 }, 2)
  const final = await a.enero(3)
  assert.deepEqual(final.presupuestos['2026-01'], { meta: 0, limites: { Luz: 5000 }, version: 3 })
  assert.deepEqual(final.resumen, anterior.resumen)
  assert.deepEqual(final.movimientos, anterior.movimientos)
  assert.equal(await a.almacen.leerMes('2026-02'), null)
  const otra = await abrir(randomUUID())
  assert.equal(await otra.almacen.leerMes('2026-01'), null)
})

test('arrastra el déficit de diciembre, conserva enero vacío y recalcula febrero tras editar diciembre', { timeout: 30000 }, async t => {
  const identidad = randomUUID()
  const a = crearEmuladores()
  const b = crearEmuladores()
  t.after(() => Promise.all([deleteApp(a.app), deleteApp(b.app)]))
  const uid = await a.simularGoogle(identidad)
  assert.equal(await b.simularGoogle(identidad), uid)
  const origen = a.vincular(uid, () => {})
  const cliente = origen.almacen
  await cliente.importar(ejemplo(new Date(2025, 11, 1)), { uid, aceptado: true })
  await cliente.guardarMes('2026-01', 2000, { Agua: 3000 }, 0)
  await cliente.guardarMes('2026-02', 0, {}, 0)
  let vista
  const receptor = b.vincular(uid, datos => { vista = datos })
  t.after(origen.detener)
  t.after(receptor.detener)
  const cierre = total => t.waitFor(() => assert.equal(vista?.resumen?.['2026-02']?.saldoFinal, total))
  await cierre(48000)
  const id = randomUUID()
  const gasto = { fecha: '2025-12-31', monto: 60000, nombre: 'Ejemplo', categoria: 'Luz', tipo: 'gasto' }
  await cliente.guardarMovimiento(id, gasto, 0)
  await cierre(-12000)
  assert.equal(vista.resumen['2026-01'].saldoInicial, -12000)
  assert.equal(vista.resumen['2026-01'].gastos, 0)
  await cliente.guardarMovimiento(id, { ...gasto, monto: 43000 }, 1)
  await cierre(5000)
  assert.equal(vista.resumen['2026-02'].saldoInicial, 5000)
  assert.deepEqual(vista.presupuestos['2026-01'], { meta: 2000, limites: { Agua: 3000 }, version: 1 })
  assert.deepEqual(vista.presupuestos['2026-02'].limites, {})
})
