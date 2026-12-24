import test from 'node:test'
import assert from 'node:assert/strict'
import {
  leerAhorro,
  mostrarAhorro,
  ocurrencia,
  registrarMes,
  resumen,
  eliminarMovimiento,
} from '../finanzas.ts'
const plantilla = {
  id: 'pl1',
  dia: 31,
  mes: 0,
  nombre: 'Internet',
  tipo: 'gasto',
  monto: 15000,
  cuenta: 'Principal',
}
test('Los ahorros no mezclan pesos y centavos ni admiten formatos ambiguos', () => {
  assert.equal(leerAhorro('12.345', 'CLP'), 12345)
  assert.equal(leerAhorro('12.345', 'USD'), null)
  assert.equal(leerAhorro('0,09', 'USD'), 9)
  assert.equal(leerAhorro('10.7', 'USD'), 1070)
  assert.equal(leerAhorro('10.7', 'CLP'), null)
  for (const m of ['CLP', 'USD']) {
    for (const v of ['-1', '', '3e3', '1,2.3', '100000000']) assert.equal(leerAhorro(v, m), null)
    assert.equal(leerAhorro('0', m), 0)
  }
  assert.equal(mostrarAhorro(123409, 'USD'), 'US$1.234,09')
  assert.equal(mostrarAhorro(123409, 'CLP'), '$123.409')
})
test('La plantilla conserva el día original tras pasar por febrero', () => {
  assert.equal(ocurrencia(plantilla, -1), null)
  assert.equal(ocurrencia(plantilla, 1).dia, 28)
  assert.equal(ocurrencia(plantilla, 2).dia, 31)
  assert.equal(ocurrencia(plantilla, 25).dia, 29)
  assert.equal(plantilla.dia, 31)
})
test('Solo se registra una vez al mes y puede volver a registrarse tras eliminarlo', () => {
  const datos = registrarMes([], plantilla, 1)
  assert.equal(registrarMes(datos, plantilla, 1), datos)
  assert.equal(registrarMes(datos, plantilla, -1), datos)
  assert.equal(resumen(registrarMes(datos, plantilla, 2), 2).saldo, -30000)
  const borrado = eliminarMovimiento(datos, datos[0].id)
  assert.deepEqual(registrarMes(borrado, plantilla, 1), datos)
  assert.equal(
    resumen(registrarMes(datos, { ...plantilla, id: 'pl2', tipo: 'ingreso' }, 1), 1).saldo,
    0,
  )
})
