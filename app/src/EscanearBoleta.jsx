import { useEffect, useRef, useState } from 'react'

const CATEGORIAS = [
  'Alimentación', 'Arriendo', 'Gastos comunes', 'Agua', 'Luz', 'Gas',
  'Transporte', 'Salud', 'Educación', 'Compras', 'Ahorro', 'Otros'
]

const estilos = {
  campo: {
    width: '100%', minHeight: 48, padding: '12px 14px',
    border: '1px solid #C9DDD1', borderRadius: 10,
    background: '#FFFFFF', color: '#18372C', fontSize: 16
  },
  opcion: {
    flex: '1 1 200px', minHeight: 64, padding: 14, borderRadius: 12,
    border: '1px solid #BFD9CA', background: '#EAF5EF',
    color: '#176B52', fontWeight: 600
  },
  etiqueta: { display: 'grid', gap: 7, fontWeight: 500 },
  video: {
    display: 'block', width: '100%', maxHeight: 420,
    borderRadius: 14, background: '#10241B', objectFit: 'contain'
  }
}

/**
 * Entrada de cámara y archivos con verificación manual.
 * NO realiza OCR ni procesa imágenes con IA por ahora.
 * La integración con el registro de gastos corresponde a onConfirmar.
 */
export default function EscanearBoleta({ onConfirmar, onCerrar, mesSeleccionado }) {
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const archivoRef = useRef(null)
  const [modo, setModo] = useState('elegir')
  const [imagen, setImagen] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [comercio, setComercio] = useState('')
  const [fecha, setFecha] = useState(() => new Date().toLocaleDateString('en-CA'))
  const [total, setTotal] = useState('')
  const [categoria, setCategoria] = useState('Alimentación')

  function detenerCamara() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((pista) => pista.stop())
      streamRef.current = null
    }
    if (videoRef.current) videoRef.current.srcObject = null
  }

  useEffect(() => () => detenerCamara(), [])

  useEffect(() => {
    if (!imagen) return undefined
    return () => URL.revokeObjectURL(imagen)
  }, [imagen])

  useEffect(() => {
    if (modo === 'camara' && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current
      videoRef.current.play().catch(() => {
        setMensaje('No se pudo iniciar la vista de cámara. Prueba subir una imagen.')
      })
    }
  }, [modo])

  async function abrirCamara() {
    setMensaje('')
    setImagen('')
    detenerCamara()

    if (!navigator.mediaDevices?.getUserMedia) {
      setMensaje('Este navegador no permite abrir la cámara aquí. Puedes subir una imagen.')
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false, video: { facingMode: { ideal: 'environment' } }
      })
      streamRef.current = stream
      setModo('camara')
    } catch {
      setMensaje('No fue posible acceder a la cámara. Revisa el permiso del navegador o sube una imagen.')
      setModo('elegir')
    }
  }

  function capturarImagen() {
    const video = videoRef.current
    if (!video?.videoWidth || !video?.videoHeight) {
      setMensaje('La cámara todavía no muestra una imagen. Intenta nuevamente.')
      return
    }

    const canvas = document.createElement('canvas')
    const escala = Math.min(1, 1600 / Math.max(video.videoWidth, video.videoHeight))
    canvas.width = Math.round(video.videoWidth * escala)
    canvas.height = Math.round(video.videoHeight * escala)
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height)
    canvas.toBlob((blob) => {
      if (!blob) {
        setMensaje('No se pudo capturar la imagen. Intenta nuevamente.')
        return
      }
      setImagen(URL.createObjectURL(blob))
      detenerCamara()
      setModo('revision')
      setMensaje('Imagen capturada. Revisa y completa los datos antes de guardar.')
    }, 'image/jpeg', 0.88)
  }

  function subirArchivo(evento) {
    const archivo = evento.target.files?.[0]
    if (!archivo) return

    if (!archivo.type.startsWith('image/')) {
      setMensaje('Por ahora selecciona una imagen JPG, PNG o similar. Los PDF se incorporarán después.')
      evento.target.value = ''
      return
    }
    if (archivo.size > 10 * 1024 * 1024) {
      setMensaje('La imagen supera los 10 MB. Selecciona una más pequeña.')
      evento.target.value = ''
      return
    }

    detenerCamara()
    setImagen(URL.createObjectURL(archivo))
    setModo('revision')
    setMensaje('Imagen cargada. Por ahora debes revisar y completar los datos manualmente.')
    evento.target.value = ''
  }

  function volver() {
    detenerCamara()
    setImagen('')
    setModo('elegir')
    setMensaje('')
  }

  function confirmar(evento) {
    evento.preventDefault()
    const monto = Number(total)
    if (!comercio.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(fecha) || !Number.isFinite(monto) || monto <= 0) {
      setMensaje('Completa el comercio, una fecha válida y un monto mayor que cero.')
      return
    }
    if (mesSeleccionado && !fecha.startsWith(mesSeleccionado)) {
      setMensaje('La fecha debe corresponder al mes que estás viendo en la aplicación.')
      return
    }
    if (typeof onConfirmar !== 'function') {
      setMensaje('El escáner aún no está conectado al registro de gastos. No se ha guardado nada.')
      return
    }

    onConfirmar({
      tipo: 'gasto', nombre: comercio.trim(), fecha,
      monto, categoria
    })
  }

  return (
    <section className="panel escaner-boleta" style={{ maxWidth: 760, marginInline: 'auto' }}>
      <header style={{ marginBottom: 20 }}>
        <h2 style={{ marginBottom: 8 }}>Escanear boleta</h2>
        <p style={{ color: 'inherit', opacity: 0.78, lineHeight: 1.55 }}>
          Usa la cámara o elige una imagen que recibiste por WhatsApp o descargaste de internet.
        </p>
      </header>

      {modo === 'elegir' && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
          <button type="button" style={estilos.opcion} onClick={abrirCamara}>
            📷 Abrir cámara
          </button>
          <button type="button" style={estilos.opcion} onClick={() => archivoRef.current?.click()}>
            🖼️ Subir boleta o captura
          </button>
        </div>
      )}

      <input
        ref={archivoRef}
        type="file"
        accept="image/*"
        aria-label="Seleccionar imagen de boleta"
        onChange={subirArchivo}
        style={{ display: 'none' }}
      />

      {modo === 'camara' && (
        <div style={{ display: 'grid', gap: 12 }}>
          <video ref={videoRef} autoPlay playsInline muted style={estilos.video} aria-label="Vista en vivo de la cámara" />
          <p style={{ opacity: 0.8 }}>Coloca la boleta completa dentro de la imagen, sin reflejos.</p>
          <button type="button" className="guardar" onClick={capturarImagen}>
            Capturar boleta
          </button>
          <button type="button" className="cancelar" onClick={volver}>
            Volver
          </button>
        </div>
      )}

      {modo === 'revision' && (
        <div style={{ display: 'grid', gap: 16 }}>
          {imagen && (
            <img
              src={imagen}
              alt="Vista previa de la boleta"
              style={{ width: '100%', maxHeight: 340, objectFit: 'contain', borderRadius: 12, background: '#EEF3F0' }}
            />
          )}
          <div style={{ padding: 14, borderRadius: 12, background: '#EAF5EF', color: '#18372C' }}>
            <strong>Versión de prueba:</strong> la cámara y la carga de imágenes ya están disponibles.
            La lectura automática con IA todavía no está conectada. No se inventan datos.
          </div>
          <form onSubmit={confirmar} style={{ display: 'grid', gap: 16 }}>
            <label style={estilos.etiqueta}>
              Comercio
              <input style={estilos.campo} value={comercio} onChange={(e) => setComercio(e.target.value)} placeholder="Ej.: Supermercado" required />
            </label>
            <label style={estilos.etiqueta}>
              Fecha de compra
              <input style={estilos.campo} type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} required />
            </label>
            <label style={estilos.etiqueta}>
              Total en pesos chilenos
              <input style={estilos.campo} type="number" min="1" step="1" value={total} onChange={(e) => setTotal(e.target.value)} placeholder="Ej.: 15990" required />
            </label>
            <label style={estilos.etiqueta}>
              Categoría
              <select style={estilos.campo} value={categoria} onChange={(e) => setCategoria(e.target.value)}>
                {CATEGORIAS.map((opcion) => <option key={opcion} value={opcion}>{opcion}</option>)}
              </select>
            </label>
            <button type="submit" className="guardar">Aceptar y registrar gasto</button>
            <button type="button" className="cancelar" onClick={volver}>Descartar imagen y volver</button>
          </form>
        </div>
      )}

      {mensaje && <p role="status" style={{ marginTop: 16, lineHeight: 1.5 }}>{mensaje}</p>}

      <p style={{ marginTop: 18, fontSize: 13, opacity: 0.75 }}>
        Por ahora las imágenes permanecen en este navegador; este componente no las envía a servicios externos.
        El registro de gastos solo ocurre después de confirmar los datos.
      </p>
      {typeof onCerrar === 'function' && (
        <button type="button" className="cancelar" onClick={() => { detenerCamara(); onCerrar() }}>
          Cerrar escáner
        </button>
      )}
    </section>
  )
}
