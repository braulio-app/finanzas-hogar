import { useEffect, useRef, useState } from 'react'
import { initializeApp, deleteApp } from 'firebase/app'
import { connectFirestoreEmulator, initializeFirestore, terminate } from 'firebase/firestore'
import { almacenPrivado } from '../firebase/almacen.js'
import './Acceso.css'

const pesos = valor => valor.toLocaleString('es-CL') + ' CLP'
const gasto = {
  nombre: 'Agua de ejemplo', fecha: '2026-01-10', tipo: 'gasto', categoria: 'Agua', monto: 1200,
}

function Cuenta({ uid, salir }) {
  const cliente = useRef(null)
  const [vista, mostrar] = useState({ estado: 'cargando' })
  const [ocupado, ocupar] = useState(false)
  const [pendiente, guardar] = useState(null)
  const [aviso, avisar] = useState('')

  useEffect(() => {
    let cancelado = false
    let cerrar
    queueMicrotask(() => {
      if (cancelado) return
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
  }, [uid])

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

  const bloqueado = ocupado || Boolean(pendiente)
  const listo = vista.estado === 'listo'
  const inicial = vista.estado === 'sin-inicializar'
  return <>
    <h2>Cuenta {uid.slice(-1)}</h2>
    {inicial && <button disabled={bloqueado} onClick={() => ejecutar(a => a.guardarSaldo(10000, 0))}>
      Crear saldo ficticio de 10.000 CLP
    </button>}
    {!inicial && !listo && <p role="status">{vista.estado === 'error'
      ? 'No se pudo leer la cuenta. Sal y vuelve a entrar.'
      : 'Esperando confirmación del emulador…'}</p>}
    {listo && <>
      <p role="status">Saldo sincronizado · {pesos(vista.resumen['2026-01']?.saldoFinal ?? vista.saldoInicialBase)}</p>
      <button disabled={bloqueado} onClick={() => {
        const id = crypto.randomUUID()
        ejecutar(a => a.guardarMovimiento(id, gasto, 0))
      }}>Añadir gasto de 1.200 CLP</button>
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
  </>
}

export default function Prueba() {
  const [uid, elegir] = useState(null)
  return <main className="acceso">
    <section>
      <img className="acceso-logo" src="/pwa-192x192.png" alt="" />
      <h1>Prueba de sincronización</h1>
      <p>Solo datos ficticios · Emulador local</p>
      {uid ? <Cuenta key={uid} uid={uid} salir={() => elegir(null)} /> :
        ['A', 'B'].map(letra => <button key={letra} onClick={() => elegir('prueba-' + letra)}>
          Cuenta {letra}
        </button>)}
      <small>Abre esta página en dos pestañas y elige la misma cuenta para ver los cambios. Las cuentas de prueba son compartidas.</small>
    </section>
  </main>
}
