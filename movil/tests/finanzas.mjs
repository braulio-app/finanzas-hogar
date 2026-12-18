import test from 'node:test'
import assert from 'node:assert/strict'
import { resumen, pesos, ejemplo } from '../finanzas.ts'

test('El saldo de la maqueta incluye el arriendo del día 3', () => {
  const { saldo, ingresos, gastos, lista } = resumen(ejemplo, 0)
  assert.deepEqual([saldo, ingresos, gastos], [480000, 850000, 370000])
  assert.deepEqual(lista.slice(0, 3).map(m => m.nombre), ['Supermercado', 'Transporte', 'Sueldo'])
})
test('El mes siguiente conserva el saldo sin duplicar ingresos', () => {
  const filas = [...ejemplo, { ...ejemplo[0], mes: 1 }]
  assert.equal(resumen(filas, 0).saldo, 480000)
  assert.equal(resumen(filas, 1).saldo, 437500)
  assert.equal(resumen(filas, 1).ingresos, 0)
})
test('Formato en pesos', () => {
  assert.equal(pesos(-42500), '−$42.500')
  assert.equal(pesos(0), '$0')
})
test('Rechaza montos inválidos', () => {
  for (const monto of [0, -1, NaN, Infinity, 0.5])
    assert.throws(() => resumen([{ ...ejemplo[0], monto }], 0), /inválido/)
})
test('Rechaza totales que pierden precisión', () => {
  assert.throws(() => resumen([...ejemplo, { ...ejemplo[0], monto: Number.MAX_SAFE_INTEGER }], 0), /rango/)
})
