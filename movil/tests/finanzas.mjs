import test from 'node:test'
import assert from 'node:assert/strict'
import { resumen, pesos, ejemplo, saludoDelDia, contador, informe } from '../finanzas.ts'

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
    () => resumen([...ejemplo, { ...ejemplo[0], monto: Number.MAX_SAFE_INTEGER }], 0),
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
  assert.deepEqual([d.ingresos, d.gastos, d.saldo, d.lista.length], [50000, 36000, 14000, 3])
  assert.equal(diasDelMes(demo, 2)[17].saldo, -5200)
  assert.equal(diasDelMes(demo, 1)[0].saldo, 0)
})
test('Totales y registros en la fecha elegida', () => {
  const filas = [...demo, { ...demo[0], dia: 18, mes: 1, monto: 4000, id: 'nuevo' }]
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

import { fechaTexto, leerFecha, montoCLP, guardarMovimiento, eliminarMovimiento } from '../finanzas.ts'
test('CLP admite miles y rechaza decimales, negativos y cifras fuera de rango', () => {
  assert.equal(montoCLP('$ 14.000'), 14000)
  assert.equal(montoCLP('99999999'), 99999999)
  for (const v of ['', '0', '-10', '1.23', '1,20', '1e4', '100.000.000', '1 000'])
    assert.equal(montoCLP(v), null)
})
test('Valida el día y el año antes de mover una operación', () => {
  for (const v of ['00/03/2026', '29/02/2026', '31/04/2026', '18/13/2026'])
    assert.equal(leerFecha(v), null)
  for (const mes of [-1, 0, 12, 25])
    assert.deepEqual(leerFecha(fechaTexto(mes, mes === 25 ? 29 : 20)), {
      mes,
      dia: mes === 25 ? 29 : 20,
    })
})
test('Editar entre meses conserva la identidad y ajusta el saldo arrastrado', () => {
  const nuevo = { id: 'demo-extra', nombre: ' Pan ', dia: 18, mes: 1, monto: 4000, tipo: 'gasto' }
  const alta = guardarMovimiento(demo, nuevo)
  assert.equal(alta[0].nombre, 'Pan')
  assert.equal(diasDelMes(alta, 1)[17].saldo, 10000)
  const cambio = guardarMovimiento(alta, { ...nuevo, mes: 2, dia: 1, tipo: 'ingreso' })
  assert.equal(cambio.length, alta.length)
  assert.equal(resumen(cambio, 1).saldo, resumen(demo, 1).saldo)
  assert.equal(resumen(cambio, 2).saldo, resumen(demo, 2).saldo + 4000)
  assert.equal(resumen(cambio, 3).saldo, resumen(demo, 3).saldo + 4000)
  assert.deepEqual(eliminarMovimiento(cambio, nuevo.id), demo)
  assert.equal(diasDelMes(alta, 1)[17].saldo, 10000)
})
test('Rechaza un movimiento incompleto sin modificar el original', () => {
  for (const patch of [{ nombre: '  ' }, { dia: 31 }, { monto: 0 }, { monto: 1.5 }, { tipo: 'otro' }])
    assert.throws(() => guardarMovimiento(demo, { ...demo[4], ...patch }), /inválido/)
})

test('El saludo sigue la hora local al abrir', () => {
  assert.deepEqual([0, 11, 12, 19, 20, 23].map(saludoDelDia), [
    'Buenos días',
    'Buenos días',
    'Buenas tardes',
    'Buenas tardes',
    'Buenas noches',
    'Buenas noches',
  ])
})
test('La animación se estabiliza a los 650 ms, incluso para saldos negativos', () => {
  assert.deepEqual(
    [0, 325, 650, 900].map((ms) => contador(800, ms)),
    [0, 700, 800, 800],
  )
  assert.equal(contador(-790000, 650), -790000)
})
test('El informe agrupa servicios y concilia las semanas con el mes y el tipo', () => {
  const gastos = informe(demo, 1, 'gasto')
  assert.equal(gastos.total, 370000)
  assert.equal(gastos.grupos.find((g) => g.nombre === 'Servicios').monto, 29000)
  assert.deepEqual(
    gastos.semanas.map((s) => s.monto),
    [280000, 40000, 50000, 0],
  )
  assert.equal(informe(demo, 1, 'ingreso').total, 850000)
})
test('El último intervalo termina en el último día real del mes', () => {
  assert.deepEqual(informe([], 25, 'gasto').semanas.at(-1), { inicio: 29, fin: 29, monto: 0 })
  assert.equal(informe(demo, 2, 'gasto').semanas.at(-1).fin, 31)
})

import { pendienteDe, abonar, planInicial } from '../finanzas.ts'
const deuda = { id: 'd', nombre: 'Bici', cobrar: false, monto: 20000, vence: '28/02/2026' }
test('Un abono afecta al saldo una sola vez y eliminarlo restaura el pendiente', () => {
  const pagos = abonar(demo, deuda, 5000, '18/02/2026', 'p')
  assert.equal(pendienteDe(deuda, pagos), 15000)
  assert.equal(resumen(pagos, 1).saldo, 955000)
  assert.equal(pendienteDe(deuda, eliminarMovimiento(pagos, 'p')), 20000)
  assert.equal(pendienteDe(deuda, abonar(pagos, deuda, 15000, '01/03/2026', 'p2')), 0)
})
test('Cobros y pagos tienen signo opuesto y se separan por identificador', () => {
  const prestamo = { ...deuda, cobrar: true, id: 'b' }
  const cobro = abonar(demo, prestamo, 20000, '19/02/2026', 'c')
  assert.equal(pendienteDe(deuda, cobro), 20000)
  assert.equal(pendienteDe(prestamo, cobro), 0)
  assert.equal(resumen(cobro, 1).saldo, 980000)
})
test('Rechaza abonos excesivos, repetidos, negativos, fraccionarios o sin fecha real', () => {
  const datos = abonar(demo, deuda, 10000, '18/02/2026', 'p')
  for (const n of [10001, 0, -100, 0.4]) assert.throws(() => abonar(datos, deuda, n, '18/02/2026', 'q'))
  assert.throws(() => abonar(datos, deuda, 1, '18/02/2026', 'p'))
  assert.throws(() => abonar(datos, deuda, 1, '29/02/2026', 'q'))
})
test('Los presupuestos de dos meses son independientes', () => {
  const plan = planInicial(1)
  plan.limites.set('Transporte', 3000)
  const marzo = planInicial(2)
  assert.equal(marzo.limites.get('Transporte'), 40000)
  assert.equal(marzo.reserva, 0)
  assert.equal(plan.reserva, 50000)
})
