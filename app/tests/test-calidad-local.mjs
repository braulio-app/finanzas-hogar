import assert from 'node:assert/strict'
import { interpretarBoleta } from '../src/boletaReconocimiento.js'
import { limitesPapelRGBA, aplicarContrasteLocalRGBA } from '../src/imagenBoletaLocal.js'

// Extracción anonimizada de una lectura OCR de escritorio hecha sobre la FOTO ORIGINAL
// con recorte del papel, contraste CLAHE y segmentación de líneas (PSM 6).
const OCR_FOTO = `BOLETA ELECTRONICA Mo 4009303
soc. COMERCIAL vt PROD. AL DETAL SpÑ
Fecha: 14/12/2026 Hora. 19:29:10
COD_PROD ARTICULO CANTIDAD VALOR
1802000020162 DORITOS TORTILLA QU | 1,490
201610001974 GASEOSA-COLA ORIGIN 1 990
1807420004681 CANELA MOLIDA 15 GR 450
TOTAL METO 2.462
IVA 468
TOTAL VENTA 2.930
FORMA DE PAGO
TARJETA DEBITO 2.93
COD AUTORIZACIÓN 65668`
const r = interpretarBoleta({ texto: OCR_FOTO, mesSeleccionado: '2026-12' })
assert.equal(r.fecha, '2026-12-14', 'leer fecha real')
assert.equal(r.total, 2930, 'neto + IVA y total pese a que el pago OCR queda truncado')
assert.equal(r.metodoPago, 'Débito')
assert.match(r.verificacion, /IVA/)
assert.match(r.verificacion, /total impreso/)

const SEGUNDA_PASADA = `Soc. COMERCIAL vi PROD. AL DETALLE SPN
Fecha: 14/12/2026 Hora: 19:29:10
S TOTAL NETO 2.462
de IVA 468 =
TOTAL VENTA 2.90 WN
TARJETA DEBITO 2.930`
assert.equal(interpretarBoleta({ texto: SEGUNDA_PASADA, mesSeleccionado: '2026-12' }).total, 2930)
assert.equal(interpretarBoleta({ texto: SEGUNDA_PASADA + '\nTOTAL 48', mesSeleccionado: '2026-12' }).total, 2930)
assert.equal(interpretarBoleta({ texto: SEGUNDA_PASADA.replace('TARJETA DEBITO 2.930','TARJETA DEBITO 2.900'), mesSeleccionado: '2026-12' }).total, null)
assert.equal(interpretarBoleta({ texto: SEGUNDA_PASADA.replace('TARJETA DEBITO 2.930','COD AUTORIZACION 656680').replace('de IVA 468 =', 'IVA MAL LEIDO'), mesSeleccionado: '2026-12' }).total, null)
const w = 120, h = 160
const pixels = new Uint8ClampedArray(w*h*4)
for(let y=0;y<h;y++) for(let x=0;x<w;x++){
  const p=(y*w+x)*4; const paper=x>=25&&x<95&&y>=12&&y<147
  pixels[p]=pixels[p+1]=pixels[p+2]=paper?220:22;pixels[p+3]=255
}
const bounds=limitesPapelRGBA(pixels,w,h)
assert.ok(bounds && bounds.x<30 && bounds.right>90 && bounds.y<20 && bounds.bottom>=140)
const enhanced=aplicarContrasteLocalRGBA(pixels,w,h)
assert.equal(enhanced.length,pixels.length)
assert.equal(enhanced[3],255)
assert.ok(enhanced[0]<enhanced[(60*w+60)*4])
console.log('✅ Escáner 3.2: lectura OCR de la foto, contraste y casos incompletos: pruebas superadas.')
