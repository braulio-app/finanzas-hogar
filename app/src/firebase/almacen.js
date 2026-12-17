import { resumenMensual } from '../resumenMensual.js'
import {
  collection, doc, getDocFromServer, getDocsFromServer, limit, query, runTransaction, serverTimestamp, Timestamp,
} from 'firebase/firestore'

const mesValido = /^\d{4}-(0[1-9]|1[0-2])$/
const gastos = ['Alimentación', 'Arriendo', 'Gastos comunes', 'Agua', 'Luz', 'Gas',
  'Transporte', 'Salud', 'Educación', 'Compras', 'Ahorro', 'Otros']
const ingresos = ['Sueldo', 'Ingreso extra', 'Venta', 'Reembolso', 'Otros']
const pagos = ['Efectivo', 'Débito', 'Crédito', 'Transferencia', 'Otro']
const saldo = 'configuracion/financiera'

function exigir(condicion) {
  if (!condicion) throw new Error('Datos financieros inválidos o incompatibles.')
}

function mapa(objeto) {
  exigir(objeto && Object.getPrototypeOf(objeto) === Object.prototype)
  return Object.entries(objeto)
}

function importe(n) {
  exigir(Number.isSafeInteger(n) && n >= 0)
  return n
}

function plan(meta, limites) {
  for (const [categoria, valor] of mapa(limites)) {
    exigir(gastos.includes(categoria))
    importe(valor)
  }
  return { meta: importe(meta), limites: { ...limites } }
}

function movimiento(m, meses) {
  const { tipo, nombre, categoria, monto, fecha } = m
  exigir(typeof nombre === 'string' && nombre.trim() && nombre.length <= 120)
  exigir(importe(monto) > 0 && (m.moneda === undefined || m.moneda === 'CLP'))
  exigir(typeof fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(fecha) && meses.has(fecha.slice(0, 7)))
  const dia = new Date(fecha + 'T00:00:00Z')
  exigir(Number.isFinite(dia.getTime()) && dia.toISOString().startsWith(fecha))
  const datos = { tipo, nombre, categoria, monto, moneda: 'CLP', fecha: Timestamp.fromDate(dia), eliminado: false }
  if (tipo === 'ingreso') {
    exigir(ingresos.includes(categoria) && m.metodoPago === undefined && m.etiquetaPago === undefined)
  } else {
    exigir(tipo === 'gasto' && gastos.includes(categoria))
    const { metodoPago = 'Otro', etiquetaPago = '' } = m
    exigir(pagos.includes(metodoPago) && typeof etiquetaPago === 'string' &&
      etiquetaPago.length <= 40 && etiquetaPago.replace(/\D/g, '').length < 12)
    Object.assign(datos, { metodoPago, etiquetaPago })
  }
  return datos
}

function preparar(copia) {
  exigir(copia?.tipo === 'finanzas-hogar-respaldo' && copia.version === 1 && copia.datos)
  const { saldoInicialBase, movimientos, meses, metasPorMes, limitesPorMes } = copia.datos
  exigir(Array.isArray(meses) && meses.length && Array.isArray(movimientos))
  exigir(meses.length + movimientos.length <= 1500)
  const calendario = new Set(meses)
  exigir(calendario.size === meses.length)
  for (const [clave, valor] of mapa(metasPorMes)) {
    exigir(calendario.has(clave) || clave === '__legacy__')
    importe(valor)
  }
  for (const [clave, limites] of mapa(limitesPorMes)) {
    exigir(calendario.has(clave) || clave === '__legacy__')
    plan(0, limites)
  }
  const registros = new Map([[saldo, { saldoInicialBase: importe(saldoInicialBase), moneda: 'CLP' }]])
  for (const mes of meses) {
    exigir(typeof mes === 'string' && mesValido.test(mes))
    registros.set('meses/' + mes, plan(metasPorMes[mes] ?? metasPorMes.__legacy__ ?? 0,
      limitesPorMes[mes] ?? limitesPorMes.__legacy__ ?? {}))
  }
  const huellas = new Set()
  for (const m of movimientos) {
    exigir(Number.isFinite(m?.id) && m.id > 0 && m.id <= Number.MAX_SAFE_INTEGER)
    // El escáner antiguo generaba identificadores con parte fraccionaria.
    const ruta = 'movimientos/legado_' + String(m.id).replace('.', '_').padStart(16, '0')
    exigir(!registros.has(ruta))
    const datos = movimiento(m, calendario)
    const huella = JSON.stringify(datos)
    if (huellas.has(huella)) throw new Error('Revisa los posibles duplicados antes de importar.')
    huellas.add(huella)
    registros.set(ruta, datos)
  }
  resumenMensual([...meses].sort(), movimientos, saldoInicialBase, true)
  return registros
}

// Limitar lecturas simultáneas sin dividir el compromiso atómico.
async function porGrupos(filas, tarea) {
  const resultados = []
  for (let i = 0; i < filas.length; i += 25) {
    resultados.push(...await Promise.all(filas.slice(i, i + 25).map(tarea)))
  }
  return resultados
}

function coincide(snapshot, esperado) {
  const datos = snapshot.data()
  if (!datos || datos.version !== 1) return false
  return Object.entries(esperado).every(([k, v]) => {
    if (v instanceof Timestamp) return v.isEqual(datos[k])
    if (k === 'limites') return datos[k] && Object.keys(v).length === Object.keys(datos[k]).length &&
      Object.keys(v).every(c => v[c] === datos[k][c])
    return v === datos[k]
  })
}

// El cliente se inyecta desde las pruebas. Este módulo no inicializa Firebase.
export function almacenPrivado(db, usuarioActual) {
  exigir(db.app.options.projectId === 'demo-finanzas-hogar')
  const uid = usuarioActual()
  exigir(typeof uid === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(uid))
  function comprobar() {
    if (usuarioActual() !== uid) throw new Error('La sesión ha cambiado.')
  }
  function referencia(ruta) {
    comprobar()
    return doc(db, 'usuarios/' + uid + '/' + ruta)
  }

  async function leer(ruta) {
    const resultado = await getDocFromServer(referencia(ruta))
    comprobar()
    return resultado
  }

  async function guardar(ruta, datos, version) {
    exigir(Number.isSafeInteger(version) && version >= 0 && version < Number.MAX_SAFE_INTEGER)
    const ref = referencia(ruta)
    await runTransaction(db, async tx => {
      const actual = await tx.get(ref)
      comprobar()
      if ((actual.data()?.version ?? 0) !== version) throw new Error('Conflicto de versión.')
      tx.set(ref, { ...datos, version: version + 1, actualizado: serverTimestamp() })
    })
    comprobar()
  }

  return {
    async leerSaldo() {
      const datos = (await leer(saldo)).data()
      if (!datos) return null
      exigir(datos.moneda === 'CLP' && Number.isSafeInteger(datos.version) && datos.version > 0)
      return { saldoInicialBase: importe(datos.saldoInicialBase), version: datos.version }
    },
    async leerMes(mes) {
      exigir(typeof mes === 'string' && mesValido.test(mes))
      const datos = (await leer('meses/' + mes)).data()
      if (!datos) return null
      exigir(Number.isSafeInteger(datos.version) && datos.version > 0)
      return { ...plan(datos.meta, datos.limites), version: datos.version }
    },
    guardarSaldo(valor, version) {
      return guardar(saldo, { saldoInicialBase: importe(valor), moneda: 'CLP' }, version)
    },
    guardarMes(mes, meta, limites, version) {
      exigir(typeof mes === 'string' && mesValido.test(mes))
      return guardar('meses/' + mes, plan(meta, limites), version)
    },
    async importar(copia, consentimiento) {
      exigir(consentimiento?.aceptado === true && consentimiento.uid === uid)
      const registros = preparar(copia)
      const filas = Array.from(registros, ([ruta, datos]) => [referencia(ruta), datos])
      // Detecta colecciones antiguas sin documento de configuración.
      if (!(await leer(saldo)).exists()) {
        for (const nombre of ['movimientos', 'meses']) {
          comprobar()
          const ruta = collection(db, 'usuarios', uid, nombre)
          const existentes = await getDocsFromServer(query(ruta, limit(1)))
          comprobar()
          if (!existentes.empty && !(await leer(saldo)).exists()) {
            throw new Error('Hay datos previos sin saldo. Revisa la cuenta.')
          }
        }
      }
      const creados = await runTransaction(db, async tx => {
        comprobar()
        const previos = await porGrupos(filas, ([ref]) => {
          comprobar()
          return tx.get(ref)
        })
        comprobar()
        if (previos.some(s => s.exists())) {
          if (previos.every((s, i) => coincide(s, filas[i][1]))) return 0
          throw new Error('Hay datos previos. Revisa la copia antes de continuar.')
        }
        for (const [ref, datos] of filas) {
          const registro = { ...datos, version: 1, actualizado: serverTimestamp() }
          if (datos.tipo) registro.creado = serverTimestamp()
          tx.set(ref, registro)
        }
        return filas.length
      })
      comprobar()
      await porGrupos([...registros], async ([ruta, datos]) => {
        if (!coincide(await leer(ruta), datos)) throw new Error('Importación sin verificar.')
      })
      comprobar()
      return { creados, verificados: registros.size }
    },
  }
}
