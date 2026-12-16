import assert from 'node:assert/strict'
import { verificarArchivoBoleta } from '../src/archivoBoleta.js'
const foto = (datos, type = '') => new File([Uint8Array.from(datos)], 'desde-google-fotos', { type })
const cases = [
  ['jpeg', [255,216,255,0,0]],
  ['png', [137,80,78,71,13,10,26,10]],
  ['webp', [...Buffer.from('RIFF'),0,0,0,0,...Buffer.from('WEBP')]],
  ['heic', [0,0,0,16,...Buffer.from('ftypheic')]],
  ['avif', [0,0,0,16,...Buffer.from('ftypavif')]],
  ['gif', [...Buffer.from('GIF89a')]],
  ['bmp', [...Buffer.from('BM'),0,0]],
]
for (const [formato, cabecera] of cases) {
  assert.equal((await verificarArchivoBoleta(foto(cabecera))).formato, formato, formato)
}
assert.equal((await verificarArchivoBoleta(foto([0,0,0,20,...Buffer.from('ftypmif1'),0,0,0,0,...Buffer.from('avif')]))).formato, 'avif', 'AVIF con marca secundaria')
assert.equal((await verificarArchivoBoleta(foto([255,216,255,1], 'application/octet-stream'))).mime,
  'image/jpeg', 'Corregir MIME erróneo de Google Fotos')
assert.equal((await verificarArchivoBoleta(foto([...Buffer.from('%PDF-1.4')]))).ok, false)
assert.equal((await verificarArchivoBoleta(foto([80,75,3,4]))).ok, false)
assert.equal((await verificarArchivoBoleta(foto([]))).ok, false)
const grande = foto([255,216,255]); Object.defineProperty(grande, 'size', { value: 26 * 1024 * 1024 })
assert.equal((await verificarArchivoBoleta(grande)).ok, false)
assert.equal((await verificarArchivoBoleta(null)).ok, false)
console.log('✅ 14 verificaciones: JPG, PNG, WebP, HEIC, AVIF, GIF, BMP, MIME erróneo, seguridad y tamaño.')
