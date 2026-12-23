export type Movimiento = {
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
