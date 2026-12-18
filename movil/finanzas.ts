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
