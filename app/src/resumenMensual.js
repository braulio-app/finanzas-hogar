// Recibe el calendario ordenado de App. El saldo negativo también se arrastra.
export function resumenMensual(meses, movimientos, inicial, validarCLP = false) {
  function comprobar(valor) {
    if (validarCLP && !Number.isSafeInteger(valor)) {
      throw new Error('El total supera la precisión permitida en pesos.')
    }
    return valor
  }
  const resultado = Object.fromEntries(meses.map(mes => [mes, { ingresos: 0, gastos: 0 }]))
  for (const m of movimientos) {
    const mes = m.fecha?.slice(0, 7)
    if (!Object.hasOwn(resultado, mes) || m.eliminado === true) continue
    const fila = resultado[mes]
    if (m.tipo === 'ingreso') fila.ingresos = comprobar(fila.ingresos + Number(m.monto))
    if (m.tipo === 'gasto') fila.gastos = comprobar(fila.gastos + Number(m.monto))
  }
  let saldo = comprobar(inicial)
  for (const mes of meses) {
    const fila = resultado[mes]
    fila.saldoInicial = saldo
    fila.diferencia = fila.ingresos - fila.gastos
    saldo = comprobar(comprobar(saldo + fila.ingresos) - fila.gastos)
    fila.saldoFinal = saldo
  }
  return resultado
}
