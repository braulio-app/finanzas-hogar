/**
 * Pretratamiento gratuito en el dispositivo. NO sube ni almacena fotos.
 * Busca papel claro de forma conservadora, ajusta contraste local (CLAHE),
 * y devuelve un canvas que Tesseract.js puede reconocer directamente.
 * Si no detecta papel con claridad, no recorta la imagen.
 */

export function limitesPapelRGBA(datos, ancho, alto) {
  // Submuestreo: se evita analizar fotos completas en un teléfono de pocos recursos.
  const gx = 72; const gy = 96
  const mascara = new Uint8Array(gx * gy)
  for (let y = 0; y < gy; y++) {
    const sy = Math.min(alto - 1, Math.floor((y + .5) * alto / gy))
    for (let x = 0; x < gx; x++) {
      const sx = Math.min(ancho - 1, Math.floor((x + .5) * ancho / gx))
      const p = (sy * ancho + sx) * 4
      const r = datos[p]; const g = datos[p + 1]; const b = datos[p + 2]
      const mx = Math.max(r, g, b); const mn = Math.min(r, g, b)
      mascara[y * gx + x] = (r + g + b) / 3 > 174 && mx - mn < 53 ? 1 : 0
    }
  }
  const visitados = new Uint8Array(gx * gy)
  const cola = new Int32Array(gx * gy)
  let mejor = null
  for (let i = 0; i < mascara.length; i++) {
    if (!mascara[i] || visitados[i]) continue
    let ini = 0; let fin = 1; let n = 0
    cola[0] = i; visitados[i] = 1
    let l = gx; let r = 0; let t = gy; let b = 0
    while (ini < fin) {
      const pos = cola[ini++]; n++
      const x = pos % gx; const y = (pos / gx) | 0
      l = Math.min(l, x); r = Math.max(r, x)
      t = Math.min(t, y); b = Math.max(b, y)
      const vecinos = [x > 0 ? pos - 1 : -1, x < gx - 1 ? pos + 1 : -1,
        y > 0 ? pos - gx : -1, y < gy - 1 ? pos + gx : -1]
      for (const v of vecinos) if (v >= 0 && mascara[v] && !visitados[v]) {
        visitados[v] = 1; cola[fin++] = v
      }
    }
    if (!mejor || n > mejor.n) mejor = { n, l, r, t, b }
  }
  if (!mejor || mejor.n < gx * gy * .12) return null
  const bw = (mejor.r - mejor.l + 1) / gx
  const bh = (mejor.b - mejor.t + 1) / gy
  const relacion = (bw * ancho) / (bh * alto)
  if (bw < .30 || bh < .35 || relacion < .35 || relacion > 2.3) return null
  const margenX = .045; const margenY = .038
  return {
    x: Math.max(0, Math.floor((mejor.l / gx - margenX) * ancho)),
    y: Math.max(0, Math.floor((mejor.t / gy - margenY) * alto)),
    right: Math.min(ancho, Math.ceil(((mejor.r + 1) / gx + margenX) * ancho)),
    bottom: Math.min(alto, Math.ceil(((mejor.b + 1) / gy + margenY) * alto)),
  }
}

export function aplicarContrasteLocalRGBA(datos, ancho, alto) {
  // CLAHE aproximado con 8x8 sectores y mezcla bilineal: atenúa sombras locales.
  const escala = 256
  const tilesX = 8; const tilesY = 8
  const gris = new Uint8Array(ancho * alto)
  for (let p = 0, j = 0; j < gris.length; j++, p += 4) {
    gris[j] = Math.min(255, (datos[p] * .299 + datos[p + 1] * .587 + datos[p + 2] * .114) | 0)
  }
  const luts = new Array(tilesX * tilesY)
  for (let ty = 0; ty < tilesY; ty++) {
    const y0 = Math.floor(ty * alto / tilesY)
    const y1 = Math.floor((ty + 1) * alto / tilesY)
    for (let tx = 0; tx < tilesX; tx++) {
      const x0 = Math.floor(tx * ancho / tilesX)
      const x1 = Math.floor((tx + 1) * ancho / tilesX)
      const hist = new Int32Array(escala)
      for (let y = y0; y < y1; y++) {
        let k = y * ancho + x0
        for (let x = x0; x < x1; x++, k++) hist[gris[k]]++
      }
      const n = Math.max(1, (y1 - y0) * (x1 - x0))
      const limite = Math.max(1, Math.floor(2 * n / escala))
      let sobrante = 0
      for (let i = 0; i < escala; i++) {
        if (hist[i] > limite) { sobrante += hist[i] - limite; hist[i] = limite }
      }
      const rep = Math.floor(sobrante / escala)
      const resto = sobrante - rep * escala
      for (let i = 0; i < escala; i++) hist[i] += rep + (i < resto ? 1 : 0)
      const lut = new Uint8Array(escala)
      let acumulado = 0
      for (let i = 0; i < escala; i++) {
        acumulado += hist[i]
        lut[i] = Math.min(255, Math.round(acumulado * 255 / n))
      }
      luts[ty * tilesX + tx] = lut
    }
  }
  const mejorado = new Uint8Array(gris.length)
  for (let y = 0; y < alto; y++) {
    const py = ((y + .5) / alto) * tilesY - .5
    const a = Math.max(0, Math.min(tilesY - 1, Math.floor(py)))
    const b = Math.max(0, Math.min(tilesY - 1, a + 1))
    const wy = Math.max(0, Math.min(1, py - a))
    for (let x = 0; x < ancho; x++) {
      const px = ((x + .5) / ancho) * tilesX - .5
      const l = Math.max(0, Math.min(tilesX - 1, Math.floor(px)))
      const r = Math.max(0, Math.min(tilesX - 1, l + 1))
      const wx = Math.max(0, Math.min(1, px - l))
      const z = gris[y * ancho + x]
      const v1 = luts[a * tilesX + l][z] * (1 - wx) + luts[a * tilesX + r][z] * wx
      const v2 = luts[b * tilesX + l][z] * (1 - wx) + luts[b * tilesX + r][z] * wx
      mejorado[y * ancho + x] = (v1 * (1 - wy) + v2 * wy) | 0
    }
  }
  const salida = new Uint8ClampedArray(datos.length)
  // Ligero enfoque local: resta desenfoque de 3x3 sin aumentar artificialmente dígitos.
  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) {
      const k = y * ancho + x
      const up = Math.max(0, y - 1) * ancho + x
      const dn = Math.min(alto - 1, y + 1) * ancho + x
      const lf = y * ancho + Math.max(0, x - 1)
      const rt = y * ancho + Math.min(ancho - 1, x + 1)
      const blur = (mejorado[k] * 4 + mejorado[up] + mejorado[dn] + mejorado[lf] + mejorado[rt]) / 8
      const v = Math.max(0, Math.min(255, mejorado[k] * 1.48 - blur * .48)) | 0
      const p = k * 4
      salida[p] = v; salida[p + 1] = v; salida[p + 2] = v; salida[p + 3] = 255
    }
  }
  return salida
}

export async function prepararImagenMejorada(fuente) {
  let url = ''
  let imagen
  try {
    const blob = fuente instanceof Blob ? fuente : await fetch(fuente).then(r => r.blob())
    if (typeof createImageBitmap === 'function') {
      try {
        imagen = await createImageBitmap(blob, { imageOrientation: 'from-image' })
      } catch {
        // Algunos Safari antiguos no reconocen esta opción.
        imagen = await createImageBitmap(blob)
      }
    } else {
      url = URL.createObjectURL(blob)
      imagen = await new Promise((resolve, reject) => {
        const img = new Image()
        img.onload = () => resolve(img)
        img.onerror = () => reject(new Error('No se pudo abrir la imagen'))
        img.src = url
      })
    }
    const w = imagen.width; const h = imagen.height
    const previo = document.createElement('canvas')
    // Bajar el costo de la detección de papel; el OCR se hace con la imagen completa.
    const factorPrevio = Math.min(1, 1100 / Math.max(w, h))
    previo.width = Math.max(1, Math.floor(w * factorPrevio))
    previo.height = Math.max(1, Math.floor(h * factorPrevio))
    const ctxPrevio = previo.getContext('2d', { willReadFrequently: true })
    if (!ctxPrevio) throw new Error('No fue posible preparar la imagen')
    ctxPrevio.drawImage(imagen, 0, 0, previo.width, previo.height)
    const datosPrevios = ctxPrevio.getImageData(0, 0, previo.width, previo.height)
    const limites = limitesPapelRGBA(datosPrevios.data, previo.width, previo.height)
    const rx = limites ? limites.x / factorPrevio : 0
    const ry = limites ? limites.y / factorPrevio : 0
    const rw = limites ? (limites.right - limites.x) / factorPrevio : w
    const rh = limites ? (limites.bottom - limites.y) / factorPrevio : h
    // Como máximo ~3 megapíxeles para no bloquear un teléfono modesto.
    const escala = Math.min(2, 2350 / Math.max(rw, rh), Math.sqrt(3000000 / (rw * rh)))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(rw * escala))
    canvas.height = Math.max(1, Math.round(rh * escala))
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) throw new Error('No fue posible procesar la imagen')
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(imagen, rx, ry, rw, rh, 0, 0, canvas.width, canvas.height)
    const datos = ctx.getImageData(0, 0, canvas.width, canvas.height)
    datos.data.set(aplicarContrasteLocalRGBA(datos.data, canvas.width, canvas.height))
    ctx.putImageData(datos, 0, 0)
    return canvas
  } finally {
    if (imagen && typeof imagen.close === 'function') imagen.close()
    if (url) URL.revokeObjectURL(url)
  }
}
