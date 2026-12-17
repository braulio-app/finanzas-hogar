import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { deleteApp } from 'firebase/app'
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore'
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
  await t.waitFor(() => assert.ok(vista?.estado === 'listo'))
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
  assert.equal((await getDocFromServer(ref)).data().saldoInicialBase, 10000)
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
