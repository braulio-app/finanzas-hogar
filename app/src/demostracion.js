export function ejemplo(hoy = new Date()) {
  const mes = hoy.getFullYear() + '-' + String(hoy.getMonth() + 1).padStart(2, '0')
  const fecha = mes + '-01'
  return {
    tipo: 'finanzas-hogar-respaldo', version: 1,
    datos: {
      saldoInicialBase: 10000, meses: [mes], metasPorMes: {}, limitesPorMes: {},
      movimientos: [
        { id: 1, nombre: 'Venta de ejemplo', fecha, tipo: 'ingreso', categoria: 'Venta', monto: 50000 },
        { id: 2, nombre: 'Agua de ejemplo', fecha, tipo: 'gasto', categoria: 'Agua', monto: 12000 },
      ],
    },
  }
}

export function memoria({ meses, movimientos, saldoInicialBase, metasPorMes, limitesPorMes }) {
  const valores = new Map(Object.entries({
    finanzas_guia_inicial_vista: true,
    movimientos, finanzas_meses: meses, finanzas_mes_seleccionado: meses[0],
    finanzas_saldo_inicial: saldoInicialBase, finanzas_metas_por_mes: metasPorMes,
    finanzas_limites_por_mes: limitesPorMes, finanzas_ultimo_mes_real: meses[0],
  }).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]))
  return {
    getItem: clave => valores.get(clave) ?? null,
    setItem: (clave, valor) => valores.set(clave, String(valor)),
  }
}

// La vista confirmada se proyecta en memoria sin consultar el navegador.
export function memoriaConfirmada(vista) {
  const meses = Object.keys(vista.presupuestos ?? {}).sort()
  if (vista.estado !== 'listo' || !meses.length) throw new Error('No hay meses confirmados.')
  return memoria({
    meses, movimientos: vista.movimientos, saldoInicialBase: vista.saldoInicialBase,
    metasPorMes: Object.fromEntries(meses.map(m => [m, vista.presupuestos[m].meta])),
    limitesPorMes: Object.fromEntries(meses.map(m => [m, vista.presupuestos[m].limites])),
  })
}
