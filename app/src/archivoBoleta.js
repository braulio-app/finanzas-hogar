/**
 * Validación de formatos basada en firmas reales, no en nombre ni MIME.
 * Nunca interpreta SVG/HTML como imagen: evita contenido activo.
 * Google Fotos puede entregar el archivo sin extensión ni tipo.
 */
export const LIMITE_FOTO_BOLETA = 30 * 1024 * 1024

function coincide(bytes, desplazamiento, texto) {
  return desplazamiento + texto.length <= bytes.length &&
    [...texto].every((letra, indice) => bytes[desplazamiento + indice] === letra.charCodeAt(0))
}

export function detectarFormatoBoleta(bytes) {
  if (!bytes || bytes.length < 4) return null
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpeg'
  if ([137,80,78,71,13,10,26,10].every((byte, i) => bytes[i] === byte)) return 'png'
  if (coincide(bytes, 0, 'RIFF') && coincide(bytes, 8, 'WEBP')) return 'webp'
  if (coincide(bytes, 0, 'GIF87a') || coincide(bytes, 0, 'GIF89a')) return 'gif'
  if (coincide(bytes, 0, 'BM')) return 'bmp'
  // TIFF: varias aplicaciones escanean boletas como .tif.
  if ([73,73,42,0].every((v,i) => bytes[i] === v) ||
      [77,77,0,42].every((v,i) => bytes[i] === v)) return 'tiff'
  // HEIF/HEIC y AVIF: contenedor ISO BMFF; marcas principales o compatibles.
  // Un HEIC también puede tener como marca principal "mif1".
  if (coincide(bytes, 4, 'ftyp')) {
    const limite = Math.min(bytes.length - 3, 128)
    const marcas = new Set()
    // El primer brand está en 8 y los compatibles empiezan en 16.
    for (let indice = 8; indice < limite; indice += 4) {
      if (indice === 12) continue // versión menor, no es marca
      marcas.add(String.fromCharCode(...bytes.subarray(indice, indice + 4)))
    }
    if (['avif','avis'].some(item => marcas.has(item))) return 'avif'
    if (['heic','heix','hevc','hevx','heim','heis','hevm','hevs',
         'heif','mif1','msf1'].some(item => marcas.has(item))) return 'heic'
  }
  return null
}

const MIMES = {
  jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp',
  gif: 'image/gif', bmp: 'image/bmp', avif: 'image/avif',
  heic: 'image/heic', tiff: 'image/tiff'
}

export async function verificarArchivoBoleta(archivo) {
  if (!archivo || typeof archivo.slice !== 'function') {
    return { ok: false, mensaje: 'Selecciona una fotografía de la boleta.' }
  }
  if (archivo.size === 0) {
    return { ok: false, mensaje: 'La foto no se descargó correctamente. Selecciónala otra vez.' }
  }
  if (archivo.size > LIMITE_FOTO_BOLETA) {
    return { ok: false, mensaje: 'La foto supera los 30 MB. Elige una versión más pequeña.' }
  }
  let bytes
  try { bytes = new Uint8Array(await archivo.slice(0, 160).arrayBuffer()) }
  catch { return { ok: false, mensaje: 'No se pudo recibir la foto desde el teléfono. Intenta otra vez.' } }
  const formato = detectarFormatoBoleta(bytes)
  if (!formato) {
    return { ok: false, mensaje: 'No se reconoce el formato de esta imagen. Prueba otra fotografía.' }
  }
  return { ok: true, formato, mime: MIMES[formato] }
}
