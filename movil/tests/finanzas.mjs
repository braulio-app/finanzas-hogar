import test from 'node:test'
import assert from 'node:assert/strict'
import { resumen, pesos, ejemplo } from '../finanzas.ts'

test('El saldo de la maqueta incluye el arriendo del día 3', () => {
  const { saldo, ingresos, gastos, lista } = resumen(ejemplo, 0)
  assert.deepEqual([saldo, ingresos, gastos], [480000, 850000, 370000])
  assert.deepEqual(
    lista.slice(0, 3).map((m) => m.nombre),
    ['Supermercado', 'Transporte', 'Sueldo'],
  )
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
  assert.throws(
    () =>
      resumen(
        [...ejemplo, { ...ejemplo[0], monto: Number.MAX_SAFE_INTEGER }],
        0,
      ),
    /rango/,
  )
})

import { periodo, diasDelMes, demo, cifra } from '../finanzas.ts'

test('Calendario de lunes a domingo y años bisiestos', () => {
  assert.equal(periodo(1).desfase, 6)
  assert.equal(periodo(1).dias, 28)
  assert.equal(periodo(25).dias, 29)
  assert.equal(periodo(-1).titulo, 'Diciembre 2025')
  assert.equal(periodo(12).titulo, 'Enero 2027')
})
test('El 18 separa importes, suma los gastos y no mezcla meses', () => {
  const d = diasDelMes(demo, 1)[17]
  assert.deepEqual(
    [d.ingresos, d.gastos, d.saldo, d.lista.length],
    [50000, 36000, 14000, 3],
  )
  assert.equal(diasDelMes(demo, 2)[17].saldo, -5200)
  assert.equal(diasDelMes(demo, 1)[0].saldo, 0)
})
test('Totales y registros en la fecha elegida', () => {
  const filas = [
    ...demo,
    { ...demo[0], dia: 18, mes: 1, monto: 4000, id: 'nuevo' },
  ]
  const dias = diasDelMes(filas, 1)
  const mes = resumen(filas, 1)
  assert.equal(dias[17].saldo, 10000)
  assert.equal(
    dias.reduce((s, d) => s + d.saldo, 0),
    mes.saldo - mes.inicial,
  )
  assert.equal(mes.gastos, 374000)
  assert.throws(() => diasDelMes([{ ...filas.at(-1), dia: 29 }], 1), /inválido/)
})
test('Las abreviaciones solo afectan la vista compacta', () => {
  assert.equal(cifra(32500), '32.500')
  assert.equal(cifra(800000), '800k')
  assert.equal(cifra(1250000), '1,2M')
  assert.equal(pesos(1250000), '$1.250.000')
})
