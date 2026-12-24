import test from 'node:test'
import assert from 'node:assert/strict'
import {
  codigos,
  unidad,
  editable,
  leerAhorro,
  mostrarAhorro,
  libroDe,
  apuntes,
  posicion,
  revisarCambios,
  comprobarFondos,
  principal,
  transferir,
  registrarPago,
  pendientesHasta,
  hoyDemo,
  eliminarMovimiento,
} from '../finanzas.ts'
import { buscarAyuda } from '../guia.ts'

const cambio = { ...hoyDemo, id: 'fx', desde: 'CLP', hacia: 'UYU', entregado: 10000, recibido: 41225 }
const ingreso = { mes: 1, dia: 1, tipo: 'ingreso', nombre: 'Trabajo', id: '1', monto: 10000 }
const tr = { id: 't', origen: principal, destino: 'Banco', mes: 1, dia: 10, monto: 8000 }
const cuentas = [principal, 'Banco']
test('Las veinte monedas conservan cada unidad mínima al editar', () => {
  assert.equal(new Set(codigos).size, 20)
  for (const m of codigos) {
    for (const n of [0, 1, 99, 100, 12345, 99999999 * unidad(m) + unidad(m) - 1])
      assert.equal(leerAhorro(editable(n, m), m), n)
  }
  assert.equal(mostrarAhorro(-5005, 'UYU'), '−UYU 50,05')
  assert.equal(mostrarAhorro(100002, 'CUP'), 'CUP 1.000,02')
  assert.equal(mostrarAhorro(500000, 'PYG'), 'PYG 500.000')
  assert.equal(leerAhorro('0.01', 'CUP'), 1)
  for (const texto of ['1,234', '1e4', '100000000', '-2', '1.000,00', '0.001'])
    assert.equal(leerAhorro(texto, 'UYU'), null)
  for (const m of ['CLP', 'PYG']) assert.equal(leerAhorro('12,01', m), null)
})
test('El disponible excluye movimientos futuros y descuenta los vencidos', () => {
  const l = libroDe({}, 'CLP')
  const p = posicion(l, 1, 50000)
  assert.deepEqual(
    [p.saldo, p.pendientes, p.disponible, p.proyeccion],
    [974000, 152000, 772000, 758000],
  )
  assert.equal(p.pagos[0].mes, 0)
  assert.equal(posicion(l, 1, 50000, [], { mes: 1, dia: 20 }).disponible, p.proyeccion)
})
test('Un pago atrasado usa la fecha del pago sin descontarlo dos veces', () => {
  const l = libroDe({}, 'CLP')
  const pagar = { ...l.agenda[0], ...hoyDemo }
  const datos = registrarPago(l.datos, pagar)
  assert.equal(registrarPago(datos, pagar), datos)
  assert.equal(posicion({ ...l, datos }, 1, 50000).disponible, 772000)
  assert.equal(pendientesHasta(l.agenda, datos, 0).length, 1)
  assert.equal(pendientesHasta(l.agenda, datos, 1).length, 1)
  assert.equal(pendientesHasta(l.agenda, eliminarMovimiento(datos, 'pagado-' + pagar.id), 1).length, 2)
})
test('Un cambio modifica solo dos saldos, sin inflar ingresos ni gastos', () => {
  const cambios = revisarCambios({}, [cambio])
  const consultar = (m) => posicion(libroDe({}, m), 1, 0, apuntes(cambios, m))
  assert.equal(consultar('CLP').saldo, 964000)
  assert.equal(consultar('CLP').real.gastos, 356000)
  assert.equal(consultar('UYU').saldo, 41225)
  assert.equal(consultar('UYU').real.ingresos, 0)
  assert.equal(consultar('CUP').saldo, 0)
  assert.equal(posicion(libroDe({}, 'UYU'), 1, 0).saldo, 0)
})
test('Rechaza cambios repetidos, autocambios, montos inválidos y fechas sin fondos', () => {
  assert.throws(() => revisarCambios({}, [cambio, cambio]))
  for (const patch of [
    { hacia: 'CLP' },
    { hacia: 'XXX' },
    { dia: 29 },
    { mes: 0, dia: 1 },
    { recibido: 0 },
    { entregado: 10000000 },
    { recibido: 1.2 },
  ]) {
    assert.throws(() => revisarCambios({}, [{ ...cambio, ...patch }]))
  }
})
test('Un traspaso anterior o borrar su ingreso no puede invalidar un traspaso posterior', () => {
  const inicial = transferir(cuentas, [ingreso], [], tr)
  assert.throws(
    () => transferir(cuentas, [ingreso], inicial, { ...tr, dia: 5, id: 'otro' }),
    /insuficiente/,
  )
  assert.throws(() => comprobarFondos(cuentas, [], inicial), /insuficiente/)
  assert.equal(
    transferir(cuentas, [ingreso], inicial, { ...tr, dia: 5, id: 'otro', monto: 2000 }).length,
    2,
  )
})
test('No se revierte una entrada si se gastó parte del dinero, incluso si después hubo un ingreso', () => {
  const gasto = { ...ingreso, tipo: 'gasto', dia: 19, monto: 500 }
  const datos = [gasto, { ...ingreso, dia: 20, id: '2' }]
  comprobarFondos(cuentas, datos, [], apuntes([cambio], 'UYU'))
  assert.throws(
    () => comprobarFondos(cuentas, datos, [], [], { cuenta: principal, desde: cambio }),
    /fondos/,
  )
  assert.throws(
    () =>
      comprobarFondos(cuentas, [{ ...gasto, cuenta: 'Banco' }], [], [], { cuenta: 'Banco', desde: tr }),
    /fondos/,
  )
  comprobarFondos(cuentas, [], [], [], { cuenta: principal, desde: cambio })
})
test('La guía distingue preguntas sobre moneda, escáner y temas desconocidos', () => {
  assert.equal(buscarAyuda('¿Cómo cambio a pesos cubanos?')[0][0], 'Elegir moneda')
  assert.equal(buscarAyuda('UYU')[0][0], 'Elegir moneda')
  assert.equal(buscarAyuda('escaner')[0][0], 'Escanear una boleta')
  assert.equal(buscarAyuda('¿Cómo convierto divisas?').length > 0, true)
  assert.deepEqual(buscarAyuda('renta vitalicia'), [])
})

test('Empezar en cero mantiene las 20 monedas vacías y separadas de la demo', async () => {
  const { librosIniciales } = await import('../finanzas.ts')
  const libros = librosIniciales(false)
  for (const m of codigos) {
    const libro = libroDe(libros, m)
    assert.equal(posicion(libro, 1, 0).disponible, 0)
    assert.equal(libro.datos.length + libro.agenda.length, 0)
  }
  assert.equal(posicion(libroDe(librosIniciales(true), 'CLP'), 1, 50000).disponible, 772000)
})
