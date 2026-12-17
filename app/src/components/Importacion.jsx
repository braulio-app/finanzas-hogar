import { useState } from 'react'
import App from '../App.jsx'
import { resumenMensual } from '../resumenMensual.js'

function ejemplo() {
  const hoy = new Date()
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

function memoria({ meses, movimientos, saldoInicialBase, metasPorMes, limitesPorMes }) {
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

// Sin adaptador se practica exclusivamente en memoria con una copia ficticia.
export default function Importacion({ uid, salir, cerrando, error, importar }) {
  const [copia] = useState(ejemplo)
  const [aceptado, aceptar] = useState(false)
  const [estado, cambiar] = useState('inicio')
  const [almacen, mostrar] = useState(null)
  const { meses, movimientos, saldoInicialBase } = copia.datos
  const saldo = resumenMensual(meses, movimientos, saldoInicialBase, true)[meses[0]].saldoFinal
  const ocupado = estado === 'procesando' || cerrando
  const cierre = <>
    <button type="button" disabled={ocupado} onClick={salir}>Cerrar sesión</button>
    {error && <p role="alert">{error}</p>}
  </>

  async function confirmar() {
    if (!aceptado || ocupado) return
    cambiar('procesando')
    try {
      if (importar) {
        const resultado = await importar(copia, { aceptado, uid })
        if (resultado.verificados !== movimientos.length + meses.length + 1) throw new Error()
      }
      mostrar(memoria(copia.datos))
      cambiar('listo')
    } catch {
      cambiar('recuperar')
    }
  }

  if (almacen) return <>
    <aside className="aviso-demo">Demostración temporal · Usa solo datos ficticios. {cierre}</aside>
    <App almacen={almacen} demostracion />
  </>

  return <main className="acceso">
    <section aria-labelledby="titulo-demo">
      <img className="acceso-logo" src="/pwa-192x192.png" alt="" />
      <h1 id="titulo-demo">Finanzas del Hogar</h1>
      <p role="status">Sesión iniciada con Google.</p>
      {estado === 'inicio' ?
        <button disabled={ocupado} onClick={() => cambiar('revisar')}>Probar con datos ficticios</button> :
        <>
          <h2>Revisar copia de ejemplo</h2>
          <p>2 movimientos · Saldo final {saldo.toLocaleString('es-CL')} CLP</p>
          <label>
            <input type="checkbox" disabled={ocupado} checked={aceptado}
              onChange={e => aceptar(e.target.checked)} />
            Acepto cargar este ejemplo en la sesión actual.
          </label>
          {estado === 'recuperar' && <p role="alert">No pudimos verificar la copia. Conserva el original y reintenta con la misma cuenta.</p>}
          <button disabled={!aceptado || ocupado} onClick={confirmar}>
            {estado === 'recuperar' ? 'Reintentar verificación' : ocupado ? 'Verificando…' : 'Abrir demostración'}
          </button>
          <button disabled={ocupado} onClick={() => { aceptar(false); cambiar('inicio') }}>Cancelar</button>
        </>}
      {cierre}
      <small>Tus movimientos reales quedan fuera de esta prueba. Los cambios de la demostración se pierden al recargar o cerrar sesión.</small>
    </section>
  </main>
}
