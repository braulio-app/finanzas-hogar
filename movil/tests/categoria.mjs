import test from 'node:test'
import assert from 'node:assert/strict'
import { categoria, demo, guardarMovimiento, informe, resumen } from '../finanzas.ts'

test('Los registros previos conservan la categoría automática', () => {
  assert.equal(categoria({ nombre: '  LUZ  ' }), 'Servicios')
  assert.equal(categoria({ nombre: 'Pan' }), 'Pan')
  assert.equal(categoria({ nombre: 'Internet', categoria: '  ' }), 'Servicios')
})
test('Asignar y corregir una categoría cambia el desglose sin alterar el saldo ni la cuenta', () => {
  const nuevo = {
    nombre: 'Pan',
    categoria: 'Alimentación',
    monto: 2500,
    mes: 1,
    dia: 18,
    tipo: 'gasto',
    cuenta: 'Efectivo',
    id: 'cat1',
  }
  const inicial = guardarMovimiento(demo, nuevo)
  const modificado = guardarMovimiento(inicial, { ...nuevo, categoria: 'Otros' })
  const alimentos = (datos) =>
    informe(datos, 1, 'gasto').grupos.find((g) => g.nombre === 'Alimentación').monto
  assert.equal(alimentos(inicial), alimentos(demo) + 2500)
  assert.equal(alimentos(modificado), alimentos(demo))
  assert.equal(resumen(inicial, 1).saldo, resumen(modificado, 1).saldo)
  assert.equal(modificado.find((m) => m.id === 'cat1').cuenta, 'Efectivo')
})
