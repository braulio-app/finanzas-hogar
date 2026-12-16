/* Finanzas del Hogar — lector de boletas chilenas 3.3.
 * Analiza indicios diferentes, sin fabricar importes o usar folios/RUT como total.
 * Esta lógica no envía datos a servidores ni almacena fotografías.
 */
export function normalizarTexto(valor) {
  return String(valor ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase()
}

export function leerMontoCLP(valor) {
  if (typeof valor === 'number') return Number.isSafeInteger(valor) && valor > 0 && valor <= 100000000 ? valor : null
  const bruto = String(valor ?? '').trim().replace(/^(?:CLP|\$)\s*/i, '').replace(/\s/g, '')
  if (!bruto || !/^\d[\d.,]*$/.test(bruto)) return null
  if (!/^\d{1,8}$/.test(bruto) && !/^\d{1,3}(?:[.,]\d{3})+$/.test(bruto)) return null
  const numero = Number(bruto.replace(/[.,]/g, ''))
  return Number.isSafeInteger(numero) && numero > 0 && numero <= 100000000 ? numero : null
}

function limpiarFecha(valor) {
  const texto = String(valor ?? '').trim()
  const m = texto.match(/^(?:(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})|(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4}))$/)
  if (!m) return ''
  let anio = Number(m[1] || m[6])
  const mes = Number(m[2] || m[5]); const dia = Number(m[3] || m[4])
  if (anio < 100) anio += 2000
  const fecha = new Date(anio, mes - 1, dia)
  if (anio < 2010 || fecha.getFullYear() !== anio || fecha.getMonth() !== mes - 1 || fecha.getDate() !== dia) return ''
  if (fecha.getTime() > Date.now() + 2 * 86400000) return ''
  return `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`
}

function fechasEnLinea(linea) {
  const matches = String(linea).match(/(?:20\d{2}[-/.]\d{1,2}[-/.]\d{1,2}|\d{1,2}[-/.]\d{1,2}[-/.](?:20\d{2}|\d{2}))/g) || []
  return [...new Set(matches.map(limpiarFecha).filter(Boolean))]
}

function dineroFinalLinea(linea) {
  // Un importe debe estar completo. «2.93» no es «2.930».
  const limpio = String(linea).trim()
    .replace(/(?:\s+[A-Za-zÑñ]{1,2}|\s*[-—|}\]=]{1,4})\s*$/, '').trim()
  const m = limpio.match(/(?:^|\s|[:=>])(?:CLP\s*)?\$?\s*(\d{1,3}(?:[.,]\d{3})+|\d{1,8})\s*$/i)
  return m ? leerMontoCLP(m[1]) : null
}

function nombreComercio(lineas) {
  const MARCAS = [
    ['Líder', /\bLIDER\b/], ['Jumbo', /\bJUMBO\b/], ['Santa Isabel', /\bSANTA ISABEL\b/],
    ['Unimarc', /\bUNIMARC\b/], ['Tottus', /\bTOTTUS\b/], ['OK Market', /\bOK MARKET\b/],
    ['Cruz Verde', /\bCRUZ VERDE\b/], ['Salcobrand', /\bSALCOBRAND\b/], ['Copec', /\bCOPEC\b/],
    ['Falabella', /\bFALABELLA\b/], ['Sodimac', /\bSODIMAC\b/],
  ]
  const encabezado = lineas.slice(0, 22)
  for (const l of encabezado) for (const [nombre, patron] of MARCAS) if (patron.test(normalizarTexto(l))) return nombre
  for (const l of encabezado) {
    const n = normalizarTexto(l)
    if (/^(?:SOC\.?\s+(?:COMERCIAL|COM\.?\b)|SOCIEDAD\s+COMERCIAL|COMERCIAL\s+[A-Z])/.test(n) && n.length < 90) return l
  }
  for (const l of encabezado.slice(0, 12)) {
    const n = normalizarTexto(l)
    if (n.length < 6 || n.length > 62 || (n.match(/\d/g) || []).length > 2) continue
    if (/BOLETA|RUT|FECHA|HORA|GIRO|SUCURSAL|COMUNA|LOCAL|CAJA|TRANSACCION|DOCUMENTO|FONO|WWW|IVA|TOTAL|ARTICULO|COD\.|ELECTRONIC|CLIENTE|CAJERO|VENDEDOR|TIMBRE/.test(n)) continue
    if (n.split(/\s+/).length <= 8) return l
  }
  return ''
}

function medioPago(lineas) {
  const t = normalizarTexto(lineas.join(' '))
  if (/TARJETA\s+DEB[IL1]T[O0]|\bDEBITO\b|RED\s*COMPRA/.test(t)) return 'Débito'
  if (/TARJETA\s+CREDITO|\bCREDITO\b/.test(t)) return 'Crédito'
  if (/TRANSFERENCIA\s+(?:BANCARIA|REALIZADA)|PAGO\s+TRANSFERENCIA/.test(t)) return 'Transferencia'
  if (/EFECTIVO\s+(?:PAGADO|TOTAL|RECIBIDO)|FORMA\s+DE\s+PAGO\s+EFECTIVO/.test(t)) return 'Efectivo'
  return 'Otro'
}

function categoriaGasto(lineas) {
  const t = normalizarTexto(lineas.join(' '))
  if (/DORITOS|GASEOSA|ALIMENTACION|SUPERMERCADO|LIDER|JUMBO|UNIMARC|BEBIDAS|PANADERIA|RESTAURANTE|ALIMENTOS|OK MARKET/.test(t)) return 'Alimentación'
  if (/FARMACIA|CRUZ VERDE|SALCOBRAND|CLINICA/.test(t)) return 'Salud'
  if (/BENCINA|COPEC|SHELL|COMBUSTIBLE|PEAJE/.test(t)) return 'Transporte'
  if (/ELECTRICIDAD|ENEL|CGE/.test(t)) return 'Luz'
  return 'Otros'
}

function esEtiquetaContable(l) {
  return /(?:TOTAL\s+(?:NETO|METO|VENTA|VENIA|A\s+PAGAR|PAGO|GENERAL)|\bNETO\b|\bIVA\b|I\.?V\.?A\.?|\bSUBTOTAL\b|FORMA\s+DE\s+PAGO|MEDIO\s+DE\s+PAGO|TARJETA\s+(?:DEBITO|CREDITO))/.test(l)
}

function leerIndicios(texto) {
  const lineas = String(texto ?? '').split(/\r?\n/).map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean)
  const fechaEtiquetada = new Set()
  const totales = new Set(); const pagos = new Set(); const netos = new Set(); const iva = new Set()
  const productos = new Set()
  let enProductos = false
  for (let i = 0; i < lineas.length; i++) {
    const l = normalizarTexto(lineas[i]); const siguiente = lineas[i + 1] || ''
    if (/\b(?:FECHA|FECHAS|EMISION|EMITIDO)\b/.test(l) && !/VENCIMIENTO|EXPIRACION/.test(l)) {
      const fechas = fechasEnLinea(lineas[i])
      for (const f of fechas.length ? fechas : fechasEnLinea(siguiente)) fechaEtiquetada.add(f)
    }
    if (/COD[._\s]*PROD|ARTICULO\s+CANTIDAD\s+VALOR|DESCRIPCION\s+CANTIDAD/.test(l)) { enProductos = true; continue }
    if (esEtiquetaContable(l)) enProductos = false
    let monto = dineroFinalLinea(lineas[i])
    // En algunos OCR el rótulo y el valor quedan en renglones separados.
    // Solo enlazar si la línea siguiente contiene un importe sin texto ni códigos.
    if (monto === null && esEtiquetaContable(l) && /^\s*(?:\$\s*)?\d{1,3}(?:[.,]\d{3})+\s*$/.test(siguiente)) {
      monto = dineroFinalLinea(siguiente)
    }
    if (monto === null) continue
    if (/^.{0,5}\b(?:TOTAL\s+(?:NETO|METO)|NETO|SUBTOTAL)(?:\s|$)/.test(l)) netos.add(monto)
    else if (/^.{0,7}\b(?:IVA|I\.?V\.?A\.?)(?:\s|$)/.test(l) && !/\d\s*%/.test(l)) iva.add(monto)
    else if (/^(?:.{0,2}\s)?(?:TOTAL\s+(?:VENTA|VENIA|A\s+PAGAR|PAGADO|GENERAL|FINAL|BOLETA|COMPRA)|MONTO\s+TOTAL|IMPORTE\s+TOTAL|TOTAL)(?:\s|$)/.test(l) &&
      !/^(?:TOTAL\s+(?:NETO|METO|IVA|PRODUCTOS|ARTICULOS|DESCUENTOS|EXENTO|AFECTO|AHORRO|PUNTOS))/.test(l)) totales.add(monto)
    else if (/^(?:TARJETA\s+(?:DEB[IL1]T[O0]|CREDITO)|PAGO\s+(?:DEBITO|CREDITO|TARJETA)|(?:PAGADO\s+CON\s+)?(?:DEBITO|CREDITO))(?:\s|$)/.test(l)) pagos.add(monto)
    else if (enProductos && /\d{8,}\s+.{4,}\s+[1-9]\d*\s+[\d.,]+\s*$/.test(l)) productos.add(monto)
  }
  return { lineas, fechaEtiquetada, totales, pagos, netos, iva, productos }
}

function unico(set) { return set.size === 1 ? [...set][0] : null }

export function interpretarBoleta({ texto = '', mesSeleccionado = '', proveedor = null } = {}) {
  const e = leerIndicios(texto)
  const nube = proveedor && typeof proveedor === 'object' ? proveedor : {}
  const alertas = []; const sugerencias = {}
  const fechaLocal = unico(e.fechaEtiquetada)
  const fechaNube = limpiarFecha(nube.fecha)
  let fecha = ''
  if (e.fechaEtiquetada.size > 1 || (fechaLocal && fechaNube && fechaLocal !== fechaNube)) {
    alertas.push('Se encontraron fechas distintas. Comprueba la fecha de emisión.')
  } else fecha = fechaLocal || fechaNube || ''
  if (!fecha) alertas.push('No se identificó la fecha.')
  if (fecha && mesSeleccionado && !fecha.startsWith(mesSeleccionado)) {
    sugerencias.fechaFueraDeMes = fecha
    alertas.push('La fecha pertenece a otro mes.')
    fecha = ''
  }

  const totalNube = leerMontoCLP(nube.total)
  const neto = unico(e.netos); const impuesto = unico(e.iva)
  const calculoIVA = neto !== null && impuesto !== null && neto + impuesto <= 100000000 ? neto + impuesto : null
  const sumProductos = e.productos.size >= 2 ? [...e.productos].reduce((a,b) => a+b,0) : null
  const candidatos = new Set([...e.totales, ...e.pagos])
  if (calculoIVA !== null) candidatos.add(calculoIVA)
  if (sumProductos !== null) candidatos.add(sumProductos)
  if (totalNube !== null) candidatos.add(totalNube)

  const evaluados = [...candidatos].map(valor => {
    const enTotal = e.totales.has(valor)
    const enPago = e.pagos.has(valor)
    const porIVA = calculoIVA === valor
    const porProductos = sumProductos === valor
    const enNube = totalNube === valor
    const fuentes = [enTotal, enPago, porIVA, porProductos, enNube].filter(Boolean).length
    // No sumamos OCR original + OCR mejorado como fuentes independientes.
    const puntos = (enTotal ? 2 : 0) + (enPago ? 2 : 0) + (porIVA ? 3 : 0) +
      (porProductos ? 2 : 0) + (enNube ? 1 : 0)
    return { valor, puntos, fuentes, enTotal, enPago, porIVA, porProductos }
  }).sort((a,b) => b.puntos-a.puntos || b.fuentes-a.fuentes)
  const primero = evaluados[0]
  const segundo = evaluados[1]
  let total = null; let verificacion = ''
  // Sólo se aceptan dos pruebas de distinto tipo (p.ej. TOTAL + NETO/IVA).
  // Si un OCR produjo «TOTAL 48», pero el cálculo y el pago marcan 2.930,
  // el importe 48 no debe bloquear el importe corroborado.
  const evidenciaFuerte = primero && primero.fuentes >= 2 && primero.puntos >= 4
  const empatePeligroso = segundo && segundo.fuentes >= 2 && segundo.puntos >= primero.puntos - 1
  const incompatibilidadIVA = calculoIVA !== null && primero && primero.valor !== calculoIVA
  const pagoContradictorio = primero && e.pagos.size === 1 && !e.pagos.has(primero.valor)
  if (evidenciaFuerte && !empatePeligroso && !incompatibilidadIVA && !pagoContradictorio) {
    total = primero.valor
    const partes = []
    if (primero.porIVA) partes.push('neto + IVA')
    if (primero.enPago) partes.push('pago')
    if (primero.enTotal) partes.push('total impreso')
    if (primero.porProductos) partes.push('productos')
    verificacion = partes.join(' · ')
    if (segundo && segundo.valor !== primero.valor) alertas.push('Se descartó otra cifra porque no coincidía con las comprobaciones.')
  } else {
    if (primero?.valor) sugerencias.totalSinCorroborar = primero.valor
    alertas.push('El total necesita revisión manual.')
  }

  const comercioLocal = nombreComercio(e.lineas)
  const comercio = comercioLocal || String(nube.comercio ?? '').trim()
  const metodoLocal = medioPago(e.lineas)
  const metodoNube = ['Débito', 'Crédito', 'Efectivo', 'Transferencia'].includes(nube.metodoPago) ? nube.metodoPago : 'Otro'
  return {
    comercio, fecha, total, metodoPago: metodoLocal !== 'Otro' ? metodoLocal : metodoNube,
    categoria: categoriaGasto(e.lineas), verificacion, alertas, sugerencias,
    fuente: nube.fuente === 'google-document-ai' ? 'IA + revisión' : 'Lectura local',
  }
}

// Se conserva este adaptador para compatibilidad con integraciones futuras.
export function leerEntidadesDocumentAI(documento) {
  const entidades = Array.isArray(documento?.entities) ? documento.entities : []
  const buscar = tipo => entidades.filter(x => x.type === tipo).sort((a,b)=>(b.confidence || 0)-(a.confidence || 0))[0]
  const nombre = buscar('supplier_name'); const fecha = buscar('receipt_date')
  const total = buscar('total_amount'); const pago = buscar('payment_type')
  const money = total?.normalizedValue?.moneyValue
  let monto = null
  if (money && (!money.currencyCode || money.currencyCode === 'CLP') && Number(money.nanos || 0) === 0) {
    monto = leerMontoCLP(Number(money.units))
  }
  if (monto === null && total?.mentionText) monto = leerMontoCLP(total.mentionText)
  const p = normalizarTexto(pago?.mentionText || pago?.normalizedValue?.text || '')
  const metodoPago = /DEBIT/.test(p) ? 'Débito' : /CREDIT/.test(p) ? 'Crédito'
    : /CASH|EFECTIVO/.test(p) ? 'Efectivo' : /TRANSFER/.test(p) ? 'Transferencia' : 'Otro'
  return {
    fuente: 'google-document-ai', texto: String(documento?.text || ''),
    comercio: nombre?.mentionText || '',
    fecha: fecha?.normalizedValue?.dateValue
      ? [fecha.normalizedValue.dateValue.year, String(fecha.normalizedValue.dateValue.month).padStart(2,'0'), String(fecha.normalizedValue.dateValue.day).padStart(2,'0')].join('-')
      : fecha?.normalizedValue?.text || fecha?.mentionText || '',
    total: monto, metodoPago,
  }
}

/**
 * Mensajes puntuales para la interfaz. No infiere que una foto esté borrosa:
 * avisa solo si el resultado no pudo comprobar un campo importante.
 * El componente oculta el aviso cuando el usuario corrige ese campo.
 */
export function avisosLectura(datos = {}) {
  const alertas = Array.isArray(datos.alertas) ? datos.alertas.join(' ') : ''
  const hayFecha = Boolean(String(datos.fecha ?? '').trim())
  const hayComercio = Boolean(String(datos.comercio ?? '').trim())
  const hayTotal = Number.isFinite(Number(datos.total)) && Number(datos.total) > 0
  let fecha = ''
  if (!hayFecha) {
    fecha = datos.sugerencias?.fechaFueraDeMes
      ? 'La fecha corresponde a otro mes. Revisa el mes seleccionado antes de registrar.'
      : /fechas distintas/i.test(alertas)
        ? 'Se leyeron fechas diferentes. Comprueba cuál es la fecha de compra.'
        : 'No se pudo leer bien la fecha. Escríbela o toma otra foto.'
  }
  return {
    comercio: hayComercio ? '' : 'No se pudo identificar el comercio. Escríbelo o toma otra foto.',
    fecha,
    total: hayTotal ? '' : 'No se pudo confirmar el total pagado. Revísalo en la boleta o toma otra foto.',
  }
}
