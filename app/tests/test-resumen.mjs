import test from 'node:test'
import assert from 'node:assert/strict'
import { resumenMensual } from '../src/resumenMensual.js'

const meses = ['2023-12', '2024-01', '2024-02']
const filas = [
  { fecha: '2024-02-29', tipo: 'ingreso', monto: 150 },
  { fecha: '2023-12-31', tipo: 'gasto', monto: 80 },
  { fecha: '2024-02-01', tipo: 'gasto', monto: 40 },
  { fecha: '2024-02-02', tipo: 'ingreso', monto: 999, eliminado: true },
]

test('arrastra déficit de diciembre a febrero pasando por un mes vacío', () => {
  const resumen = resumenMensual(meses, filas, 30, true)
  assert.equal(resumen['2023-12'].saldoFinal, -50)
  assert.equal(resumen['2024-01'].saldoFinal, -50)
  assert.deepEqual(resumen['2024-02'], {
    saldoInicial: -50, ingresos: 150, gastos: 40, diferencia: 110, saldoFinal: 60,
  })
})

test('recalcula todos los meses al cambiar el saldo inicial o editar un movimiento', () => {
  const cierre = (m, base) => resumenMensual(meses, m, base, true)['2024-02'].saldoFinal
  assert.equal(cierre(filas, 100), 130)
  assert.equal(cierre(filas.map(m => ({ ...m, monto: m.monto * 2 })), 100), 160)
})

test('detiene la migración si las sumas pierden precisión', () => {
  assert.throws(() => resumenMensual(meses, [filas[0]], Number.MAX_SAFE_INTEGER, true))
})
