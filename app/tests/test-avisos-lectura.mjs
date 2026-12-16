import assert from 'node:assert/strict'
import { interpretarBoleta, avisosLectura } from '../src/boletaReconocimiento.js'

const correcta = interpretarBoleta({ texto: `SOC. COMERCIAL AL DETALLE
Fecha: 14/12/2026
TOTAL NETO 2.462
IVA 468
TOTAL VENTA 2.930
TARJETA DEBITO 2.930`, mesSeleccionado: '2026-12' })
assert.deepEqual(avisosLectura(correcta), { comercio: '', fecha: '', total: '' }, 'Lectura correcta: ningún mensaje')

const sinFecha = interpretarBoleta({ texto: `SOC. COMERCIAL AL DETALLE
Fecha: ilegible
TOTAL NETO 2.462
IVA 468
TOTAL VENTA 2.930
TARJETA DEBITO 2.930`, mesSeleccionado: '2026-12' })
const avisoFecha = avisosLectura(sinFecha)
assert.match(avisoFecha.fecha, /fecha/i)
assert.equal(avisoFecha.total, '', 'La fecha ilegible no provoca mensaje en el total correcto')
assert.equal(avisoFecha.comercio, '')

const sinTotal = avisosLectura({ comercio: 'Tienda', fecha: '2026-12-14', total: null })
assert.equal(sinTotal.fecha, '')
assert.match(sinTotal.total, /total/i)

const fueraDeMes = avisosLectura({ comercio: 'Tienda', fecha: '', total: 2930, sugerencias: { fechaFueraDeMes: '2026-11-14' } })
assert.match(fueraDeMes.fecha, /otro mes/i)
assert.doesNotMatch(fueraDeMes.fecha, /no se pudo leer/i)

const fechasDistintas = avisosLectura({ comercio:'Tienda', fecha:'', total:2930, alertas:['Se encontraron fechas distintas.'] })
assert.match(fechasDistintas.fecha, /fechas diferentes/i)

const comercioAusente = avisosLectura({ fecha:'2026-12-14', total:2930, comercio:'' })
assert.match(comercioAusente.comercio, /comercio/i)
assert.equal(comercioAusente.fecha, '')
assert.equal(comercioAusente.total, '')

console.log('✅ 3.3: avisos únicamente para campos no reconocidos, sin mensajes en lecturas completas.')
