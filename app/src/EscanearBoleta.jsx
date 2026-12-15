import { useEffect, useRef, useState } from 'react'
import { createWorker } from 'tesseract.js'

const METODOS_PAGO = ['Efectivo', 'Débito', 'Crédito', 'Transferencia', 'Otro']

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

// Identificación conservadora del comercio: no inventar nombres a partir de texto dudoso.
// Las marcas se devuelven limpias, sin número de caja, sucursal ni datos tributarios.
const MARCAS = [
  ['Líder', /\b(?:LIDER|L1DER|HIPER\s*LIDER|EXPRESS\s*(?:DE\s*)?LIDER)\b/],
  ['Santa Isabel', /\bSANTA\s*ISABEL\b/],
  ['Jumbo', /\bJUMBO\b/],
  ['Unimarc', /\bUNI\s*MARC\b/],
  ['Tottus', /\bTOTTUS\b/],
  ['Acuenta', /\bA\s*CUENTA\b/],
  ['Mayorista 10', /\bMAYORISTA\s*10\b/],
  ['Alvi', /\bALVI\b/],
  ['Central Mayorista', /\bCENTRAL\s*MAYORISTA\b/],
  ['OK Market', /\bOK\s*MARKET\b/],
  ['Oxxo', /\bOXXO\b/],
  ['Cruz Verde', /\bCRUZ\s*VERDE\b/],
  ['Salcobrand', /\bSALCO\s*BRAND\b/],
  ['Farmacias Ahumada', /\bFARMACIAS?\s*AHUMADA\b/],
  ['Dr. Simi', /\b(?:DR\.?\s*SIMI|FARMACIAS?\s*SIMILARES)\b/],
  ['Copec', /\bCOPEC\b/],
  ['Shell', /\bSHELL\b/],
  ['Aramco', /\bARAMCO\b/],
  ['Petrobras', /\bPETROBRAS\b/],
  ['Pronto', /\bPRONTO\b/],
  ['Falabella', /\bFALABELLA\b/],
  ['Ripley', /\bRIPLEY\b/],
  ['Paris', /\bPARIS\b/],
  ['Hites', /\bHITES\b/],
  ['La Polar', /\bLA\s*POLAR\b/],
  ['Sodimac', /\bSODIMAC\b/],
  ['Easy', /\bEASY\b/],
  ['Construmart', /\bCONSTRUMART\b/],
  ['Mercado Libre', /\bMERCADO\s*LIBRE\b/],
  ['McDonald’s', /\bMC\s*DONALD'?S?\b/],
  ['Burger King', /\bBURGER\s*KING\b/],
  ['Doggis', /\bDOGGIS\b/],
  ['Juan Maestro', /\bJUAN\s*MAESTRO\b/],
  ['Starbucks', /\bSTARBUCKS\b/],
  ['Dunkin', /\bDUNKIN\b/],
]

// Encabezados que NO son nombres de comercio. Excluye datos de pagos y documentos.
const LINEA_ADMINISTRATIVA = /(?:R\.?U\.?T\.?|\bRUT\b|BOLETA|FACTURA|FOLIO|DOCUMENTO|GIRO|DIREC|DOMICILIO|TELEFONO|\bFONO\b|\bTEL\b|SUCURSAL|\bLOCAL\b|CAJER[OA]|FECHA|HORA|WWW\.|HTTPS?|IVA|GRACIAS|CLIENTE|ORIGINAL|ELECTRONIC[AO]|TOTAL|NUMERO|\bNRO\b|VENTA|PAGO|TICKET|COMPRA|DESCUENTO|TARJETA|TRANSACCION|AUTORIZACION|OPERACION|\bCAJA\b|\bPOS\b|MEDIO\s*DE\s*PAGO|\bSII\b|\bNETO\b|\bEXENTO\b|\bRECAUD|\bEXIJA|\bVUELTO|\bSUBTOTAL|\bMONTO|\bEMISOR|\bRECEPTOR|\bTIMBRE|\bRESOLUCION|\bRES\.?\s*EXENTA|\bCODIGO|\bBOL\.?|\bN\s*[°º#]|\bCLP\b)/
const FORMA_SOCIETARIA = /\b(?:SPA|S\.?A\.?|LTDA|EIRL|SOCIEDAD|COMERCIALIZADORA|INVERSIONES|DISTRIBUIDORA|SERVICIOS|EMPRESA|EMPRESAS)\b/

function limpiarLineaComercio(linea) {
  return linea
    .replace(/[|_*~^<>]/g, ' ')
    .replace(/^[-.:;#\s]+|[-.:;#\s]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function identificarComercio(lineas) {
  const encabezado = lineas.slice(0, Math.min(22, Math.max(10, Math.ceil(lineas.length * 0.5))))
  // La marca comercial puede aparecer junto a «BOLETA», «SUCURSAL» o «CAJA».
  // En la versión anterior se descartaban esas líneas antes de buscar la marca.
  for (const lineaOriginal of encabezado) {
    const linea = normalizarTexto(lineaOriginal)
    if (/\b(?:PROMOCION|OFERTA|BENEFICIO|PRODUCTO|DESCUENTO|PUNTOS)\b/.test(linea)) continue
    for (const [nombre, expresion] of MARCAS) {
      if (expresion.test(linea)) return { nombre, certeza: 'alta' }
    }
  }

  // Si no hay marca conocida, considerar líneas cortas del encabezado.
  // Se excluyen datos tributarios, teléfonos, montos, calles y fecha.
  const candidatos = []
  for (let indice = 0; indice < Math.min(12, lineas.length); indice++) {
    const original = limpiarLineaComercio(lineas[indice])
    const linea = normalizarTexto(original)
    const letras = (linea.match(/[A-ZÑ]/g) || []).length
    const digitos = (linea.match(/\d/g) || []).length
    if (original.length < 4 || original.length > 58 || letras < 4 || digitos > 3) continue
    if (LINEA_ADMINISTRATIVA.test(linea) || FORMA_SOCIETARIA.test(linea)) continue
    if (/^(?:\d|\$|[+*/=])/.test(linea) || /\d{2}[\/.\-]\d{2}/.test(linea)) continue
    if (/\b(?:CALLE|AVENIDA|AVDA|PASAJE|COMUNA|REGION|CHILE|CONTACTO|EMAIL|CORREO|UNIDAD|PRECIO|CANTIDAD|COD\.?|DESCRIPCION)\b/.test(linea)) continue
    const palabras = linea.split(/\s+/).filter(Boolean)
    if (palabras.length > 6) continue
    const puntaje = (indice === 0 ? 4 : indice < 4 ? 3 : 1) +
      (palabras.length <= 4 ? 2 : 0) + (digitos === 0 ? 2 : 0)
    candidatos.push({ nombre: original, puntaje })
  }
  candidatos.sort((a, b) => b.puntaje - a.puntaje)
  if (candidatos[0]?.puntaje >= 6) return { nombre: candidatos[0].nombre, certeza: 'baja' }
  return { nombre: '', certeza: 'sin identificar' }
}

function identificarFecha(lineas, mesSeleccionado) {
  const candidatos = []
  const patrones = [
    /(?:^|[^\d])(\d{1,2})\s*[\/\.\-]\s*(\d{1,2})\s*[\/\.\-]\s*(20\d{2}|\d{2})(?!\d)/g,
    /(?:^|[^\d])(20\d{2})\s*[\/\.\-]\s*(\d{1,2})\s*[\/\.\-]\s*(\d{1,2})(?!\d)/g,
  ]
  const hoy = new Date()
  for (let i = 0; i < lineas.length; i++) {
    const texto = normalizarTexto(lineas[i])
    for (const patron of patrones) {
      for (const match of texto.matchAll(patron)) {
        const primeroAnio = match[1].length === 4
        let anio = Number(primeroAnio ? match[1] : match[3])
        if (anio < 100) anio += 2000
        const mes = Number(match[2]); const dia = Number(primeroAnio ? match[3] : match[1])
        const fecha = new Date(anio, mes - 1, dia)
        if (fecha.getFullYear() !== anio || fecha.getMonth() !== mes - 1 || fecha.getDate() !== dia) continue
        if (anio < 2010 || fecha.getTime() > hoy.getTime() + 48 * 60 * 60 * 1000) continue
        const valor = `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`
        let puntos = /\b(?:FECHA|EMISION|EMITIDA|COMPRA)\b/.test(texto) ? 6 : 1
        if (mesSeleccionado && valor.startsWith(mesSeleccionado)) puntos += 3
        if (i < 12) puntos += 1
        candidatos.push({ valor, puntos })
      }
    }
  }
  candidatos.sort((a, b) => b.puntos - a.puntos)
  return candidatos[0]?.valor || ''
}

function extraerDatosBoleta(texto, mesSeleccionado) {
  const lineas = texto.split(/\r?\n/).map(linea => linea.trim()).filter(Boolean)
  const unidas = lineas.join(' ')
  const comercioDetectado = identificarComercio(lineas)
  const comercio = comercioDetectado.nombre
  const certezaComercio = comercioDetectado.certeza
  const fecha = identificarFecha(lineas, mesSeleccionado)

  // Elegir únicamente importes asociados a una etiqueta de pago clara.
  // No usar el mayor número de la boleta: puede ser efectivo recibido, RUT u otros datos.
  const candidatos = []
  const RECHAZAR = /SUB\s*TOTAL|TOTAL\s*(?:PRODUCTOS|ARTICULOS|ITEMS|UNIDADES|DESCUENTOS|AHORRO|PUNTOS|EXENTO|AFECTO|NETO|IVA|IMPUESTOS)|\bIVA\b|\bI\.?V\.?A\.?\b|VUELTO|CAMBIO|DESCUENTO|AHORRO|PROPINA|EFECTIVO\s*(?:RECIBIDO|ENTREGADO)|DINERO\s*RECIBIDO|\bNETO\b|\bEXENTO\b|PUNTOS|RECARGO|DONACION|RETENCION|CANTIDAD|TRANSFERENCIA\s*NUMERO/
  const ETIQUETAS = [
    { patron: /TOTAL\s*(?:A\s*PAGAR|PAGADO|DE\s*LA\s*COMPRA|COMPRA|VENTA|BOLETA|GENERAL|FINAL)/, puntos: 12 },
    { patron: /(?:MONTO|IMPORTE|VALOR)\s*(?:TOTAL|A\s*PAGAR|PAGADO)/, puntos: 11 },
    { patron: /(?:A\s*PAGAR|TOTAL\s*PAGO|PAGO\s*TOTAL)/, puntos: 10 },
    { patron: /\bTOTAL\b/, puntos: 7 },
  ]

  for (let i = 0; i < lineas.length; i++) {
    const linea = normalizarTexto(lineas[i])
    if (RECHAZAR.test(linea)) continue
    const etiqueta = ETIQUETAS.find(item => item.patron.test(linea))
    if (!etiqueta) continue
    const coincidencia = etiqueta.patron.exec(linea)
    const resto = lineas[i].slice(coincidencia.index + coincidencia[0].length)
    // Exigir valor monetario plausible; evitar número de caja, cuotas, RUT, fechas, etc.
    const obtenerMontos = cadena => extraerMontos(cadena)
      .filter(valor => valor >= 100 && valor <= 100000000)
    let montos = obtenerMontos(resto)
    let desdeSiguiente = false
    if (montos.length === 0 && lineas[i + 1]) {
      const siguiente = normalizarTexto(lineas[i + 1])
      // Solo la línea inmediatamente siguiente si parece un valor aislado.
      // Así evitamos capturar el precio de un producto o un monto de otra etiqueta.
      if (/^\s*(?:CLP\s*)?\$?\s*\d[\d., ]*\s*$/.test(siguiente)) {
        montos = obtenerMontos(lineas[i + 1])
        desdeSiguiente = true
      }
    }
    // Una línea con varios importes sin etiqueta específica es ambigua.
    if (montos.length !== 1) continue
    candidatos.push({
      valor: montos[0],
      puntuacion: etiqueta.puntos + (i / Math.max(1, lineas.length)) + (desdeSiguiente ? 0.1 : 0),
      origen: linea,
      etiquetaFuerte: etiqueta.puntos >= 10,
    })
  }
  candidatos.sort((a, b) => b.puntuacion - a.puntuacion)
  const principal = candidatos[0]
  const segundo = candidatos.find(c => c.valor !== principal?.valor)
  // Evitar rellenar el monto si dos líneas convincentes dan resultados distintos.
  const conflicto = Boolean(principal && segundo && segundo.puntuacion >= principal.puntuacion - 1)
  const total = conflicto ? null : principal?.valor ?? null
  const certezaTotal = conflicto ? 'conflicto' : !principal ? 'sin identificar' : principal.etiquetaFuerte ? 'alta' : 'media'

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
  return { comercio, certezaComercio, fecha, total, certezaTotal, categoria }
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
  const [certezaComercio, setCertezaComercio] = useState('sin identificar')
  const [fecha, setFecha] = useState('')
  const [total, setTotal] = useState('')
  const [certezaTotal, setCertezaTotal] = useState('sin identificar')
  const [categoria, setCategoria] = useState('Alimentación')
  const [metodoPago, setMetodoPago] = useState('Débito')
  const [etiquetaPago, setEtiquetaPago] = useState('')
  const [leyendo, setLeyendo] = useState(false)
  const [estabilidad, setEstabilidad] = useState('comprobando')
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
    setPorcentaje(0)
    setTextoDetectado('')
    setComercio('')
    setCertezaComercio('sin identificar')
    setFecha('')
    setTotal('')
    setCertezaTotal('sin identificar')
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
      // Primero OCR sobre la imagen original: el contraste forzado de la
      // versión anterior puede borrar letras finas en boletas arrugadas.
      const original = await trabajador.recognize(fuente)
      if (lecturaId !== lecturaIdRef.current) return
      let texto = original.data.text || ''
      let datos = extraerDatosBoleta(texto, mesSeleccionado)
      // Segundo intento únicamente si faltan datos importantes.
      if (!datos.comercio || !datos.fecha || !datos.total) {
        try {
          const mejorada = await prepararImagen(fuente)
          const segundaLectura = await trabajador.recognize(mejorada)
          if (lecturaId !== lecturaIdRef.current) return
          const textoAlternativo = segundaLectura.data.text || ''
          const alternativos = extraerDatosBoleta(textoAlternativo, mesSeleccionado)
          // No sobrescribir datos correctos de la primera lectura.
          // Solo tomar sugerencias ausentes; todo requiere revisión final.
          if (!datos.comercio && alternativos.comercio) {
            datos.comercio = alternativos.comercio
            datos.certezaComercio = alternativos.certezaComercio
          }
          if (!datos.fecha && alternativos.fecha) datos.fecha = alternativos.fecha
          if (!datos.total && alternativos.total) {
            datos.total = alternativos.total
            datos.certezaTotal = alternativos.certezaTotal
          }
          if (datos.categoria === 'Otros' && alternativos.categoria !== 'Otros') datos.categoria = alternativos.categoria
          texto = `${texto}\n\n--- Segunda lectura (contraste) ---\n${textoAlternativo}`
        } catch { /* Mantener resultado de la imagen original */ }
      }
      if (lecturaId !== lecturaIdRef.current) return
      setTextoDetectado(texto)
      if (datos.comercio) setComercio(datos.comercio)
      setCertezaComercio(datos.certezaComercio)
      if (datos.fecha) setFecha(datos.fecha)
      if (datos.total) setTotal(String(datos.total))
      setCertezaTotal(datos.certezaTotal)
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
    setCertezaComercio('sin identificar')
    setCertezaTotal('sin identificar')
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

    if (etiquetaPago.replace(/\D/g, '').length >= 12) {
      setMensaje('No escribas números de tarjeta. Usa solo un nombre como Débito personal.')
      return
    }
    onConfirmar({
      tipo: 'gasto', nombre: comercio.trim(), fecha,
      monto, categoria, metodoPago, etiquetaPago: etiquetaPago.trim().slice(0, 40)
    })
  }

  return (
    <section className="panel escaner-boleta" style={{ maxWidth: 760, marginInline: 'auto' }}>
      <style>{`
        .fdh-escaneo-marco {
          position: relative;
          isolation: isolate;
          overflow: hidden;
          border-radius: 14px;
          background: #EEF3F0;
          min-height: 80px;
        }
        .fdh-escaneo-imagen {
          display: block;
          width: 100%;
          max-height: 340px;
          object-fit: contain;
          margin-inline: auto;
        }
        .fdh-escaneo-capa {
          position: absolute;
          inset: 0;
          pointer-events: none;
          border: 1px solid rgba(23, 107, 82, .45);
          border-radius: inherit;
          background: linear-gradient(to bottom, rgba(15, 46, 34, .035), transparent 28%, rgba(15, 46, 34, .055));
        }
        .fdh-escaneo-linea {
          position: absolute;
          left: 5%;
          right: 5%;
          top: 0;
          height: 3px;
          border-radius: 99px;
          background: #2DD19B;
          box-shadow: 0 0 10px 3px rgba(45, 209, 155, .55), 0 0 28px 8px rgba(45, 209, 155, .18);
          animation: fdh-linea-escaneo 2.4s ease-in-out infinite alternate;
        }
        .fdh-escaneo-esquina {
          position: absolute;
          width: 20px;
          height: 20px;
          border-color: #2DD19B;
          border-style: solid;
          border-width: 0;
          opacity: .9;
        }
        .fdh-esquina-1 { top: 10px; left: 10px; border-top-width: 3px; border-left-width: 3px; }
        .fdh-esquina-2 { top: 10px; right: 10px; border-top-width: 3px; border-right-width: 3px; }
        .fdh-esquina-3 { bottom: 10px; left: 10px; border-bottom-width: 3px; border-left-width: 3px; }
        .fdh-esquina-4 { bottom: 10px; right: 10px; border-bottom-width: 3px; border-right-width: 3px; }
        @keyframes fdh-linea-escaneo {
          from { top: 7%; }
          to { top: 93%; }
        }
        @media (prefers-reduced-motion: reduce) {
          .fdh-escaneo-linea { animation: none; top: 50%; }
        }
      `}</style>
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
          <p role="status" style={{ margin: 0, fontWeight: 600, color: 'inherit' }}>
            {estabilidad === 'estable'
              ? '✓ Cámara estable. Puedes capturar la boleta.'
              : estabilidad === 'movimiento'
                ? '↔ Hay movimiento. Mantén el teléfono quieto un momento.'
                : 'Comprobando estabilidad de la cámara...'}
          </p>
          <button type="button" className="guardar" onClick={() => capturarImagen()}>
            Capturar boleta
          </button>
          {estabilidad !== 'estable' && (
            <button type="button" className="boton-secundario" onClick={() => capturarImagen(true)}>
              Capturar igualmente
            </button>
          )}
          <button type="button" className="cancelar" onClick={volver}>
            Volver
          </button>
        </div>
      )}

      {modo === 'revision' && (
        <div style={{ display: 'grid', gap: 16 }}>
          {imagen && (
            <div className={`fdh-escaneo-marco${leyendo ? ' fdh-escaneo-activo' : ''}`}>
              <img
                src={imagen}
                alt="Vista previa de la boleta"
                className="fdh-escaneo-imagen"
              />
              {leyendo && (
                <div className="fdh-escaneo-capa" aria-hidden="true">
                  <span className="fdh-escaneo-linea" />
                  <span className="fdh-escaneo-esquina fdh-esquina-1" />
                  <span className="fdh-escaneo-esquina fdh-esquina-2" />
                  <span className="fdh-escaneo-esquina fdh-esquina-3" />
                  <span className="fdh-escaneo-esquina fdh-esquina-4" />
                </div>
              )}
            </div>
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
              <input style={estilos.campo} value={comercio} onChange={(e) => { setComercio(e.target.value); setCertezaComercio('revisado por usuario') }} placeholder="Ej.: Supermercado" required />
              <span style={{ fontSize: 13, color: 'inherit', opacity: 0.78 }}>
                {certezaComercio === 'alta'
                  ? 'Nombre comercial reconocido. Confirma que corresponda a tu boleta.'
                  : certezaComercio === 'baja'
                    ? 'Nombre sugerido a partir del encabezado. Verifícalo antes de guardar.'
                    : certezaComercio === 'revisado por usuario'
                      ? 'Nombre editado manualmente.'
                      : 'No identificamos el comercio con seguridad. Escríbelo manualmente.'}
              </span>
            </label>
            <label style={estilos.etiqueta}>
              Fecha de compra
              <input style={estilos.campo} type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} required />
            </label>
            <label style={estilos.etiqueta}>
              Total en pesos chilenos
              <input style={estilos.campo} type="number" min="1" step="1" value={total} onChange={(e) => { setTotal(e.target.value); setCertezaTotal('revisado por usuario') }} placeholder="Ej.: 15990" required />
              <span style={{ fontSize: 13, color: 'inherit', opacity: 0.8 }}>
                {certezaTotal === 'alta' ? 'Monto detectado junto a una etiqueta de pago. Verifica que sea el total final.'
                  : certezaTotal === 'media' ? 'Monto sugerido a partir de «TOTAL». Revísalo con la boleta.'
                  : certezaTotal === 'conflicto' ? 'Encontramos varios totales posibles. Escribe el monto pagado para evitar errores.'
                  : certezaTotal === 'revisado por usuario' ? 'Monto corregido manualmente. Compruébalo antes de aceptar.'
                  : 'No encontramos un total claro. Escríbelo manualmente.'}
              </span>
            </label>
            <label style={estilos.etiqueta}>
              Categoría
              <select style={estilos.campo} value={categoria} onChange={(e) => setCategoria(e.target.value)}>
                {CATEGORIAS.map((opcion) => <option key={opcion} value={opcion}>{opcion}</option>)}
              </select>
            </label>
            <label style={estilos.etiqueta}>
              ¿Cómo pagaste?
              <select style={estilos.campo} value={metodoPago} onChange={(e) => setMetodoPago(e.target.value)}>
                {METODOS_PAGO.map((opcion) => <option key={opcion} value={opcion}>{opcion}</option>)}
              </select>
            </label>
            <label style={estilos.etiqueta}>
              Nombre para reconocer tu tarjeta o cuenta (opcional)
              <input style={estilos.campo} type="text" maxLength={40} autoComplete="off"
                value={etiquetaPago} onChange={(e) => setEtiquetaPago(e.target.value)}
                placeholder="Ej.: Débito personal" />
              <span style={{ fontSize: 13, opacity: 0.8 }}>
                No escribas números de tarjeta, CVV, PIN ni contraseñas.
                {metodoPago === 'Crédito' && ' Al pagar la tarjeta más adelante, evita registrar otra vez esta compra como gasto.'}
              </span>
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
