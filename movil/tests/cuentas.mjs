import test from 'node:test'
import assert from 'node:assert/strict'
import {
  demo,
  principal,
  previstos,
  porPagar,
  registrarPago,
  saldosPorCuenta,
  transferir,
  eliminarMovimiento,
  resumen,
} from '../finanzas.ts'
const cuentas = [principal, 'Efectivo']
const t = { id: 'uno', origen: principal, destino: 'Efectivo', mes: 1, dia: 18, monto: 35000 }
test('Transferir redistribuye el saldo sin inflar ingresos o gastos', () => {
  const tr = transferir(cuentas, demo, [], t)
  const saldos = saldosPorCuenta(cuentas, demo, tr, 1)
  assert.equal(saldos.get('Efectivo'), 35000)
  assert.equal(saldos.get(principal), 925000)
  assert.equal(saldos.get('Efectivo') + saldos.get(principal), resumen(demo, 1).saldo)
  assert.equal(saldosPorCuenta(cuentas, demo, tr, 0).get('Efectivo'), 0)
  assert.equal(saldosPorCuenta(cuentas, demo, [], 1).get(principal), 960000)
})
test('La fecha limita los fondos y no se repite la transferencia', () => {
  for (const x of [
    { monto: 0 },
    { origen: 'Otra' },
    { destino: principal },
    { dia: 29 },
    { dia: 2, monto: 500000 },
  ])
    assert.throws(() => transferir(cuentas, demo, [], { ...t, ...x }))
  assert.throws(() => transferir(cuentas, demo, [t], t))
})
test('Un pago cambia de pendiente a gasto sin descontar dos veces', () => {
  const disponible = (filas) =>
    resumen(filas, 1).saldo - porPagar(previstos, filas, 1).reduce((s, x) => s + x.monto, 0) - 50000
  const pendiente = porPagar(previstos, demo, 1)[0]
  const pagado = registrarPago(demo, pendiente)
  assert.equal(disponible(demo), 790000)
  assert.equal(disponible(pagado), 790000)
  assert.equal(resumen(pagado, 1).gastos, 490000)
  assert.equal(porPagar(previstos, pagado, 1).length, 0)
  assert.equal(registrarPago(pagado, pendiente), pagado)
  assert.equal(porPagar(previstos, eliminarMovimiento(pagado, pagado[0].id), 1).length, 1)
})
test('La agenda separa meses y ordena por vencimiento', () => {
  const enero = previstos[0],
    febrero = previstos[1]
  const agua = { ...febrero, dia: 7, nombre: 'Agua', id: 'agua' }
  assert.deepEqual(porPagar([...previstos, agua], demo, 1), [agua, febrero])
  assert.deepEqual(porPagar(previstos, demo, 0), [enero])
})
