import assert from 'node:assert/strict'
import { interpretarBoleta, leerEntidadesDocumentAI, leerMontoCLP } from '../src/boletaReconocimiento.js'
const transcripcion = `BOLETA ELECTRONICA No 40093623
SOC. COMERCIAL DE PROD. AL DETALLE SPA
Fecha: 14/12/2026 Hora: 19:29:10
COD PROD ARTICULO CANTIDAD VALOR
7802000020162 DORITOS TORTILLA 1 1.490
7801610001974 GASEOSA COLA 1 990
7802420004681 CANELA MOLIDA 15 GR 1 450
TOTAL NETO 2.462
IVA 468
TOTAL VENTA 2.930
FORMA DE PAGO
TARJETA DEBITO 2.930`
const analizar = texto => interpretarBoleta({ texto, mesSeleccionado: '2026-12' })
const correcto = analizar(transcripcion)
assert.equal(correcto.total, 2930)
assert.equal(correcto.fecha, '2026-12-14')
assert.equal(correcto.metodoPago, 'Débito')
assert.match(correcto.comercio, /SOC\. COMERCIAL/)
assert.equal(correcto.categoria, 'Alimentación')
assert.match(correcto.verificacion, /IVA/)
assert.match(correcto.verificacion, /pago/)
assert.equal(leerMontoCLP('2.930'), 2930)
assert.equal(leerMontoCLP('2.93'), null)
assert.equal(leerMontoCLP('29,30'), null)
// Un importe mal leído en una de las dos pasadas no bloquea el total corroborado.
assert.equal(analizar(transcripcion + '\nTOTAL VENTA 48').total, 2930)
assert.equal(analizar(transcripcion.replace('TOTAL VENTA 2.930', 'TOTAL VENTA 29.300')).total, 2930)
// El pago final contradictorio sigue siendo un conflicto: no adivinar.
assert.equal(analizar(transcripcion.replace('TARJETA DEBITO 2.930', 'TARJETA DEBITO 2.900')).total, null)
const sinFecha = analizar(transcripcion.replace('Fecha: 14/12/2026 Hora: 19:29:10', 'CAJA 0003'))
assert.equal(sinFecha.fecha, '')
const otroMes = interpretarBoleta({ texto: transcripcion, mesSeleccionado: '2027-01' })
assert.equal(otroMes.fecha, '')
assert.equal(otroMes.sugerencias.fechaFueraDeMes, '2026-12-14')
const vacio = analizar('BOLETA ELECTRONICA 40093623\nCOD AUTORIZACION 656680\n2.930')
assert.equal(vacio.fecha, '')
assert.equal(vacio.total, null)
const doc = leerEntidadesDocumentAI({ text: transcripcion, entities: [
  { type: 'total_amount', normalizedValue: { moneyValue: { currencyCode:'CLP', units:'2930', nanos:0 } } },
  { type: 'receipt_date', normalizedValue: { dateValue: { year: 2026, month: 12, day: 14 } } },
  { type: 'payment_type', mentionText: 'Tarjeta débito' },
] })
assert.equal(doc.fecha, '2026-12-14')
assert.equal(doc.total, 2930)
assert.equal(doc.metodoPago, 'Débito')
// El proveedor remoto no es una evidencia contable y no debe imponer un error.
assert.equal(interpretarBoleta({ texto: transcripcion, proveedor: { total: 29300 }, mesSeleccionado: '2026-12' }).total, 2930)
console.log('✅ Escáner 3.2: monto, fecha, IVA, pago, OCR contradictorio y seguridad: pruebas superadas.')
