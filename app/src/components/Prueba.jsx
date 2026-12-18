import { useEffect, useRef, useState } from 'react'
import { initializeApp, deleteApp } from 'firebase/app'
import { connectFirestoreEmulator, initializeFirestore, terminate } from 'firebase/firestore'
import { almacenPrivado } from '../firebase/almacen.js'
import { crearEmuladores } from '../firebase/emuladores.js'
import Consulta from './Consulta.jsx'
import { ejemplo } from '../demostracion.js'
import { resumenMensual } from '../resumenMensual.js'
import './Acceso.css'

const pesos = valor => valor.toLocaleString('es-CL') + ' CLP'
const gasto = {
  nombre: 'Agua de ejemplo', fecha: '2026-01-10', tipo: 'gasto', categoria: 'Agua', monto: 1200,
}

// Fecha fija para que el reintento siga usando la misma copia al cambiar de mes.
const copia = ejemplo(new Date(2026, 0, 1))
const { meses, movimientos, saldoInicialBase } = copia.datos
const esperado = resumenMensual(meses, movimientos, saldoInicialBase, true)[meses[0]]

function Cuenta({ uid, salir, emuladores }) {
  const cliente = useRef(null)
  const [vista, mostrar] = useState({ estado: 'cargando' })
  const [consulta, abrir] = useState(false)
  const [aceptado, aceptar] = useState(false)
  const [ocupado, ocupar] = useState(false)
  const [pendiente, guardar] = useState(null)
  const [aviso, avisar] = useState('')

  useEffect(() => {
    let cancelado = false
    let cerrar
    queueMicrotask(() => {
      if (cancelado) return
      if (emuladores) {
        try {
          const enlace = emuladores.vincular(uid, datos => {
            if (!cancelado) mostrar(anterior => ({ ...datos, revision: (anterior.revision ?? 0) + 1 }))
          })
          cliente.current = enlace.almacen
          cerrar = () => {
            cliente.current = null
            enlace.detener()
          }
        } catch {
          mostrar({ estado: 'error' })
        }
        return
      }
      const app = initializeApp({ projectId: 'demo-finanzas-hogar' }, crypto.randomUUID())
      const db = initializeFirestore(app, {})
      connectFirestoreEmulator(db, '127.0.0.1', 8787, {
        mockUserToken: { sub: uid, firebase: { sign_in_provider: 'google.com' } },
      })
      let actual = uid
      const almacen = almacenPrivado(db, () => actual)
      cliente.current = almacen
      const detener = almacen.sincronizar(fn => {
        fn(uid)
        return () => {}
      }, datos => {
        if (actual) mostrar(datos)
      })
      cerrar = () => {
        actual = null
        cliente.current = null
        detener()
        void terminate(db).then(() => deleteApp(app))
      }
    })
    return () => {
      cancelado = true
      cerrar?.()
    }
  }, [uid, emuladores])

  async function ejecutar(accion) {
    if (ocupado || !cliente.current) return
    ocupar(true)
    avisar('')
    try {
      await accion(cliente.current)
      guardar(null)
    } catch (error) {
      const conflicto = error.message === 'Conflicto de versión.'
      guardar(conflicto ? null : () => accion)
      avisar(conflicto ? 'Otro dispositivo hizo un cambio. Revisa la lista.' :
        'No se pudo confirmar el cambio. Reintenta con la misma operación.')
    } finally {
      ocupar(false)
    }
  }

  async function importar(almacen) {
    const resultado = await almacen.importar(copia, { uid, aceptado })
    if (resultado.verificados !== movimientos.length + meses.length + 1) {
      throw new Error('Copia sin verificar.')
    }
  }

  const bloqueado = ocupado || Boolean(pendiente)
  const listo = vista.estado === 'listo'
  const inicial = vista.estado === 'sin-inicializar'
  if (consulta && (listo || vista.estado === 'sin-confirmar')) return <>
    <aside className="aviso-demo">Emulador · Usa solo datos ficticios
      <button onClick={() => abrir(false)}>Volver a la prueba</button>
      <button onClick={salir}>Salir de la prueba</button>
    </aside>
    <Consulta vista={vista} guardarPlan={({ mes, meta, limites, version }) => {
      if (!cliente.current) throw new Error('La sesión ha cambiado.')
      return cliente.current.guardarMes(mes, meta, limites, version)
    }} guardar={movimiento => {
      if (!cliente.current) throw new Error('La sesión ha cambiado.')
      return cliente.current.guardarMovimiento(movimiento.id, movimiento, movimiento.version)
    }} />
  </>

  return <Marco>
    <h2>{emuladores ? 'Sesión de prueba' : 'Cuenta ' + uid.slice(-1)}</h2>
    {inicial && emuladores && <>
      <h3>Revisar copia de enero de 2026</h3>
      <p>Saldo inicial {pesos(saldoInicialBase)} · Ingresos {pesos(esperado.ingresos)} · Gastos {pesos(esperado.gastos)}</p>
      <p>Saldo esperado <strong>{pesos(esperado.saldoFinal)}</strong></p>
      <label>
        <input type="checkbox" checked={aceptado} disabled={bloqueado}
          onChange={e => aceptar(e.target.checked)} />
        Acepto importar los dos movimientos ficticios a esta cuenta de prueba.
      </label>
      <button disabled={!aceptado || bloqueado} onClick={() => ejecutar(importar)}>Importar ejemplo</button>
      <p>O empieza con un saldo sin movimientos.</p>
    </>}
    {inicial && <button disabled={bloqueado} onClick={() => ejecutar(a => a.guardarSaldo(10000, 0))}>
      Crear saldo ficticio de 10.000 CLP
    </button>}
    {!inicial && !listo && <p role="status">{vista.estado === 'error'
      ? 'No se pudo leer la cuenta. Sal y vuelve a entrar.'
      : 'Esperando confirmación del emulador…'}</p>}
    {listo && <>
      <p role="status">Saldo sincronizado de enero de 2026 · {pesos(vista.resumen['2026-01']?.saldoFinal ?? vista.saldoInicialBase)}</p>
      {emuladores && vista.resumen[meses[0]] &&
        <button disabled={bloqueado} onClick={() => abrir(true)}>Ver panel sincronizado</button>}
      <button disabled={bloqueado} onClick={() => {
        const id = crypto.randomUUID()
        ejecutar(a => a.guardarMovimiento(id, gasto, 0))
      }}>Añadir gasto de 1.200 CLP en enero</button>
      {[...vista.movimientos, ...vista.eliminados].map(m =>
        <div key={m.id} style={{ marginTop: 16 }}>
          <strong>{m.eliminado && 'Papelera · '}{m.nombre} · {pesos(m.monto)}</strong>
          <button disabled={bloqueado} onClick={() => ejecutar(a =>
            a.guardarMovimiento(m.id, { ...m, eliminado: !m.eliminado }, m.version))}>
            {m.eliminado ? 'Restaurar' : 'Mover a papelera'}
          </button>
        </div>)}
    </>}
    {aviso && <p role="alert">{aviso}</p>}
    {pendiente && (listo || inicial) &&
      <button disabled={ocupado} onClick={() => ejecutar(pendiente)}>Reintentar</button>}
    <button onClick={salir}>Salir de la prueba</button>
  </Marco>
}

function PruebaGoogle({ emuladores }) {
  const [uid, elegir] = useState(undefined)
  const [pendiente, esperar] = useState(false)
  const [error, avisar] = useState('')
  useEffect(() => emuladores.observar(elegir), [emuladores])

  async function cambiar(letra) {
    if (pendiente) return
    esperar(true)
    avisar('')
    try {
      if (uid) await emuladores.cerrar()
      else await emuladores.simularGoogle('google-' + letra)
    } catch {
      avisar('No se pudo confirmar la sesión. Comprueba el emulador de autenticación.')
    } finally {
      esperar(false)
    }
  }

  if (uid && !pendiente) return <>
    {error && <p role="alert">{error}</p>}
    <Cuenta key={uid} uid={uid} salir={cambiar} emuladores={emuladores} />
  </>
  return <Marco>
    {error && <p role="alert">{error}</p>}
    {pendiente || uid === undefined ? <p role="status">Verificando sesión…</p> :
        ['A', 'B'].map(letra => <button key={letra} onClick={() => cambiar(letra)}>
          Simular Google {letra}
        </button>)}
  </Marco>
}

let entornoLocal

export default function Prueba() {
  const [uid, elegir] = useState(null)
  const [entorno, activar] = useState(null)
  function probarGoogle() {
    entornoLocal ??= crearEmuladores()
    activar(entornoLocal)
  }
  if (entorno) return <PruebaGoogle emuladores={entorno} />
  if (uid) return <Cuenta key={uid} uid={uid} salir={() => elegir(null)} />
  return <Marco>
    {['A', 'B'].map(letra => <button key={letra} onClick={() => elegir('prueba-' + letra)}>
      Cuenta {letra}
    </button>)}
    <button onClick={probarGoogle}>Probar autenticación local</button>
  </Marco>
}

function Marco({ children }) {
  return <main className="acceso">
    <section>
      <img className="acceso-logo" src="/pwa-192x192.png" alt="" />
      <h1>Prueba de sincronización</h1>
      <p>Solo datos ficticios · Emulador local</p>
      {children}
      <small>Abre esta página en dos pestañas y elige la misma cuenta para ver los cambios. Las cuentas de prueba son compartidas.</small>
    </section>
  </main>
}
