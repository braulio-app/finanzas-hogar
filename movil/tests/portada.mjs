import { test } from 'node:test'
import assert from 'node:assert/strict'
import { demo, limiteDestacado, mismoGasto, planInicial, resumen, periodo } from '../finanzas.ts'

test('El resumen de Inicio toma el límite más utilizado en proporción y respeta el período', () => {
  const lista = resumen(demo, 1).lista
  const plan = planInicial(1)
  assert.equal(limiteDestacado(plan, lista).resta, 42500)
  plan.limites.set('Transporte', 3500)
  const resultado = limiteDestacado(plan, lista)
  assert.equal(resultado.nombre, 'Transporte')
  assert.equal(resultado.resta, 0)
  plan.limites.set('Transporte', 2000)
  assert.equal(limiteDestacado(plan, lista).resta, -1500)
})
test('Sin límites no hay presupuesto destacado y los ingresos no consumen el límite', () => {
  const p = planInicial(1)
  p.limites.clear()
  assert.equal(limiteDestacado(p, demo), undefined)
  p.limites.set('Sueldo', 800)
  assert.equal(limiteDestacado(p, demo).resta, 800)
})
test('Detecta coincidencias de comercio, día y monto aunque cambien mayúsculas, espacios o tildes', () => {
  const registro = { ...demo[0], nombre: 'Café   París' }
  const otro = { ...registro, nombre: ' cafe paris  ' }
  assert.equal(mismoGasto([registro], otro), true)
  for (const cambio of [
    { dia: 12 },
    { mes: 1 },
    { monto: 2 },
    { nombre: 'Otro' },
    { tipo: 'ingreso' },
  ]) {
    assert.equal(mismoGasto([{ ...registro, ...cambio }], otro), false)
  }
})
test('El selector respeta cambios de año y febrero bisiesto', () => {
  assert.equal(periodo(-1).titulo, 'Diciembre 2025')
  assert.equal(periodo(25).dias, 29)
  assert.equal(periodo(12).titulo, 'Enero 2027')
})
