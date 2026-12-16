import { useEffect, useRef, useState } from 'react'
import { createWorker } from 'tesseract.js'
import { interpretarBoleta, avisosLectura } from './boletaReconocimiento'
import { prepararImagenMejorada } from './imagenBoletaLocal'
import { prepararFotoParaEscaneo } from './abrirImagenBoleta'

const METODOS_PAGO = ['Efectivo', 'Débito', 'Crédito', 'Transferencia', 'Otro']
const AVISOS_VACIOS = { comercio: '', fecha: '', total: '' }
const CATEGORIAS = [
  'Alimentación', 'Arriendo', 'Gastos comunes', 'Agua', 'Luz', 'Gas',
  'Transporte', 'Salud', 'Educación', 'Compras', 'Ahorro', 'Otros'
]

/**
 * Entrada de cámara y archivos con verificación manual.
 * Realiza OCR local; el reconocimiento por reglas puede equivocarse.
 * La integración con el registro de gastos corresponde a onConfirmar.
 */
export default function EscanearBoleta({ onConfirmar, onCerrar, mesSeleccionado }) {
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const [modo, setModo] = useState('elegir')
  const [imagen, setImagen] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [subiendoImagen, setSubiendoImagen] = useState(false)
  const ultimoArchivoRef = useRef(null)
  const [comercio, setComercio] = useState('')
  const [fecha, setFecha] = useState('')
  const [total, setTotal] = useState('')
  const [categoria, setCategoria] = useState('Alimentación')
  const [metodoPago, setMetodoPago] = useState('Otro')
  const [etiquetaPago, setEtiquetaPago] = useState('')
  const [leyendo, setLeyendo] = useState(false)
  const [estabilidad, setEstabilidad] = useState('comprobando')
  const [porcentaje, setPorcentaje] = useState(0)
  const lecturaIdRef = useRef(0)
  const imagenParaOCRRef = useRef(null)
  const [confirmado, setConfirmado] = useState(false)
  const [avisos, setAvisos] = useState(AVISOS_VACIOS)

  function aplicarResultado(datos) {
    setComercio(datos.comercio || '')
    setFecha(datos.fecha || '')
    setTotal(Number(datos.total) > 0 ? String(datos.total) : '')
    setCategoria(datos.categoria || 'Otros')
    setMetodoPago(datos.metodoPago || 'Otro')
    setConfirmado(false)
    setAvisos(avisosLectura(datos))
  }


  function detenerCamara() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((pista) => pista.stop())
      streamRef.current = null
    }
    if (videoRef.current) videoRef.current.srcObject = null
  }

  useEffect(() => () => { lecturaIdRef.current += 1; detenerCamara() }, [])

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

  // Comparación local de fotogramas pequeños: detecta movimiento aparente,
  // sin grabar ni enviar video. Es orientativa, no garantiza nitidez.
  useEffect(() => {
    if (modo !== 'camara') return undefined
    const video = videoRef.current
    if (!video) return undefined

    setEstabilidad('comprobando')
    const canvas = document.createElement('canvas')
    canvas.width = 64
    canvas.height = 48
    const contexto = canvas.getContext('2d', { willReadFrequently: true })
    if (!contexto) return undefined

    let anterior = null
    let lecturasEstables = 0
    let activo = true
    const intervalo = setInterval(() => {
      if (!activo || video.readyState < 2 || !video.videoWidth) return
      try {
        contexto.drawImage(video, 0, 0, canvas.width, canvas.height)
        const pixeles = contexto.getImageData(0, 0, canvas.width, canvas.height).data
        const actual = new Uint8Array(canvas.width * canvas.height)
        let suma = 0
        for (let i = 0; i < actual.length; i++) {
          const j = i * 4
          actual[i] = (pixeles[j] * 0.299 + pixeles[j + 1] * 0.587 + pixeles[j + 2] * 0.114) | 0
          if (anterior) suma += Math.abs(actual[i] - anterior[i])
        }
        if (anterior) {
          const variacion = suma / actual.length
          if (variacion < 7.5) {
            lecturasEstables = Math.min(4, lecturasEstables + 1)
          } else {
            lecturasEstables = 0
          }
          setEstabilidad(lecturasEstables >= 3 ? 'estable' : 'movimiento')
        }
        anterior = actual
      } catch {
        setEstabilidad('comprobando')
      }
    }, 220)
    return () => { activo = false; clearInterval(intervalo) }
  }, [modo])

  async function leerImagen(fuente) {
    const lecturaId = ++lecturaIdRef.current
    setLeyendo(true)
    setConfirmado(false)
    setPorcentaje(0)
    setComercio('')
    setFecha('')
    setTotal('')
    setMetodoPago('Otro')
    setCategoria('Otros')
    setMensaje('')
    setAvisos(AVISOS_VACIOS)
    let trabajador
    try {
      trabajador = await createWorker('spa', 1, {
        logger: ({ status, progress }) => {
          if (lecturaId === lecturaIdRef.current && status === 'recognizing text') {
            setPorcentaje(Math.round(progress * 100))
          }
        }
      })
      // Dos lecturas complementarias: imagen original + papel corregido con CLAHE.
      // El analizador contrasta las evidencias en lugar de rechazar cualquier discrepancia.
      const original = await trabajador.recognize(fuente)
      if (lecturaId !== lecturaIdRef.current) return
      const primerTexto = original.data.text || ''
      let texto = primerTexto
      // Se realiza una segunda lectura con segmentación de líneas, más útil para tablas de boletas.
      setPorcentaje(0)
      try {
        const imagenMejorada = await prepararImagenMejorada(fuente)
        if (lecturaId !== lecturaIdRef.current) return
        await trabajador.setParameters({ tessedit_pageseg_mode: '6' })
        const segunda = await trabajador.recognize(imagenMejorada)
        if (lecturaId !== lecturaIdRef.current) return
        const alternativo = segunda.data.text || ''
        if (alternativo.trim()) texto = `${alternativo}\n${primerTexto}`
        // Ninguna fotografía se envía a un servidor durante estas dos lecturas.
      } catch {
        // Si el navegador no soporta el tratamiento de imagen, conserva el OCR original.
        // La lectura original permanece disponible si falla el contraste.
      }
      const resultado = interpretarBoleta({ texto, mesSeleccionado })
      if (lecturaId !== lecturaIdRef.current) return
      aplicarResultado(resultado)
      setMensaje('')
    } catch {
      if (lecturaId === lecturaIdRef.current) setMensaje('Falló el OCR local. Puedes completar los datos manualmente o intentar nuevamente.')
    } finally {
      if (trabajador) await trabajador.terminate().catch(() => {})
      if (lecturaId === lecturaIdRef.current) setLeyendo(false)
    }
  }

  async function abrirCamara() {
    setMensaje('')
    setImagen('')
    setEstabilidad('comprobando')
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

  function capturarImagen(forzar = false) {
    if (!forzar && estabilidad !== 'estable') {
      setMensaje('La cámara parece estar moviéndose. Apóyala un momento o usa «Capturar igualmente» si la imagen se ve clara.')
      return
    }
    const video = videoRef.current
    if (!video?.videoWidth || !video?.videoHeight) {
      setMensaje('La cámara todavía no muestra una imagen. Intenta nuevamente.')
      return
    }

    const canvas = document.createElement('canvas')
    const escala = Math.min(1, 1600 / Math.max(video.videoWidth, video.videoHeight))
    canvas.width = Math.round(video.videoWidth * escala)
    canvas.height = Math.round(video.videoHeight * escala)
    const contextoFoto = canvas.getContext('2d')
    if (!contextoFoto) { setMensaje('No se pudo preparar la foto de la cámara.'); return }
    contextoFoto.drawImage(video, 0, 0, canvas.width, canvas.height)
    canvas.toBlob((blob) => {
      if (!blob) {
        setMensaje('No se pudo capturar la imagen. Intenta nuevamente.')
        return
      }
      imagenParaOCRRef.current = blob
      setImagen(URL.createObjectURL(blob))
      detenerCamara()
      setModo('revision')
      void leerImagen(blob)
    }, 'image/jpeg', 0.88)
  }

  async function procesarArchivo(archivo) {
    if (!archivo || subiendoImagen) return
    ultimoArchivoRef.current = archivo
    setSubiendoImagen(true)
    setMensaje('')
    const cargaId = ++lecturaIdRef.current
    try {
      const fotoLista = await prepararFotoParaEscaneo(archivo)
      if (cargaId !== lecturaIdRef.current) return
      detenerCamara()
      imagenParaOCRRef.current = fotoLista
      setImagen(URL.createObjectURL(fotoLista))
      setModo('revision')
      ultimoArchivoRef.current = null
      void leerImagen(fotoLista)
    } catch (error) {
      if (cargaId === lecturaIdRef.current) {
        setMensaje(error instanceof Error ? error.message : 'No se pudo abrir esta fotografía.')
      }
    } finally {
      if (cargaId === lecturaIdRef.current) setSubiendoImagen(false)
    }
  }

  function subirArchivo(evento) {
    const archivo = evento.target.files?.[0]
    evento.target.value = '' // Permite elegir dos veces la misma foto.
    if (archivo) void procesarArchivo(archivo)
  }

  function volver() {
    lecturaIdRef.current += 1
    setLeyendo(false)
    setSubiendoImagen(false)
    setConfirmado(false)
    detenerCamara()
    setImagen('')
    imagenParaOCRRef.current = null
    ultimoArchivoRef.current = null
    setModo('elegir')
    setMensaje('')
    setAvisos(AVISOS_VACIOS)
  }

  function confirmar(evento) {
    evento.preventDefault()
    if (!confirmado) {
      setMensaje('Marca la casilla para confirmar que revisaste la boleta.'); return
    }
    const monto = Number(total)
    if (!comercio.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(fecha) || !Number.isFinite(monto) || monto <= 0) {
      setMensaje('Revisa los campos antes de guardar.')
      return
    }
    if (mesSeleccionado && !fecha.startsWith(mesSeleccionado)) {
      setMensaje('La boleta corresponde a otro mes. Selecciónalo en la aplicación.')
      return
    }
    if (leyendo) {
      setMensaje('Termina la lectura o espera a que se complete antes de registrar.')
      return
    }
    if (typeof onConfirmar !== 'function') {
      setMensaje('El escáner aún no está conectado al registro de gastos. No se ha guardado nada.')
      return
    }

    if (etiquetaPago.replace(/\D/g, '').length >= 12) {
      setMensaje('No escribas números de tarjeta. Usa solo un nombre como Débito personal.')
      return
    }
    onConfirmar({
      tipo: 'gasto', nombre: comercio.trim(), fecha,
      monto, categoria, metodoPago, etiquetaPago: etiquetaPago.trim().slice(0, 40)
    })
  }

  const puedeGuardar = !leyendo && confirmado && comercio.trim() && fecha && Number(total) > 0
  const avisoComercio = !leyendo && !comercio.trim() ? avisos.comercio : ''
  const avisoFecha = !leyendo && !fecha ? avisos.fecha : ''
  const avisoTotal = !leyendo && !(Number(total) > 0) ? avisos.total : ''
  return (
    <section className="panel escaner-boleta fdh-scan33">
      <style>{`
        .fdh-scan33 { max-width: 720px; margin-inline: auto; }
        .fdh-scan33 .fdh-intro { margin: 0 0 16px; }
        .fdh-scan33 .fdh-intro h2 { margin: 0 0 5px; font-size: 1.35rem; font-weight: 650; }
        .fdh-scan33 .fdh-intro p { margin: 0; opacity: .72; font-size: .91rem; line-height: 1.5; }
        .fdh-scan33 .fdh-acciones { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); gap: 10px; }
        .fdh-scan33 .fdh-accion {
          min-height: 62px; background: #EAF5EF; color: #176B52; border: 1px solid #BFD9CA;
          border-radius: 13px; padding: 10px; font-size: .94rem; font-weight: 650; cursor: pointer;
        }
        .fdh-scan33 .fdh-accion:focus-visible { outline: 3px solid #2c9d77; outline-offset: 3px; }
        /* El selector REAL recibe el toque; no depende de .click() en un input oculto. */
        .fdh-scan33 .fdh-file-btn { position: relative; display: flex; justify-content: center;
          align-items: center; gap: 8px; overflow: hidden; text-align: center; }
        .fdh-scan33 .fdh-file-btn input[type="file"] { position: absolute; inset: 0; width: 100%;
          height: 100%; opacity: 0; cursor: pointer; font-size: 16px; }
        .fdh-scan33 .fdh-file-btn:focus-within { outline: 3px solid #2c9d77; outline-offset: 3px; }
        .fdh-scan33 .fdh-file-btn:has(input:disabled) { opacity: .5; }
        .fdh-scan33 .fdh-vista { position: relative; overflow: hidden; border-radius: 15px; background: #eaf5ef; }
        .fdh-scan33 .fdh-vista img { display: block; max-height: 225px; width: 100%; object-fit: contain; }
        .fdh-scan33 .fdh-scanline { position: absolute; top: 8%; left: 6%; right: 6%; height: 3px;
          border-radius: 99px; background: #28c58e; box-shadow: 0 0 10px #28c58e;
          animation: fdh-scan33-line 2.2s ease-in-out infinite alternate; pointer-events: none;
        }
        @keyframes fdh-scan33-line { to { top: 91%; } }
        .fdh-scan33 .fdh-fotoacciones { display: flex; flex-wrap: wrap; gap: 14px; margin: 10px 0 16px; }
        .fdh-scan33 .fdh-enlace { background: none; color: inherit; opacity: .82; border: 0;
          padding: 6px 0; font-size: .85rem; text-decoration: underline; text-underline-offset: 3px; cursor: pointer;
        }
        .fdh-scan33 .fdh-form { display: grid; gap: 15px; }
        .fdh-scan33 .fdh-campo { display: grid; gap: 6px; font-size: .91rem; font-weight: 620; }
        .fdh-scan33 .fdh-campo input, .fdh-scan33 .fdh-campo select {
          min-height: 50px; height: auto; width: 100%; border: 1px solid #c4d9ce; border-radius: 11px;
          padding: 10px 13px; font-size: 16px; font-weight: 500; color: #18372C; background: #fff;
        }
        .fdh-scan33 .fdh-campo input:focus-visible, .fdh-scan33 .fdh-campo select:focus-visible {
          outline: 3px solid rgba(23,107,82,.24); border-color: #176B52;
        }
        .fdh-scan33 .fdh-fallo-lectura { display: block; margin-top: 3px; padding-left: 10px;
          border-left: 3px solid #b46922; color: #854911; font-size: .84rem; font-weight: 500; line-height: 1.45;
        }
        .tema-oscuro .fdh-scan33 .fdh-fallo-lectura { color: #ffd6a3; border-left-color: #e7a65c; }
        .fdh-scan33 .fdh-campo input[aria-invalid="true"] { border-color: #bd7230; }
        .fdh-scan33 .fdh-revisado { display: flex; align-items: flex-start; gap: 10px; padding: 12px;
          border-radius: 12px; background: #EAF5EF; color: #18372C; font-size: .88rem; line-height: 1.5; cursor: pointer;
        }
        .fdh-scan33 .fdh-revisado input { width: 20px; height: 20px; flex: none; margin: 0; accent-color: #176B52; }
        .fdh-scan33 .fdh-guardar { min-height: 54px; width: 100%; background: #176B52; color: #fff;
          border-radius: 12px; border: 0; font-weight: 650; font-size: 1rem; padding: 12px; }
        .fdh-scan33 .fdh-guardar:disabled { opacity: .48; cursor: not-allowed; }
        .fdh-scan33 .fdh-error { margin: 4px 0 10px; font-size: .85rem; color: #b34c4c; line-height: 1.5; }
        .fdh-scan33 .fdh-privacidad { font-size: .77rem; opacity: .64; margin: 12px 0 0; }
        .fdh-scan33 .fdh-video { display: block; width: 100%; max-height: 440px; background: #111; border-radius: 14px; object-fit: contain; }
        @media(max-width: 460px) { .fdh-scan33 .fdh-acciones { grid-template-columns: 1fr; } }
        @media(prefers-reduced-motion: reduce) { .fdh-scan33 .fdh-scanline { animation: none; top: 50%; } }
      `}</style>

      <div className="fdh-intro">
        <h2>{modo === 'revision' ? 'Revisar boleta' : 'Escanear boleta'}</h2>
        {modo === 'elegir' && <p>Fotografía una boleta o selecciona una imagen.</p>}
      </div>

      {modo === 'elegir' && (
        <>
          <div className="fdh-acciones">
            <button type="button" className="fdh-accion" onClick={abrirCamara}>📷 Abrir cámara</button>
            <label className="fdh-accion fdh-file-btn">
              <span aria-hidden="true">🖼️</span> Elegir desde Fotos o Archivos
              <input type="file" accept="image/*,.jpg,.jpeg,.png,.webp,.heic,.heif,.avif,.gif,.bmp,.tif,.tiff"
                aria-label="Elegir fotografía de la galería o Archivos"
                onChange={subirArchivo} disabled={subiendoImagen} />
            </label>
          </div>
          {subiendoImagen && <p className="fdh-privacidad" role="status" aria-live="polite">Preparando foto…</p>}
          {mensaje && ultimoArchivoRef.current && !subiendoImagen && (
            <button type="button" className="fdh-enlace" onClick={() => void procesarArchivo(ultimoArchivoRef.current)}>
              Reintentar con esta foto
            </button>
          )}
          <p className="fdh-privacidad">La foto se procesa en este dispositivo.</p>
        </>
      )}


      {modo === 'camara' && (
        <div style={{ display: 'grid', gap: 11 }}>
          <video ref={videoRef} autoPlay playsInline muted className="fdh-video" aria-label="Cámara" />
          <p role="status" style={{ fontSize: '.85rem', margin: 0 }}>
            {estabilidad === 'estable' ? '✓ Cámara estable' : estabilidad === 'movimiento'
              ? 'Mantén el teléfono quieto' : 'Enfocando…'}
          </p>
          <button className="fdh-guardar" type="button" onClick={() => capturarImagen()}>Tomar foto</button>
          {estabilidad !== 'estable' && <button type="button" className="fdh-enlace" onClick={() => capturarImagen(true)}>Tomar igualmente</button>}
          <button type="button" className="fdh-enlace" onClick={volver}>Volver</button>
        </div>
      )}

      {modo === 'revision' && (
        <div>
          {imagen && (
            <div className="fdh-vista">
              <img src={imagen} alt="Fotografía de la boleta" />
              {leyendo && <span className="fdh-scanline" aria-hidden="true" />}
            </div>
          )}
          {leyendo ? (
            <p role="status" style={{ margin: '12px 0 16px', fontSize: '.9rem', opacity: .78 }}>Leyendo boleta… {porcentaje}%</p>
          ) : (
            <div className="fdh-fotoacciones">
              <button className="fdh-enlace" type="button" onClick={volver}>Elegir otra foto</button>
              <button className="fdh-enlace" type="button" onClick={() => void leerImagen(imagenParaOCRRef.current || imagen)}>Reintentar lectura</button>
            </div>
          )}

          <form className="fdh-form" onSubmit={confirmar}>
            <label className="fdh-campo">Comercio
              <input value={comercio} onChange={e => { setComercio(e.target.value); setConfirmado(false); setMensaje('') }}
                aria-invalid={Boolean(avisoComercio)} aria-describedby={avisoComercio ? 'fdh-aviso-comercio' : undefined}
                placeholder="Nombre del comercio" autoComplete="off" required />
              {avisoComercio && <span id="fdh-aviso-comercio" className="fdh-fallo-lectura" role="status">{avisoComercio}</span>}
            </label>
            <label className="fdh-campo">Fecha
              <input type="date" value={fecha} onChange={e => { setFecha(e.target.value); setConfirmado(false); setMensaje('') }}
                aria-invalid={Boolean(avisoFecha)} aria-describedby={avisoFecha ? 'fdh-aviso-fecha' : undefined} required />
              {avisoFecha && <span id="fdh-aviso-fecha" className="fdh-fallo-lectura" role="status">{avisoFecha}</span>}
            </label>
            <label className="fdh-campo">Total pagado ($)
              <input type="number" inputMode="numeric" min="1" step="1" value={total}
                onChange={e => { setTotal(e.target.value); setConfirmado(false); setMensaje('') }}
                aria-invalid={Boolean(avisoTotal)} aria-describedby={avisoTotal ? 'fdh-aviso-total' : undefined}
                placeholder="Ej.: 2930" required />
              {avisoTotal && <span id="fdh-aviso-total" className="fdh-fallo-lectura" role="status">{avisoTotal}</span>}
            </label>
            <label className="fdh-campo">Categoría
              <select value={categoria} onChange={e => { setCategoria(e.target.value); setConfirmado(false) }}>
                {CATEGORIAS.map(opcion => <option key={opcion} value={opcion}>{opcion}</option>)}
              </select>
            </label>
            <label className="fdh-campo">Medio de pago
              <select value={metodoPago} onChange={e => { setMetodoPago(e.target.value); setConfirmado(false) }}>
                {METODOS_PAGO.map(opcion => <option key={opcion} value={opcion}>{opcion}</option>)}
              </select>
            </label>
            <label className="fdh-campo">Nombre de cuenta o tarjeta (opcional)
              <input type="text" value={etiquetaPago} maxLength={40} autoComplete="off"
                onChange={e => { setEtiquetaPago(e.target.value); setConfirmado(false) }}
                placeholder="Ej.: Débito personal" />
            </label>
            <label className="fdh-revisado">
              <input type="checkbox" checked={confirmado} onChange={e => setConfirmado(e.target.checked)} required />
              <span>Revisé el total y la fecha en la boleta.</span>
            </label>
            {mensaje && <p className="fdh-error" role="alert">{mensaje}</p>}
            <button className="fdh-guardar" type="submit" disabled={!puedeGuardar}>Guardar gasto</button>
          </form>
        </div>
      )}

      {mensaje && modo !== 'revision' && <p className="fdh-error" role="alert">{mensaje}</p>}
      {typeof onCerrar === 'function' && <button type="button" className="fdh-enlace"
        style={{ marginTop: 16 }} onClick={() => { lecturaIdRef.current += 1; detenerCamara(); onCerrar() }}>Cerrar escáner</button>}
    </section>
  )
}
