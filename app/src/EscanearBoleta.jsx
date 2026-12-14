import { useEffect, useRef, useState } from 'react'
import { createWorker } from 'tesseract.js'

const CATEGORIAS = [
  'Alimentación', 'Arriendo', 'Gastos comunes', 'Agua', 'Luz', 'Gas',
  'Transporte', 'Salud', 'Educación', 'Compras', 'Ahorro', 'Otros'
]

// Reglas orientativas para boletas chilenas: nunca guardar sin confirmación.
function normalizarTexto(valor) {
  return String(valor).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase()
}

function leerPesos(fragmento) {
  const limpio = String(fragmento).trim().replace(/\s/g, '').replace(/^\$/, '')
  if (!/^\d[\d.,]*$/.test(limpio)) return null
  // CLP: 12.990 / 12,990 / 12990. Se rechazan centavos ambiguos.
  const numero = Number(limpio.replace(/[.,]/g, ''))
  return Number.isSafeInteger(numero) && numero > 0 && numero <= 100000000 ? numero : null
}

function extraerMontos(linea) {
  const encontrados = []
  // No interpretar porcentajes, RUT ni números con decimales ambiguos como dinero.
  const patron = /(?:\$\s*)?(?<!\d)(\d{1,3}(?:[.,]\d{3})+|\d{1,8})(?![\d.,%])/g
  for (const match of linea.matchAll(patron)) {
    const monto = leerPesos(match[1])
    if (monto !== null) encontrados.push(monto)
  }
  return encontrados
}

function extraerDatosBoleta(texto) {
  const lineas = texto.split(/\r?\n/).map(linea => linea.trim()).filter(Boolean)
  const unidas = lineas.join(' ')
  let comercio = ''

  // Preferir nombre comercial conocido; en caso contrario, buscar un encabezado legible.
  const negocios = [
    /SANTA\s*ISABEL/, /SUPERMERCADO\s+\S+/, /LIDER|L[IÍ]DER/, /JUMBO/, /UNIMARC/, /TOTTUS/,
    /FARMACIAS?\s+\S+/, /CRUZ\s+VERDE/, /SALCOBRAND/, /COPEC/, /SHELL/, /PRONTO/,
    /FALABELLA/, /RIPLEY/, /PARIS/, /MERCADO\s*LIBRE/, /OK\s*MARKET/
  ]
  for (const linea of lineas.slice(0, 18)) {
    if (negocios.some(p => p.test(normalizarTexto(linea)))) {
      comercio = linea.slice(0, 65)
      break
    }
  }
  if (!comercio) {
    for (const linea of lineas.slice(0, 9)) {
      const t = normalizarTexto(linea)
      const letras = (t.match(/[A-Z]/g) || []).length
      if (letras >= 5 && linea.length >= 5 && linea.length <= 65 && !/^\d/.test(t) &&
          !/(RUT|BOLETA|FACTURA|FOLIO|DOCUMENTO|GIRO|DIRECCION|TELEFONO|SUCURSAL|CAJERO|FECHA|WWW\.|IVA|GRACIAS|CLIENTE|ORIGINAL|ELECTRONICA|TOTAL|NUMERO|VENTA|PAGO|TICKET|COMPRA)/.test(t)) {
        comercio = linea
        break
      }
    }
  }

  let fecha = ''
  for (const patron of [
    /(?:^|\D)(\d{1,2})[\/.\-](\d{1,2})[\/.\-](20\d{2}|\d{2})(?!\d)/,
    /(?:^|\D)(20\d{2})[\/.\-](\d{1,2})[\/.\-](\d{1,2})(?!\d)/
  ]) {
    const m = unidas.match(patron)
    if (!m) continue
    const anioPrimero = m[1].length === 4
    const anio0 = Number(anioPrimero ? m[1] : m[3])
    const anio = anio0 < 100 ? 2000 + anio0 : anio0
    const mes = Number(m[2])
    const dia = Number(anioPrimero ? m[3] : m[1])
    const d = new Date(anio, mes - 1, dia)
    if (d.getFullYear() === anio && d.getMonth() === mes - 1 && d.getDate() === dia) {
      fecha = `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`
      break
    }
  }

  // Buscar total explícito. Si el monto viene en la línea siguiente, leerla también.
  // Evitar sumar productos o confundir SUBTOTAL, vuelto, IVA y efectivo recibido.
  const candidatos = []
  for (let i = 0; i < lineas.length; i++) {
    const linea = normalizarTexto(lineas[i])
    if (/SUB\s*TOTAL|VUELTO|CAMBIO|IVA|DESCUENTO|AHORRO|PROPINA|EFECTIVO\s+RECIBIDO|ENTREGADO|EXENTO|NETO|PUNTOS/.test(linea)) continue
    const fuerte = /(?:TOTAL\s*(?:A\s*PAGAR|PAGADO|DE\s*COMPRA|VENTA|GENERAL)?|MONTO\s*(?:TOTAL|A\s*PAGAR|PAGADO)|IMPORTE\s*TOTAL|VALOR\s*A\s*PAGAR|PAGAR\s*\$?)/.test(linea)
    if (!fuerte) continue
    const etiqueta = /(?:TOTAL|MONTO|IMPORTE|PAGAR)/.exec(linea)
    const resto = etiqueta ? lineas[i].slice(etiqueta.index + etiqueta[0].length) : lineas[i]
    let montos = extraerMontos(resto)
    let adyacente = false
    if (!montos.length && lineas[i + 1] && !/[A-Za-zÁÉÍÓÚÑáéíóúñ]{4}/.test(lineas[i + 1])) {
      montos = extraerMontos(lineas[i + 1])
      adyacente = true
    }
    if (montos.length) {
      // Favorecer el cierre de la boleta, pero preferir etiquetas más específicas.
      const especifico = /TOTAL\s*(?:A\s*PAGAR|PAGADO)|MONTO\s*(?:TOTAL|A\s*PAGAR)|IMPORTE\s*TOTAL|VALOR\s*A\s*PAGAR/.test(linea)
      candidatos.push({ valor: montos.at(-1), puntuacion: (especifico ? 10 : 5) + (i / Math.max(1, lineas.length)) + (adyacente ? 0.2 : 0) })
    }
  }
  candidatos.sort((a, b) => b.puntuacion - a.puntuacion)
  const total = candidatos[0]?.valor ?? null

  const contenido = normalizarTexto(unidas)
  let categoria = 'Otros'
  if (/SUPERMERCADO|LIDER|JUMBO|UNIMARC|SANTA ISABEL|TOTTUS|ALMACEN|PANADERIA|FRUTERIA|RESTAURANTE|CAFETERIA|COMIDA|OK MARKET/.test(contenido)) categoria = 'Alimentación'
  else if (/FARMACIA|SALCOBRAND|CRUZ VERDE|DOCTOR|CLINICA|HOSPITAL/.test(contenido)) categoria = 'Salud'
  else if (/BENCINA|COMBUSTIBLE|COPEC|SHELL|PETROBRAS|PEAJE|METRO|TRANSPORTE/.test(contenido)) categoria = 'Transporte'
  else if (/LIBRERIA|COLEGIO|UNIVERSIDAD|CURSO|EDUCACION/.test(contenido)) categoria = 'Educación'
  else if (/ELECTRICIDAD|ENEL|CGE/.test(contenido)) categoria = 'Luz'
  else if (/AGUA POTABLE|AGUAS ANDINAS/.test(contenido)) categoria = 'Agua'
  else if (/GASCO|METROGAS|ABASTIBLE|LIPIGAS/.test(contenido)) categoria = 'Gas'
  else if (/TIENDA|RETAIL|FALABELLA|RIPLEY|PARIS|MERCADO LIBRE/.test(contenido)) categoria = 'Compras'
  return { comercio, fecha, total, categoria }
}

// Aumentar legibilidad del texto tenue/arrugado antes de realizar OCR.
async function prepararImagen(fuente) {
  const objeto = fuente instanceof Blob ? fuente : await fetch(fuente).then(r => r.blob())
  const bitmap = await createImageBitmap(objeto)
  try {
    const escala = Math.min(2, 2400 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * escala))
    canvas.height = Math.max(1, Math.round(bitmap.height * escala))
    const contexto = canvas.getContext('2d', { willReadFrequently: true })
    contexto.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const imagen = contexto.getImageData(0, 0, canvas.width, canvas.height)
    const pixeles = imagen.data
    for (let i = 0; i < pixeles.length; i += 4) {
      const gris = 0.299 * pixeles[i] + 0.587 * pixeles[i + 1] + 0.114 * pixeles[i + 2]
      const contraste = Math.min(255, Math.max(0, (gris - 125) * 1.55 + 145))
      pixeles[i] = contraste
      pixeles[i + 1] = contraste
      pixeles[i + 2] = contraste
    }
    contexto.putImageData(imagen, 0, 0)
    return canvas
  } finally {
    bitmap.close()
  }
}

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
 * Realiza OCR local; el reconocimiento por reglas puede equivocarse.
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
  const [fecha, setFecha] = useState('')
  const [total, setTotal] = useState('')
  const [categoria, setCategoria] = useState('Alimentación')
  const [leyendo, setLeyendo] = useState(false)
  const [textoDetectado, setTextoDetectado] = useState('')
  const [porcentaje, setPorcentaje] = useState(0)
  const lecturaIdRef = useRef(0)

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

  async function leerImagen(fuente) {
    const lecturaId = ++lecturaIdRef.current
    setLeyendo(true)
    setPorcentaje(0)
    setTextoDetectado('')
    setComercio('')
    setFecha('')
    setTotal('')
    setCategoria('Otros')
    setMensaje('Preparando lectura de texto. Puede tardar un poco en el teléfono...')
    let trabajador
    try {
      trabajador = await createWorker('spa', 1, {
        logger: ({ status, progress }) => {
          if (lecturaId === lecturaIdRef.current && status === 'recognizing text') {
            setPorcentaje(Math.round(progress * 100))
          }
        }
      })
      let imagenPreparada = fuente
      try { imagenPreparada = await prepararImagen(fuente) } catch { /* OCR original si el navegador no permite preprocesar */ }
      const resultado = await trabajador.recognize(imagenPreparada)
      if (lecturaId !== lecturaIdRef.current) return
      const texto = resultado.data.text || ''
      setTextoDetectado(texto)
      const datos = extraerDatosBoleta(texto)
      if (datos.comercio) setComercio(datos.comercio)
      if (datos.fecha) setFecha(datos.fecha)
      if (datos.total) setTotal(String(datos.total))
      if (datos.categoria) setCategoria(datos.categoria)
      setMensaje(texto.trim()
        ? (datos.total && datos.comercio ? 'Lectura finalizada. Revisa todos los datos antes de aceptar.' : 'Lectura parcial. Completa los campos que faltan y revisa especialmente el monto total.')
        : 'No se distinguió texto. Prueba otra foto con buena iluminación o completa los datos manualmente.')
    } catch (e) {
      if (lecturaId === lecturaIdRef.current) {
        setMensaje('No se pudo completar el reconocimiento. Revisa la conexión o escribe los datos manualmente.')
      }
    } finally {
      if (trabajador) await trabajador.terminate().catch(() => {})
      if (lecturaId === lecturaIdRef.current) setLeyendo(false)
    }
  }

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
      void leerImagen(blob)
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
    void leerImagen(archivo)
    evento.target.value = ''
  }

  function volver() {
    lecturaIdRef.current += 1
    setLeyendo(false)
    setTextoDetectado('')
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
    if (leyendo) {
      setMensaje('Termina la lectura o espera a que se complete antes de registrar.')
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
          <div role="status" style={{ padding: 14, borderRadius: 12, background: '#EAF5EF', color: '#18372C' }}>
            <strong>{leyendo ? `Leyendo boleta... ${porcentaje}%` : 'Revisión de la boleta'}</strong>
            <p style={{ marginTop: 6 }}>Los campos vacíos no se pudieron identificar con seguridad. Comprueba el comercio, la fecha, el monto y la categoría antes de registrar.</p>
            {!leyendo && imagen && <button type="button" onClick={() => void leerImagen(imagen)} className="boton-secundario" style={{ marginTop: 10 }}>Volver a analizar</button>}
          </div>
          {textoDetectado && (
            <details>
              <summary>Ver texto que leyó el escáner</summary>
              <pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', maxHeight: 180, overflowY: 'auto', fontSize: 12 }}>{textoDetectado}</pre>
            </details>
          )}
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
            <button type="submit" className="guardar" disabled={leyendo}>Aceptar y registrar gasto</button>
            <button type="button" className="cancelar" onClick={volver}>Descartar imagen y volver</button>
          </form>
        </div>
      )}

      {mensaje && <p role="status" style={{ marginTop: 16, lineHeight: 1.5 }}>{mensaje}</p>}

      <p style={{ marginTop: 18, fontSize: 13, opacity: 0.75 }}>
        El OCR se ejecuta en tu navegador, pero el motor puede descargar archivos de idioma desde internet.
        La imagen no se envía deliberadamente a un servicio de análisis externo. Solo se guarda el gasto si lo confirmas.
      </p>
      {typeof onCerrar === 'function' && (
        <button type="button" className="cancelar" onClick={() => { lecturaIdRef.current += 1; detenerCamara(); onCerrar() }}>
          Cerrar escáner
        </button>
      )}
    </section>
  )
}
