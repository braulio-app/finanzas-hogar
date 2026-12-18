import test from 'node:test'
import assert from 'node:assert/strict'
import { ejemplo } from '../src/demostracion.js'
import { moverMes, ultimoDiaDelMes } from '../src/calendario.js'
import { aplicarRestauracion, prepararRestauracion, celdaCSV } from '../src/respaldo.js'

const copia = () => ejemplo(new Date(2024, 1, 1))
test('el calendario respeta febrero y el cambio de año', () => {
  assert.equal(moverMes('2025-12', 1), '2026-01')
  assert.equal(moverMes('2026-01', -1), '2025-12')
  assert.equal(ultimoDiaDelMes('2024-02'), '2024-02-29')
  assert.equal(ultimoDiaDelMes('2026-02'), '2026-02-28')
})

test('restauración válida conserva identificadores de escáner y la selección', () => {
  const archivo = copia()
  archivo.datos.movimientos[0].id = 1700000000000.5
  const valores = prepararRestauracion(archivo, '2026-01')
  assert.deepEqual(JSON.parse(valores.movimientos), archivo.datos.movimientos)
  assert.equal(valores.finanzas_mes_seleccionado, '2024-02')
})

test('rechaza copias incompletas, fechas imposibles, duplicados y cifras inseguras', () => {
  for (const modificar of [
    c => { c.version = 3 }, c => { c.datos.meses.push('mes') },
    c => { c.datos.movimientos[1].fecha = '2024-02-30' },
    c => { c.datos.movimientos[1].id = 1 },
    c => { c.datos.movimientos[0].monto = -5 },
    c => { c.datos.metasPorMes = { '2024-02': -5 } },
    c => { c.datos.saldoInicialBase = Number.MAX_SAFE_INTEGER },
  ]) {
    const archivo = copia()
    modificar(archivo)
    assert.throws(() => prepararRestauracion(archivo, '2026-01'))
  }
})

test('un fallo de cuota revierte las claves ya escritas y conserva las ajenas', () => {
  const datos = new Map([['movimientos', 'antes'], ['ajena', 'intacta']])
  const original = new Map(datos)
  const almacen = {
    getItem: k => datos.get(k) ?? null,
    removeItem: k => datos.delete(k),
    setItem(k, v) {
      if (k === 'finanzas_saldo_inicial') throw new Error('cuota')
      datos.set(k, v)
    },
  }
  assert.throws(() => aplicarRestauracion(almacen, prepararRestauracion(copia(), '2026-01')), /cuota/)
  assert.deepEqual(datos, original)
})

test('CSV protege fórmulas y conserva comillas y separadores', () => {
  for (const prefijo of ['=', '+', '-', '@', '  =', '\t+', '\u200b@']) {
    assert.equal(celdaCSV(prefijo + '1'), '"\'' + prefijo + '1"')
  }
  assert.equal(celdaCSV('Casa; "pan"'), '"Casa; ""pan"""')
  assert.equal(celdaCSV(1234), '"1234"')
})
