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

function Editor({ original, accion, guardar, cerrar, conectado }) {
  const modal = useRef(null)
  const [datos, cambiar] = useState(original)
  const [estado, marcar] = useState('inicio')
  const ocupado = estado === 'guardando'
  const conflicto = estado === 'conflicto'
  const reintento = estado === 'reintentar'
  const papelera = accion === 'Eliminar' || accion === 'Restaurar'
  const titulo = papelera ? accion + ' movimiento' : accion + ' ' + datos.tipo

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
      await guardar({ ...datos, monto: Number(datos.monto), eliminado: accion === 'Eliminar' })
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
          </fieldset>}
      {conflicto && <p role="alert">Otra pestaña cambió el movimiento. Cierra y revisa la versión actual.</p>}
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

export default function Consulta({ vista, guardar }) {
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
    {editor && <Editor {...editor} conectado={conectado} guardar={guardar} cerrar={() => abrir(null)} />}
  </>
}
