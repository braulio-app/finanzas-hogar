import assert from 'node:assert/strict'
import { detectarFormatoBoleta, verificarArchivoBoleta, LIMITE_FOTO_BOLETA } from '../src/archivoBoleta.js'

const A = (...valores) => Uint8Array.from(valores)
const ASCII = (texto) => [...Buffer.from(texto, 'ascii')]
const archivo = (datos, mime = '') => new File([A(...datos)], 'foto-de-galeria', { type: mime })
const casos = [
  ['jpeg', [255,216,255,0,0]],
  ['png', [137,80,78,71,13,10,26,10]],
  ['webp', [...ASCII('RIFF'),0,0,0,0,...ASCII('WEBP')]],
  ['gif', ASCII('GIF89a')],
  ['bmp', [...ASCII('BM'),0,0]],
  ['tiff', [73,73,42,0]],
  ['tiff', [77,77,0,42]],
  ['heic', [0,0,0,16,...ASCII('ftypheic')]],
  ['heic', [0,0,0,16,...ASCII('ftypheix')]],
  ['heic', [0,0,0,24,...ASCII('ftypmif1'),0,0,0,0,...ASCII('heic')]],
  ['avif', [0,0,0,16,...ASCII('ftypavif')]],
  ['avif', [0,0,0,24,...ASCII('ftypmif1'),0,0,0,0,...ASCII('avif')]],
]
let pruebas = 0
for (const [esperado, bytes] of casos) {
  assert.equal(detectarFormatoBoleta(A(...bytes)), esperado)
  const resultado = await verificarArchivoBoleta(archivo(bytes, 'application/octet-stream'))
  assert.equal(resultado.formato, esperado)
  assert.equal(resultado.ok, true)
  pruebas += 3
}
for (const bytes of [[...ASCII('%PDF-1.7')], [...ASCII('<svg')], [...ASCII('<html')], [80,75,3,4], [0,1,2,3]]) {
  assert.equal((await verificarArchivoBoleta(archivo(bytes))).ok, false)
  pruebas++
}
assert.equal((await verificarArchivoBoleta(archivo([]))).ok, false); pruebas++
assert.equal((await verificarArchivoBoleta(null)).ok, false); pruebas++
const muyGrande = archivo([255,216,255]); Object.defineProperty(muyGrande,'size',{value:LIMITE_FOTO_BOLETA+1})
assert.equal((await verificarArchivoBoleta(muyGrande)).ok, false); pruebas++
const fotoConMimeIncorrecto = archivo([255,216,255,0,0], 'image/heic')
assert.equal((await verificarArchivoBoleta(fotoConMimeIncorrecto)).mime,'image/jpeg'); pruebas++
const fallida = { size: 100, slice: () => { throw Error('denegado') } }
assert.equal((await verificarArchivoBoleta(fallida)).ok,false); pruebas++
console.log(`✅ ${pruebas} verificaciones: formatos, marcas HEIF/AVIF, MIME erróneo, seguridad y archivos dañados.`)
