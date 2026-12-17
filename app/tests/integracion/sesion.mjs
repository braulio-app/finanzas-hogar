import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { deleteApp } from 'firebase/app'
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore'
import { crearEmuladores } from '../../src/firebase/emuladores.js'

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
