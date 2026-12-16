import { verificarArchivoBoleta } from './archivoBoleta'

/**
 * Abre la fotografía elegida (Google Fotos, galería, WhatsApp o Archivos).
 * Sin servidores ni permisos para leer toda la galería. Devuelve un JPEG
 * normalizado, que se utiliza tanto para la vista previa como para el OCR.
 */
const LADO_MAXIMO = 3200
const LIMITE_PIXELES = 90_000_000

function fotoError(mensaje, codigo) {
  const error = new Error(mensaje)
  error.codigo = codigo
  return error
}

function imagenDesdeUrl(url) {
  return new Promise((resolver, rechazar) => {
    const img = new Image()
    let fin = false
    const terminar = (error) => {
      if (fin) return
      fin = true
      clearTimeout(reloj)
      img.onload = img.onerror = null
      if (error) { img.src = ''; rechazar(error) }
      else resolver(img)
    }
    const reloj = setTimeout(() => terminar(fotoError('No se pudo abrir esta imagen.', 'TIEMPO')), 20000)
    img.onload = () => img.naturalWidth > 0 && img.naturalHeight > 0
      ? terminar() : terminar(fotoError('La foto no contiene imagen visible.', 'SIN_PIXELES'))
    img.onerror = () => terminar(fotoError('Este navegador no pudo leer el formato directamente.', 'DECODIFICACION'))
    img.src = url
  })
}

async function abrirFotoNativa(blob) {
  let url = ''
  try {
    url = URL.createObjectURL(blob)
    return await imagenDesdeUrl(url)
  } catch (error) {
    if (typeof createImageBitmap === 'function') {
      try { return await createImageBitmap(blob, { imageOrientation: 'from-image' }) }
      catch { /* Algunos Android solo admiten <img> y otros ImageBitmap. */ }
      try { return await createImageBitmap(blob) }
      catch { /* Continuar con un último intento local. */ }
    }
    // Última alternativa: algunos entornos bloquean blob: pero aceptan data:.
    if (typeof FileReader !== 'undefined' && blob.size <= 20 * 1024 * 1024) {
      try {
        const data = await new Promise((resolve, reject) => {
          const lector = new FileReader()
          lector.onload = () => resolve(lector.result)
          lector.onerror = () => reject(lector.error)
          lector.readAsDataURL(blob)
        })
        return await imagenDesdeUrl(data)
      } catch { /* Mantener el error original. */ }
    }
    throw error
  } finally {
    if (url) URL.revokeObjectURL(url)
  }
}

function imagenCompatible(objeto) {
  return objeto && typeof objeto === 'object' &&
    (('width' in objeto && 'height' in objeto) ||
     ('naturalWidth' in objeto && 'naturalHeight' in objeto))
}

function primerResultado(valor) {
  return Array.isArray(valor) ? valor[0] : valor
}

async function convertirHeic(blob) {
  // 1. La foto ya se intentó abrir nativamente antes de llegar aquí.
  // 2. Importación diferida: solo carga el decodificador para HEIC/HEIF.
  let heicTo
  try { ({ heicTo } = await import('heic-to/csp')) }
  catch { throw fotoError('No se pudo preparar esta foto HEIC en el teléfono.', 'CONVERSOR_HEIC') }
  // Distintas versiones de Android admiten salidas distintas del decodificador.
  // Intentar bitmap, JPEG y PNG, sin enviar nada fuera del dispositivo.
  for (const formato of ['bitmap', 'image/jpeg', 'image/png']) {
    try {
      const convertido = primerResultado(await heicTo({
        blob, type: formato, quality: 0.92
      }))
      if (imagenCompatible(convertido)) return convertido
      if (convertido instanceof Blob && convertido.size > 0) {
        try { return await abrirFotoNativa(convertido) }
        catch { /* probar siguiente salida */ }
      }
    } catch { /* fallback con otro formato de salida */ }
  }
  throw fotoError('Este teléfono no pudo abrir la foto seleccionada. Intenta otra vez o toma una foto nueva.', 'HEIC_INCOMPATIBLE')
}

function exportarJpeg(lienzo) {
  return new Promise((resolver, rechazar) => {
    if (typeof lienzo.toBlob !== 'function') {
      rechazar(fotoError('No se pudo preparar esta fotografía.', 'CANVAS'))
      return
    }
    try {
      lienzo.toBlob((blob) => {
        if (blob?.size) resolver(blob)
        else rechazar(fotoError('No se pudo convertir esta foto.', 'JPEG'))
      }, 'image/jpeg', 0.94)
    } catch { rechazar(fotoError('No se pudo convertir esta foto.', 'JPEG')) }
  })
}

async function normalizarAImagen(imagen) {
  const ancho = Number(imagen.naturalWidth || imagen.width)
  const alto = Number(imagen.naturalHeight || imagen.height)
  if (!Number.isFinite(ancho) || !Number.isFinite(alto) || ancho < 1 || alto < 1 ||
      ancho * alto > LIMITE_PIXELES) {
    throw fotoError('La fotografía tiene una resolución incompatible. Elige otra.', 'RESOLUCION')
  }
  const escala = Math.min(1, LADO_MAXIMO / Math.max(ancho, alto))
  const lienzo = document.createElement('canvas')
  lienzo.width = Math.max(1, Math.round(ancho * escala))
  lienzo.height = Math.max(1, Math.round(alto * escala))
  try {
    const contexto = lienzo.getContext('2d', { alpha: false })
    if (!contexto) throw fotoError('No se pudo procesar la fotografía.', 'CANVAS')
    contexto.fillStyle = '#ffffff' // fondos transparentes blancos, nunca negros
    contexto.fillRect(0, 0, lienzo.width, lienzo.height)
    contexto.imageSmoothingEnabled = true
    contexto.imageSmoothingQuality = 'high'
    contexto.drawImage(imagen, 0, 0, lienzo.width, lienzo.height)
    const blob = await exportarJpeg(lienzo)
    return blob
  } finally {
    lienzo.width = 0
    lienzo.height = 0
  }
}

export async function prepararFotoParaEscaneo(archivo) {
  const revision = await verificarArchivoBoleta(archivo)
  if (!revision.ok) throw fotoError(revision.mensaje, 'ARCHIVO')
  // Reescribe MIME basándose en contenido, sin alterar los bytes originales.
  const fuente = archivo.slice(0, archivo.size, revision.mime)
  let imagen
  try {
    try { imagen = await abrirFotoNativa(fuente) }
    catch (error) {
      if (revision.formato === 'heic') imagen = await convertirHeic(fuente)
      else throw fotoError(
        'No se pudo abrir esta fotografía en el teléfono. Prueba otra o toma una foto nueva.',
        'FORMATO_NO_DECODIFICADO'
      )
    }
    // Nunca retornamos un HEIC crudo: el OCR y la vista previa usan JPEG.
    return await normalizarAImagen(imagen)
  } finally {
    if (imagen && typeof imagen.close === 'function') imagen.close()
  }
}
