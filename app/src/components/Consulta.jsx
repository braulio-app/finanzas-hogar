import { useEffect, useRef, useState } from 'react'
import App from '../App.jsx'
import { memoriaConfirmada } from '../demostracion.js'
import './Consulta.css'

const categorias = {
  gasto: ['Alimentación', 'Agua', 'Luz', 'Transporte', 'Otros'],
  ingreso: ['Sueldo', 'Venta', 'Otros'],
}

function Resumen({ vista, panel }) {
  const [almacen] = useState(() => memoriaConfirmada(vista))
  return <App almacen={almacen} demostracion soloConsulta panelPrueba={panel} />
}

const pesos = n => n.toLocaleString('es-CL') + ' CLP'

function Presupuesto({ contexto, plan, abrir }) {
  const { mes, nombre, categorias, gastos, porcentajeMeta } = contexto
  const limites = Object.entries(plan.limites).filter(([, limite]) => limite > 0)
  const total = limites.reduce((suma, [, limite]) => suma + limite, 0)
  return <section className="plan-prueba" aria-label="Presupuesto mensual">
    <h2>Presupuesto · {nombre}</h2>
    <p>{plan.meta ? `Meta de ahorro de ${pesos(plan.meta)} · ${porcentajeMeta}% alcanzado` : 'Sin meta de ahorro'}</p>
    {limites.length ? <>
      <strong>Presupuesto por categorías · {pesos(total)}</strong>
      {limites.map(([categoria, limite]) => {
        const gastado = gastos.find(g => g.nombre === categoria)?.total ?? 0
        return <div className="limite-prueba" key={categoria}>
          <span>{categoria} · {pesos(gastado)} de {pesos(limite)}</span>
          <strong className={gastado > limite ? 'exceso' : ''}>
            {gastado > limite ? 'Exceso de ' + pesos(gastado - limite) : 'Disponible ' + pesos(limite - gastado)}
          </strong>
        </div>
      })}
    </> : <p>Sin límites por categoría</p>}
    <button className="boton-secundario" onClick={() => abrir({
      accion: 'Presupuesto', original: { ...plan, mes }, nombre, categorias,
    })}>Editar presupuesto</button>
  </section>
}

function CamposPlan({ datos, cambiar, categorias }) {
  return <>
    <p>Usa pesos enteros. Deja el campo vacío o en cero para quitar la meta o el límite.</p>
    <label>Meta de ahorro en CLP
      <input type="number" min="0" max="100000000" step="1" value={datos.meta || ''}
        onChange={e => cambiar({ ...datos, meta: e.target.value })} />
    </label>
    <div className="campos-plan">
      {categorias.map(c => <label key={c}>{c}
        <input aria-label={'Límite de ' + c} type="number" min="0" max="100000000" step="1"
          value={datos.limites[c] ?? ''}
          onChange={e => cambiar({ ...datos, limites: { ...datos.limites, [c]: e.target.value } })} />
      </label>)}
    </div>
  </>
}

function Editor({ original, accion, guardar, cerrar, conectado, categorias: opciones, nombre }) {
  const modal = useRef(null)
  const [datos, cambiar] = useState(original)
  const [estado, marcar] = useState('inicio')
  const ocupado = estado === 'guardando'
  const conflicto = estado === 'conflicto'
  const reintento = estado === 'reintentar'
  const papelera = accion === 'Eliminar' || accion === 'Restaurar'
  const plan = accion === 'Presupuesto'
  const titulo = plan ? 'Presupuesto · ' + nombre : papelera ? accion + ' movimiento' : accion + ' ' + datos.tipo

  useEffect(() => {
    const dialogo = modal.current
    dialogo.showModal()
    return () => dialogo.close()
  }, [])

  async function enviar(evento) {
    evento.preventDefault()
    if (!conectado || ocupado || conflicto) return
    marcar('guardando')
    try {
      if (plan) {
        const limites = Object.fromEntries(Object.entries(datos.limites)
          .filter(([, valor]) => Number(valor) > 0).map(([c, valor]) => [c, Number(valor)]))
        await guardar({ ...datos, meta: Number(datos.meta), limites })
      } else {
        await guardar({ ...datos, monto: Number(datos.monto), eliminado: accion === 'Eliminar' })
      }
      cerrar()
    } catch (error) {
      marcar(error.message === 'Conflicto de versión.' ? 'conflicto' : 'reintentar')
    }
  }

  return <dialog className="editor-prueba" ref={modal} aria-labelledby="titulo-editor"
    onCancel={e => { e.preventDefault(); if (!ocupado) cerrar() }}>
    <h2 id="titulo-editor">{titulo}</h2>
    <form onSubmit={enviar}>
      {!conectado ? <p role="status">Esperando conexión. Conservamos el borrador en esta pestaña.</p> :
        papelera ? <p>{datos.nombre} · {datos.monto.toLocaleString('es-CL')} CLP · {datos.fecha}</p> :
          <fieldset disabled={ocupado || reintento || conflicto}>
            {plan ? <CamposPlan datos={datos} cambiar={cambiar} categorias={opciones} /> : <>
            <label>Categoría
              <select value={datos.categoria} onChange={e => cambiar({ ...datos,
                categoria: e.target.value, nombre: e.target.value + ' de ejemplo' })}>
                {categorias[datos.tipo].map(c => <option key={c}>{c}</option>)}
              </select>
            </label>
            <label>Monto ficticio en CLP
              <input type="number" required min="1" max="100000000" step="1" value={datos.monto}
                onChange={e => cambiar({ ...datos, monto: e.target.value })} />
            </label>
            <label>Fecha de enero de 2026
              <input type="date" required min="2026-01-01" max="2026-01-31" value={datos.fecha}
                onChange={e => cambiar({ ...datos, fecha: e.target.value })} />
            </label>
            </>}
          </fieldset>}
      {conflicto && <p role="alert">Otra pestaña cambió el {plan ? 'presupuesto' : 'movimiento'}. Cierra y revisa la versión actual.</p>}
      {reintento && <p role="alert">No se confirmó el cambio. Reintenta con los mismos datos.</p>}
      {!conflicto && <button className="guardar" disabled={!conectado || ocupado}>
        {ocupado ? 'Guardando…' : reintento ? 'Reintentar' : papelera ? accion : 'Guardar'}
      </button>}
      <button type="button" className="boton-secundario" disabled={ocupado} onClick={cerrar}>
        {conflicto ? 'Cerrar' : 'Cancelar'}
      </button>
    </form>
  </dialog>
}

export default function Consulta({ vista, guardar, guardarPlan }) {
  const [editor, abrir] = useState(null)
  const conectado = vista.estado === 'listo'
  function nuevo(tipo) {
    const categoria = categorias[tipo][0]
    abrir({ accion: 'Registrar', original: {
      id: crypto.randomUUID(), version: 0, tipo, categoria, nombre: categoria + ' de ejemplo',
      monto: '', fecha: '2026-01-01',
    } })
  }

  const panel = {
    acciones: <div className="acciones-v2">
      <button className="registrar-gasto-v2" onClick={() => nuevo('gasto')}>Registrar gasto</button>
      <button className="registrar-ingreso-v2" onClick={() => nuevo('ingreso')}>Registrar ingreso</button>
    </div>,
    presupuesto: contexto => vista.presupuestos[contexto.mes] &&
      <Presupuesto contexto={contexto} plan={vista.presupuestos[contexto.mes]} abrir={abrir} />,
    controles: m => <div className="controles-prueba">
      {['Editar', 'Eliminar'].map(accion => <button key={accion} aria-label={accion + ' ' + m.nombre}
        onClick={() => abrir({ accion, original: m })}>{accion}</button>)}
    </div>,
  }

  return <>
    {conectado ? <>
      <Resumen key={vista.revision} vista={vista} panel={panel} />
      {vista.eliminados.length > 0 && <section className="app papelera-prueba">
        <h2>Papelera</h2>
        {vista.eliminados.map(m => <div className="controles-prueba" key={m.id}>
          {m.nombre} · {m.monto.toLocaleString('es-CL')} CLP · {m.fecha}
          <button onClick={() => abrir({ accion: 'Restaurar', original: m })}>Restaurar</button>
        </div>)}
      </section>}
    </> : <p role="status">Esperando confirmación del emulador…</p>}
    {editor && <Editor {...editor} conectado={conectado} guardar={editor.accion === 'Presupuesto' ? guardarPlan : guardar} cerrar={() => abrir(null)} />}
  </>
}
