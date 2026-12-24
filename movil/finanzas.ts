export type Movimiento = {
  categoria?: string
  cuenta?: string
  pagoId?: string
  deudaId?: string
  id: string
  mes: number
  dia: number
  nombre: string
  monto: number
  tipo: 'ingreso' | 'gasto'
}

// Enero de 2026. La lista principal enseña las tres operaciones más recientes.
export const ejemplo: Movimiento[] = [
  { id: '1', mes: 0, dia: 15, nombre: 'Supermercado', monto: 42500, tipo: 'gasto' },
  { id: '2', mes: 0, dia: 14, nombre: 'Transporte', monto: 3200, tipo: 'gasto' },
  { id: '3', mes: 0, dia: 5, nombre: 'Sueldo', monto: 850000, tipo: 'ingreso' },
  { id: '4', mes: 0, dia: 3, nombre: 'Arriendo', monto: 324300, tipo: 'gasto' },
]

export const meses = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
]
export const pesos = (valor: number) =>
  (valor < 0 ? '−' : '') + '$' + String(Math.abs(valor)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')

export function resumen(filas: Movimiento[], mes: number) {
  let inicial = 0,
    ingresos = 0,
    gastos = 0
  for (const m of filas) {
    if (m.mes > mes) continue
    if (!Number.isSafeInteger(m.monto) || m.monto <= 0) throw new Error('Monto inválido')
    if (m.mes < mes) inicial += m.tipo === 'gasto' ? -m.monto : m.monto
    else if (m.tipo === 'gasto') gastos += m.monto
    else ingresos += m.monto
    if (![inicial, ingresos, gastos].every(Number.isSafeInteger))
      throw new Error('Total fuera de rango')
  }
  const saldo = inicial + (ingresos - gastos)
  if (!Number.isSafeInteger(saldo)) throw new Error('Saldo fuera de rango')
  const lista = filas.filter((m) => m.mes === mes).sort((a, b) => b.dia - a.dia)
  return { saldo, gastos, ingresos, inicial, lista }
}

// Meses relativos a enero de 2026, también al cruzar de año.
export function periodo(mes: number) {
  const fecha = new Date(2026, mes, 1, 12)
  const nombre = meses[fecha.getMonth()]
  return {
    nombre,
    titulo: nombre + ' ' + fecha.getFullYear(),
    desfase: (fecha.getDay() + 6) % 7,
    dias: new Date(2026, mes + 1, 0, 12).getDate(),
  }
}
export function diasDelMes(datos: Movimiento[], mes: number) {
  const { dias } = periodo(mes)
  const grupos = Array.from({ length: dias }, () => [] as Movimiento[])
  for (const m of datos)
    if (m.mes === mes) {
      if (!Number.isInteger(m.dia) || !grupos[m.dia - 1]) throw new Error('Día inválido')
      grupos[m.dia - 1].push(m)
    }
  return grupos.map((items, i) => ({ dia: i + 1, ...resumen(items, mes) }))
}
export function cifra(n: number) {
  if (n < 100000) return pesos(n).slice(1)
  const escala = n >= 1000000 ? 1000000 : 1000
  const valor = Math.floor((n / escala) * 10) / 10
  return String(valor).replace('.', ',') + (escala === 1000 ? 'k' : 'M')
}
export const demo: Movimiento[] = [
  ...ejemplo,
  { id: 'f1', mes: 1, dia: 5, nombre: 'Sueldo', monto: 800000, tipo: 'ingreso' },
  { id: 'f2', mes: 1, dia: 6, nombre: 'Arriendo', monto: 280000, tipo: 'gasto' },
  { id: 'f3', mes: 1, dia: 9, nombre: 'Internet', monto: 15000, tipo: 'gasto' },
  { id: 'f4', mes: 1, dia: 12, nombre: 'Supermercado', monto: 25000, tipo: 'gasto' },
  { id: 'f5', mes: 1, dia: 18, nombre: 'Trabajo extra', monto: 50000, tipo: 'ingreso' },
  { id: 'f6', mes: 1, dia: 18, nombre: 'Supermercado', monto: 32500, tipo: 'gasto' },
  { id: 'f7', mes: 1, dia: 18, nombre: 'Transporte', monto: 3500, tipo: 'gasto' },
  { id: 'f8', mes: 1, dia: 20, nombre: 'Luz', monto: 14000, tipo: 'gasto' },
  { id: 'm1', mes: 2, dia: 5, nombre: 'Sueldo', monto: 800000, tipo: 'ingreso' },
  { id: 'm2', mes: 2, dia: 5, nombre: 'Arriendo', monto: 280000, tipo: 'gasto' },
  { id: 'm3', mes: 2, dia: 18, nombre: 'Transporte', monto: 5200, tipo: 'gasto' },
]

export function fechaTexto(mes: number, dia: number) {
  const f = new Date(2026, mes, dia, 12)
  return [dia, f.getMonth() + 1, f.getFullYear()].map((n) => String(n).padStart(2, '0')).join('/')
}

export function leerFecha(texto: string) {
  const partes = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(texto)
  if (!partes) return null
  const [, dia, m, a] = partes.map(Number)
  const mes = (a - 2026) * 12 + m - 1
  if (a < 1000 || m < 1 || m > 12 || dia < 1 || dia > periodo(mes).dias) return null
  return { dia, mes }
}
export function guardarMovimiento(datos: Movimiento[], registro: Movimiento) {
  const m = { ...registro, nombre: registro.nombre.trim() }
  if (
    !m.nombre ||
    !m.id ||
    !Number.isSafeInteger(m.monto) ||
    m.monto <= 0 ||
    m.monto > 9999999999 ||
    !Number.isInteger(m.mes) ||
    !Number.isInteger(m.dia) ||
    m.dia < 1 ||
    m.dia > periodo(m.mes).dias ||
    !['ingreso', 'gasto'].includes(m.tipo)
  )
    throw new Error('Movimiento inválido')
  return datos.some((x) => x.id === m.id) ? datos.map((x) => (x.id === m.id ? m : x)) : [m, ...datos]
}
export const eliminarMovimiento = (datos: Movimiento[], id: string) => datos.filter((m) => m.id !== id)

// Solo pesos enteros. Los puntos deben separar grupos completos de tres dígitos.
export function montoCLP(texto: string) {
  const valor = texto.trim().replace(/^\$\s*/, '')
  if (!/^(?:[1-9]\d{0,7}|[1-9]\d{0,2}(?:\.\d{3}){1,2})$/.test(valor)) return null
  const n = Number(valor.replaceAll('.', ''))
  return n <= 99999999 ? n : null
}

export function saludoDelDia(hora: number) {
  return hora < 12 ? 'Buenos días' : hora < 20 ? 'Buenas tardes' : 'Buenas noches'
}
export function contador(valor: number, ms: number) {
  const p = Math.max(0, Math.min(1, ms / 650))
  return Math.round(valor * (1 - (1 - p) ** 3)) || 0
}

const rubros = new Map([
  ['arriendo', 'Vivienda'],
  ['luz', 'Servicios'],
  ['internet', 'Servicios'],
  ['supermercado', 'Alimentación'],
  ['transporte', 'Transporte'],
  ['sueldo', 'Sueldo'],
  ['trabajo extra', 'Trabajo extra'],
])
export function categoria(m: Pick<Movimiento, 'nombre' | 'categoria'>) {
  const nombre = m.nombre.trim()
  return m.categoria?.trim() || rubros.get(nombre.toLowerCase()) || nombre
}
export function informe(datos: Movimiento[], mes: number, tipo: Movimiento['tipo']) {
  const items = datos.filter((m) => m.mes === mes && m.tipo === tipo)
  const total = items.reduce((s, m) => s + m.monto, 0)
  const mapa = new Map<string, number>()
  const fin = periodo(mes).dias
  const semanas = Array.from({ length: Math.ceil(fin / 7) }, (_, i) => ({
    inicio: 7 * i + 1,
    fin: Math.min(7 * i + 7, fin),
    monto: 0,
  }))
  for (const m of items) {
    const clave = categoria(m)
    mapa.set(clave, (mapa.get(clave) ?? 0) + m.monto)
    semanas[Math.floor((m.dia - 1) / 7)].monto += m.monto
  }
  const grupos = Array.from(mapa, ([nombre, monto]) => ({ nombre, monto })).sort(
    (a, b) => b.monto - a.monto,
  )
  return { total, grupos, semanas }
}

export type Deuda = {
  prestamo?: boolean
  id: string
  nombre: string
  monto: number
  cobrar: boolean
  vence: string
}
export function pendienteDe(d: Deuda, datos: Movimiento[]) {
  return datos.reduce((resto, m) => (m.deudaId === d.id ? resto - m.monto : resto), d.monto)
}
export function abonar(datos: Movimiento[], d: Deuda, monto: number, fecha: string, id: string) {
  const dia = leerFecha(fecha)
  if (!dia || monto > pendienteDe(d, datos) || datos.some((m) => m.id === id))
    throw new Error('Abono inválido')
  return guardarMovimiento(datos, {
    ...dia,
    id,
    deudaId: d.id,
    nombre: (d.cobrar ? 'Cobro · ' : 'Pago · ') + d.nombre,
    monto,
    tipo: d.cobrar ? 'ingreso' : 'gasto',
  })
}
export type Presupuesto = { meta: number; reserva: number; limites: Map<string, number> }
export function planInicial(mes: number): Presupuesto {
  return {
    meta: 500000,
    reserva: mes === 1 ? 50000 : 0,
    limites: new Map([
      ['Alimentación', 100000],
      ['Transporte', 40000],
    ]),
  }
}

export const previstos: Movimiento[] = [
  { id: 'prev-ene', nombre: 'Luz', monto: 32000, dia: 18, mes: 0, tipo: 'gasto' },
  { id: 'prev-feb', nombre: 'Arriendo', monto: 120000, dia: 28, mes: 1, tipo: 'gasto' },
]
export function porPagar(programados: Movimiento[], datos: Movimiento[], mes: number) {
  const pagados = new Set(datos.map((m) => m.pagoId))
  return programados.filter((p) => p.mes === mes && !pagados.has(p.id)).sort((a, b) => a.dia - b.dia)
}
export function registrarPago(datos: Movimiento[], p: Movimiento) {
  if (datos.some((m) => m.pagoId === p.id)) return datos
  if (p.tipo !== 'gasto' || !p.id || p.deudaId || p.pagoId) throw new Error('Pago inválido')
  return guardarMovimiento(datos, { ...p, id: 'pagado-' + p.id, pagoId: p.id })
}
export const principal = 'Principal'
export type Traspaso = {
  id: string
  origen: string
  destino: string
  mes: number
  dia: number
  monto: number
}
export function saldosPorCuenta(
  cuentas: string[],
  datos: Movimiento[],
  traspasos: Traspaso[],
  mes: number,
  cambios: ApunteCambio[] = [],
) {
  const saldos = new Map(cuentas.map((k) => [k, 0]))
  function sumar(k: string, n: number) {
    const total = (saldos.get(k) ?? NaN) + n
    if (!Number.isSafeInteger(total)) throw new Error('Cuenta o saldo inválido')
    saldos.set(k, total)
  }
  for (const m of datos)
    if (m.mes <= mes) sumar(m.cuenta ?? principal, m.tipo === 'ingreso' ? m.monto : -m.monto)
  for (const t of traspasos)
    if (t.mes <= mes) {
      sumar(t.origen, -t.monto)
      sumar(t.destino, t.monto)
    }
  for (const m of cambios) if (m.mes <= mes) sumar(principal, m.neto)
  return saldos
}
export function transferir(
  cuentas: string[],
  datos: Movimiento[],
  traspasos: Traspaso[],
  t: Traspaso,
  cambios: ApunteCambio[] = [],
) {
  if (
    !t.id ||
    traspasos.some((x) => x.id === t.id) ||
    t.origen === t.destino ||
    !cuentas.includes(t.origen) ||
    !cuentas.includes(t.destino) ||
    !Number.isSafeInteger(t.monto) ||
    t.monto < 1 ||
    t.monto > 9999999999 ||
    !Number.isInteger(t.mes) ||
    !Number.isInteger(t.dia) ||
    t.dia < 1 ||
    t.dia > periodo(t.mes).dias
  )
    throw new Error('Transferencia inválida')
  const nuevas = [t, ...traspasos]
  comprobarFondos(cuentas, datos, nuevas, cambios)
  return nuevas
}

// Agrupar por jornada evita que el orden de captura altere el saldo de cierre.
// Cada traspaso se verifica en su fecha, también al editar o revertir el historial.
export function comprobarFondos(
  cuentas: string[],
  datos: Movimiento[],
  traspasos: Traspaso[],
  cambios: ApunteCambio[] = [],
  retiro?: { cuenta: string; desde: FechaCorta },
) {
  const saldos = new Map(cuentas.map((k) => [k, 0]))
  const dias = new Map<number, Map<string, { neto: number; salida: boolean }>>()
  function apuntar(m: { dia: number; mes: number }, k: string, n: number, salida = false) {
    if (!saldos.has(k) || !Number.isSafeInteger(n)) throw new Error('Cuenta o importe inválido')
    const clave = m.mes * 32 + m.dia
    if (!dias.has(clave)) dias.set(clave, new Map())
    const fila = dias.get(clave)!
    const v = fila.get(k) ?? { neto: 0, salida: false }
    fila.set(k, { neto: v.neto + n, salida: salida || v.salida })
  }
  for (const m of datos) apuntar(m, m.cuenta ?? principal, m.tipo === 'ingreso' ? m.monto : -m.monto)
  for (const t of traspasos) {
    apuntar(t, t.origen, -t.monto, true)
    apuntar(t, t.destino, t.monto)
  }
  for (const m of cambios) apuntar(m, principal, m.neto, m.neto < 0)
  if (retiro) apuntar(retiro.desde, retiro.cuenta, 0)
  for (const [dia, fila] of [...dias].sort(([a], [b]) => a - b)) {
    for (const [k, { neto, salida }] of fila) {
      const total = saldos.get(k)! + neto
      if (!Number.isSafeInteger(total)) throw new Error('Total fuera de rango')
      if (total < 0 && salida)
        throw new Error('Saldo insuficiente para una transferencia de esa fecha o posterior.')
      if (total < 0 && retiro && k === retiro.cuenta && dia >= retiro.desde.mes * 32 + retiro.desde.dia)
        throw new Error('Ya usaste esos fondos.')
      saldos.set(k, total)
    }
  }
}
export const normalizar = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')

export const divisas = {
  CLP: 'Peso chileno',
  USD: 'Dólar estadounidense',
  UYU: 'Peso uruguayo',
  CUP: 'Peso cubano',
  EUR: 'Euro',
  MXN: 'Peso mexicano',
  COP: 'Peso colombiano',
  ARS: 'Peso argentino',
  PEN: 'Sol peruano',
  BRL: 'Real brasileño',
  DOP: 'Peso dominicano',
  VES: 'Bolívar venezolano',
  BOB: 'Boliviano',
  PYG: 'Guaraní paraguayo',
  CRC: 'Colón costarricense',
  GTQ: 'Quetzal guatemalteco',
  HNL: 'Lempira hondureño',
  NIO: 'Córdoba nicaragüense',
  CAD: 'Dólar canadiense',
  GBP: 'Libra esterlina',
} as const
export type Moneda = keyof typeof divisas
export const codigos = Object.keys(divisas) as Moneda[]
export const unidad = (m: Moneda) => (m === 'CLP' || m === 'PYG' ? 1 : 100)
export const editable = (n: number, m: Moneda) =>
  unidad(m) === 1 ? String(n) : Math.floor(n / 100) + ',' + String(n % 100).padStart(2, '0')
export function leerAhorro(texto: string, moneda: Moneda) {
  const v = texto.trim()
  if (unidad(moneda) === 1) return v === '0' ? 0 : montoCLP(v)
  const partes = /^(0|[1-9]\d{0,7})(?:[.,](\d{1,2}))?$/.exec(v)
  return partes ? Number(partes[1]) * 100 + Number((partes[2] ?? '').padEnd(2, '0')) : null
}
export function mostrarAhorro(n: number, moneda: Moneda) {
  if (!Number.isSafeInteger(n)) throw new Error('Monto fuera de rango')
  if (moneda === 'CLP') return pesos(n)
  const v = Math.abs(n),
    factor = unidad(moneda)
  return (
    (n < 0 ? '−' : '') +
    (moneda === 'USD' ? 'US$' : moneda + ' ') +
    pesos(Math.floor(v / factor)).slice(1) +
    (factor === 1 ? '' : ',' + String(v % 100).padStart(2, '0'))
  )
}
export function ocurrencia(plantilla: Movimiento, mes: number) {
  if (mes < plantilla.mes) return null
  return {
    ...plantilla,
    id: 'mensual-' + plantilla.id + '-' + mes,
    mes,
    dia: Math.min(plantilla.dia, periodo(mes).dias),
  }
}
export function registrarMes(datos: Movimiento[], plantilla: Movimiento, mes: number) {
  const m = ocurrencia(plantilla, mes)
  return !m || datos.some((x) => x.id === m.id) ? datos : guardarMovimiento(datos, m)
}

// Se compara el porcentaje utilizado. Se muestran los pesos que quedan para esa categoría.
export function limiteDestacado(plan: Presupuesto, lista: Movimiento[]) {
  const usados = new Map<string, number>()
  for (const m of lista) {
    if (m.tipo === 'gasto') {
      const k = categoria(m)
      usados.set(k, (usados.get(k) ?? 0) + m.monto)
    }
  }
  let destacado: { nombre: string; resta: number; fraccion: number } | undefined
  for (const [nombre, limite] of plan.limites) {
    if (limite <= 0) continue
    const gasto = usados.get(nombre) ?? 0
    if (!destacado || gasto / limite > destacado.fraccion)
      destacado = { nombre, resta: limite - gasto, fraccion: gasto / limite }
  }
  return destacado
}

export function mismoGasto(
  datos: Movimiento[],
  nuevo: Pick<Movimiento, 'mes' | 'dia' | 'monto' | 'nombre'>,
) {
  const clave = (s: string) => normalizar(s).replace(/\s+/g, ' ')
  const nombre = clave(nuevo.nombre)
  return (
    !!nombre &&
    datos.some(
      (m) =>
        m.tipo === 'gasto' &&
        m.mes === nuevo.mes &&
        m.dia === nuevo.dia &&
        m.monto === nuevo.monto &&
        clave(m.nombre) === nombre,
    )
  )
}

export type FechaCorta = { mes: number; dia: number }
export const hoyDemo: FechaCorta = { mes: 1, dia: 18 }
export const compararFecha = (a: FechaCorta, b: FechaCorta) => a.mes - b.mes || a.dia - b.dia
export const vencido = (m: FechaCorta, hoy = hoyDemo) => compararFecha(m, hoy) < 0
export type Cambio = FechaCorta & {
  id: string
  desde: Moneda
  hacia: Moneda
  entregado: number
  recibido: number
}
export type ApunteCambio = FechaCorta & { neto: number }
export type Libro = {
  cuentas: string[]
  datos: Movimiento[]
  traspasos: Traspaso[]
  agenda: Movimiento[]
  plantillas: Movimiento[]
  deudas: Deuda[]
  planes: Record<number, Presupuesto>
}
export type Libros = Partial<Record<Moneda, Libro>>
export function libroDe(libros: Libros, m: Moneda): Libro {
  return (
    libros[m] ?? {
      cuentas: [principal],
      datos: m === 'CLP' ? demo : [],
      traspasos: [],
      agenda: m === 'CLP' ? previstos : [],
      plantillas: [],
      deudas: [],
      planes: {},
    }
  )
}
export function apuntes(cambios: Cambio[], moneda: Moneda): ApunteCambio[] {
  return cambios
    .filter((x) => x.desde === moneda || x.hacia === moneda)
    .map((c) => ({ mes: c.mes, dia: c.dia, neto: c.desde === moneda ? -c.entregado : c.recibido }))
}
export function revisarCambios(libros: Libros, cambios: Cambio[]) {
  const ids = new Set<string>(),
    monedas = new Set<Moneda>()
  for (const c of cambios) {
    if (
      !c.id ||
      ids.has(c.id) ||
      !codigos.includes(c.desde) ||
      !codigos.includes(c.hacia) ||
      c.desde === c.hacia ||
      !Number.isInteger(c.mes) ||
      !Number.isInteger(c.dia) ||
      c.dia < 1 ||
      c.dia > periodo(c.mes).dias ||
      ![c.entregado, c.recibido].every((n) => Number.isSafeInteger(n) && n > 0 && n <= 9999999999)
    )
      throw new Error('Cambio inválido')
    ids.add(c.id)
    monedas.add(c.desde)
    monedas.add(c.hacia)
  }
  for (const m of monedas) {
    const l = libroDe(libros, m)
    comprobarFondos(l.cuentas, l.datos, l.traspasos, apuntes(cambios, m))
  }
  return cambios
}
export function pendientesHasta(agenda: Movimiento[], datos: Movimiento[], mes: number) {
  const pagados = new Set(datos.filter((m) => m.mes <= mes).map((m) => m.pagoId))
  return agenda.filter((p) => p.mes <= mes && !pagados.has(p.id)).sort(compararFecha)
}
export function posicion(
  l: Libro,
  mes: number,
  reserva: number,
  cambios: ApunteCambio[] = [],
  hoy = hoyDemo,
) {
  const corte = mes === hoy.mes ? hoy : { mes, dia: periodo(mes).dias }
  const hasta = (m: FechaCorta) => compararFecha(m, corte) <= 0
  const visibles = l.datos.filter(hasta)
  const real = resumen(visibles, mes)
  const sumar = (cs: ApunteCambio[]) => cs.reduce((s, x) => s + x.neto, 0)
  const cambioActual = sumar(cambios.filter(hasta))
  const saldo = real.saldo + cambioActual
  const pagos = pendientesHasta(l.agenda, visibles, mes)
  const pendientes = pagos.reduce((s, p) => s + p.monto, 0)
  const cierre = resumen(l.datos, mes).saldo + sumar(cambios.filter((m) => m.mes <= mes))
  const porPagarAlCierre = pendientesHasta(l.agenda, l.datos, mes).reduce((s, p) => s + p.monto, 0)
  return {
    saldo,
    pagos,
    pendientes,
    disponible: saldo - pendientes - reserva,
    proyeccion: cierre - porPagarAlCierre - reserva,
    corte,
    visibles,
    real,
    cambioActual,
    cierre,
  }
}

// Inicializar CLP explícitamente evita que aparezcan los ejemplos al cambiar de moneda.
export function librosIniciales(ejemplo: boolean): Libros {
  return ejemplo ? {} : { CLP: { ...libroDe({}, 'CLP'), datos: [], agenda: [] } }
}
