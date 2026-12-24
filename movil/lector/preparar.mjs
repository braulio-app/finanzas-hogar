// Motor y modelo servidos desde el propio origen. Ninguna foto se sube.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
const rel = (r) => new URL(r, import.meta.url)
const out = rel('../public/lector/')
mkdirSync(out, { recursive: true })
const fuente = (p) => rel('node_modules/' + p)
for (const file of [
  'tesseract.js/dist/tesseract.min.js',
  'tesseract.js/dist/worker.min.js',
  'tesseract.js-core/tesseract-core-lstm.wasm.js',
]) {
  copyFileSync(fuente(file), new URL(file.split('/').pop(), out))
}
writeFileSync(
  new URL('spa.traineddata', out),
  gunzipSync(readFileSync(fuente('@tesseract.js-data/spa/4.0.0_best_int/spa.traineddata.gz'))),
)
const licencias = [
  'tesseract.js/LICENSE.md',
  'tesseract.js-core/LICENSE',
  'tesseract.js/dist/worker.min.js.LICENSE.txt',
  'tesseract.js/dist/tesseract.min.js.LICENSE.txt',
]
writeFileSync(
  new URL('licencias.txt', out),
  'Modelo de español de Tesseract OCR · https://github.com/tesseract-ocr/tessdata_best (Apache-2.0)\n' +
    licencias.map((f) => readFileSync(fuente(f), 'utf8')).join('\n'),
)
