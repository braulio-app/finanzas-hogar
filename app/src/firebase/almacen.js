import { resumenMensual } from '../resumenMensual.js'
import {
  collection, doc, getDocFromServer, getDocsFromServer, limit, onSnapshot, onSnapshotsInSync, query, runTransaction, serverTimestamp, Timestamp,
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

function vistaFinanciera(base, planes, filas) {
  if (!base.exists()) {
    exigir(planes.empty && filas.empty)
    return { estado: 'sin-inicializar' }
  }
  const datos = base.data()
  exigir(datos.moneda === 'CLP' && Number.isSafeInteger(datos.version) && datos.version > 0)
  const saldoInicialBase = importe(datos.saldoInicialBase)
  const meses = new Set()
  const presupuestos = {}
  for (const fila of planes.docs) {
    const { meta, limites, version } = fila.data()
    exigir(mesValido.test(fila.id) && Number.isSafeInteger(version) && version > 0)
    meses.add(fila.id)
    presupuestos[fila.id] = { ...plan(meta, limites), version }
  }
  const movimientos = filas.docs.map(fila => {
    const m = fila.data()
    exigir(m.fecha instanceof Timestamp && typeof m.eliminado === 'boolean')
    exigir(m.moneda === 'CLP' && Number.isSafeInteger(m.version) && m.version > 0)
    const fecha = m.fecha.toDate().toISOString().slice(0, 10)
    const limpio = movimiento({ ...m, fecha }, meses)
    exigir(limpio.fecha.isEqual(m.fecha))
    return { ...limpio, fecha, id: fila.id, version: m.version, eliminado: m.eliminado }
  })
  const activos = movimientos.filter(m => !m.eliminado)
  return {
    estado: 'listo', saldoInicialBase, versionSaldo: datos.version, presupuestos,
    movimientos: activos, eliminados: movimientos.filter(m => m.eliminado),
    resumen: resumenMensual([...meses].sort(), activos, saldoInicialBase, true),
  }
}

function coincide(snapshot, esperado, version = 1) {
  const datos = snapshot.data()
  if (!datos || datos.version !== version) return false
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
  let caducada = false
  function vigente(actual = usuarioActual()) {
    if (actual !== uid) caducada = true
    return !caducada
  }
  function comprobar() {
    if (!vigente()) throw new Error('La sesión ha cambiado.')
  }
  function referencia(ruta) {
    comprobar()
    return doc(db, 'usuarios/' + uid + '/' + ruta)
  }

  // No tratar un saldo temporalmente ausente como una cuenta nueva.
  async function confirmarSaldo() {
    const resultado = await runTransaction(db, tx => tx.get(referencia(saldo)))
    comprobar()
    return resultado
  }

  async function leer(ruta) {
    const resultado = await getDocFromServer(referencia(ruta))
    comprobar()
    if (ruta === saldo && !resultado.exists()) return confirmarSaldo()
    return resultado
  }

  // Las reglas pueden rechazar la versión obsoleta antes de que el SDK
  // detecte la carrera. Confirmar el resultado solo con una lectura autorizada.
  async function transaccion(ruta, datos, version, escribir) {
    const ref = referencia(ruta)
    try {
      await runTransaction(db, async tx => {
        comprobar()
        const actual = await tx.get(ref)
        comprobar()
        if (coincide(actual, datos, version + 1)) return
        if ((actual.data()?.version ?? 0) !== version) throw new Error('Conflicto de versión.')
        await escribir(tx, ref, actual.data())
      })
    } catch (error) {
      if (error.code !== 'permission-denied') throw error
      const confirmado = await leer(ruta)
      if (!coincide(confirmado, datos, version + 1)) {
        if ((confirmado.data()?.version ?? 0) > version) throw new Error('Conflicto de versión.', { cause: error })
        throw error
      }
    }
    comprobar()
  }

  async function guardar(ruta, datos, version) {
    exigir(Number.isSafeInteger(version) && version >= 0 && version < Number.MAX_SAFE_INTEGER)
    await transaccion(ruta, datos, version, (tx, ref) => {
      tx.set(ref, { ...datos, version: version + 1, actualizado: serverTimestamp() })
    })
  }

  // Una suscripción por sesión. El consumidor descarta su vista al recibir
  // cualquier estado distinto de "listo". Nunca publicar lecturas de caché.
  function sincronizar(observarSesion, notificar) {
    comprobar()
    const fuentes = [
      referencia(saldo),
      collection(db, 'usuarios', uid, 'meses'),
      collection(db, 'usuarios', uid, 'movimientos'),
    ]
    const ultimas = new Map()
    const cancelar = []
    let activo = true
    let cambio = true
    let revision = 0
    function detener(estado = 'cerrado') {
      if (!activo) return
      activo = false
      cancelar.forEach(fin => fin())
      ultimas.clear()
      notificar({ estado })
    }
    function registrar(fin) {
      if (activo) cancelar.push(fin)
      else fin()
    }
    registrar(observarSesion(actual => {
      if (!vigente(actual ?? null)) detener()
    }))
    if (!activo) return () => {}
    notificar({ estado: 'cargando' })
    fuentes.forEach((fuente, indice) => {
      registrar(onSnapshot(fuente, { includeMetadataChanges: true }, snapshot => {
        if (!activo) return
        if (!vigente()) return detener()
        ultimas.set(indice, snapshot)
        revision++
        cambio = true
      }, () => detener('error')))
    })
    registrar(onSnapshotsInSync(db, async () => {
      if (!activo || !cambio) return
      if (!vigente()) return detener()
      if (ultimas.size !== fuentes.length) return
      cambio = false
      if ([...ultimas.values()].some(s => s.metadata.fromCache || s.metadata.hasPendingWrites)) {
        notificar({ estado: 'sin-confirmar' })
        return
      }
      const turno = revision
      let base = ultimas.get(0)
      const planes = ultimas.get(1)
      const filas = ultimas.get(2)
      // El listener del saldo puede seguir vacío durante la primera escritura.
      // Leer fuera de la caché y descartar la respuesta si cambia la vista.
      if (!base.exists()) {
        notificar({ estado: 'sin-confirmar' })
        try {
          base = await confirmarSaldo()
        } catch {
          if (activo && turno === revision) detener('error')
          return
        }
        if (!activo || turno !== revision) return
        if (!vigente()) return detener()
      }
      let vista
      try {
        vista = vistaFinanciera(base, planes, filas)
      } catch {
        detener('error')
        return
      }
      notificar(vista)
    }))
    return () => detener()
  }

  async function guardarMovimiento(id, datos, version) {
    exigir(typeof id === 'string' && /^[a-zA-Z0-9_-]{20,64}$/.test(id))
    exigir(Number.isSafeInteger(version) && version >= 0 && version < Number.MAX_SAFE_INTEGER)
    exigir(typeof datos?.fecha === 'string')
    const mes = datos.fecha.slice(0, 7)
    exigir(mesValido.test(mes))
    const nuevo = movimiento(datos, new Set([mes]))
    exigir(datos.eliminado === undefined || typeof datos.eliminado === 'boolean')
    nuevo.eliminado = datos.eliminado ?? false
    exigir(version > 0 || !nuevo.eliminado)
    // No dejar escrituras pendientes de una sesión desconectada.
    await leer(saldo)
    await transaccion('movimientos/' + id, nuevo, version, async (tx, ref, previo) => {
      if (!(await tx.get(referencia(saldo))).exists()) throw new Error('Falta el saldo inicial.')
      const planMes = referencia('meses/' + mes)
      const existe = (await tx.get(planMes)).exists()
      comprobar()
      if (!existe) tx.set(planMes, { meta: 0, limites: {}, version: 1, actualizado: serverTimestamp() })
      tx.set(ref, {
        ...nuevo, creado: previo?.creado ?? serverTimestamp(),
        actualizado: serverTimestamp(), version: version + 1,
      })
    })
    return version + 1
  }

  return {
    sincronizar,
    guardarMovimiento,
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
