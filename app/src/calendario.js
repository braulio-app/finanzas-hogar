export function moverMes(mes, cantidad) {
  const [anio, numeroMes] =
    mes.split('-').map(Number)

  const fecha = new Date(
    anio,
    numeroMes - 1 + cantidad,
    1
  )

  return `${fecha.getFullYear()}-${String(
    fecha.getMonth() + 1
  ).padStart(2, '0')}`
}

export function ultimoDiaDelMes(mes) {
  const [anio, numeroMes] =
    mes.split('-').map(Number)

  const dia = new Date(
    anio,
    numeroMes,
    0
  ).getDate()

  return `${mes}-${String(
    dia
  ).padStart(2, '0')}`
}
