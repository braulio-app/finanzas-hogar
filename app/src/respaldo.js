import { resumenMensual } from './resumenMensual.js'

const mesValido = /^[1-9]\d{3}-(0[1-9]|1[0-2])$/
const objeto = x => x !== null && typeof x === 'object' && !Array.isArray(x)
const importe = x => Number.isSafeInteger(x) && x >= 0
function exigir(ok) {
  if (!ok) throw new Error('Copia incompatible o incompleta.')
}

// Validar y serializar la copia completa antes de solicitar el reemplazo.
export function prepararRestauracion(copia, mesActual) {
  exigir(copia?.tipo === 'finanzas-hogar-respaldo' && copia.version === 1 && objeto(copia.datos))
  const { meses, movimientos, saldoInicialBase, metasPorMes = {}, limitesPorMes = {},
    modoOscuro = false, mesSeleccionado, ultimoMesReal = mesActual } = copia.datos
  exigir(Array.isArray(meses) && meses.length && Array.isArray(movimientos))
  exigir(importe(saldoInicialBase) && typeof modoOscuro === 'boolean')
  const calendario = new Set(meses)
  exigir(calendario.size === meses.length && meses.every(m => typeof m === 'string' && mesValido.test(m)))
  exigir(typeof ultimoMesReal === 'string' && mesValido.test(ultimoMesReal))
  const ids = new Set()
  for (const m of movimientos) {
    exigir(objeto(m) && Number.isFinite(m.id) && m.id > 0 && !ids.has(m.id))
    ids.add(m.id)
    exigir(['ingreso', 'gasto'].includes(m.tipo) && importe(m.monto) && m.monto > 0)
    exigir(typeof m.nombre === 'string' && m.nombre.trim() && typeof m.categoria === 'string' && m.categoria.trim())
    exigir(typeof m.fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(m.fecha) && calendario.has(m.fecha.slice(0, 7)))
    const fecha = new Date(m.fecha + 'T00:00:00Z')
    exigir(Number.isFinite(fecha.getTime()) && fecha.toISOString().startsWith(m.fecha))
    exigir(!m.eliminado && (m.moneda === undefined || m.moneda === 'CLP'))
    for (const campo of ['metodoPago', 'etiquetaPago']) {
      exigir(m[campo] === undefined || typeof m[campo] === 'string')
    }
  }
  for (const tabla of [metasPorMes, limitesPorMes]) {
    exigir(objeto(tabla) && Object.keys(tabla).every(m => m === '__legacy__' || calendario.has(m)))
  }
  exigir(Object.values(metasPorMes).every(importe))
  exigir(Object.values(limitesPorMes).every(l => objeto(l) && Object.values(l).every(importe)))
  const orden = [...meses].sort()
  resumenMensual(orden, movimientos, saldoInicialBase, true)
  return {
    movimientos: JSON.stringify(movimientos),
    finanzas_meses: JSON.stringify(orden),
    finanzas_saldo_inicial: String(saldoInicialBase),
    finanzas_metas_por_mes: JSON.stringify(metasPorMes),
    finanzas_limites_por_mes: JSON.stringify(limitesPorMes),
    modoOscuro: String(modoOscuro),
    finanzas_mes_seleccionado: calendario.has(mesSeleccionado) ? mesSeleccionado : orden.at(-1),
    finanzas_ultimo_mes_real: ultimoMesReal,
  }
}

export function aplicarRestauracion(almacen, valores) {
  const previos = new Map(Object.keys(valores).map(k => [k, almacen.getItem(k)]))
  const escritos = []
  try {
    for (const [clave, valor] of Object.entries(valores)) {
      if (previos.get(clave) === valor) continue
      almacen.setItem(clave, valor)
      escritos.push(clave)
    }
  } catch (error) {
    for (const clave of escritos.reverse()) {
      const anterior = previos.get(clave)
      if (anterior === null) almacen.removeItem(clave)
      else almacen.setItem(clave, anterior)
    }
    throw error
  }
}

export function celdaCSV(valor) {
  const texto = String(valor ?? '')
  const seguro = /^[\s\p{Cc}\p{Cf}]*[=+@\-＝＋＠－]/u.test(texto) ? "'" + texto : texto
  return '"' + seguro.replaceAll('"', '""') + '"'
}
