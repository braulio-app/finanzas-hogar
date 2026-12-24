import { buscarAyuda } from './guia'
import { useDinero } from './Divisa'
import { useState } from 'react'
import { View, Text, Pressable, TextInput } from 'react-native'
import { PiggyBank, Target, ChevronDown, ShieldCheck, type LucideIcon } from 'lucide-react-native'
import { type Movimiento, type Presupuesto, categoria } from './finanzas'
import type { Paleta } from './tema'
import { Ojo, Limites } from './Gestion'
const fila = { flexDirection: 'row', alignItems: 'center', gap: 10 } as const
const bold = { fontFamily: 'Roboto_700Bold' }
export const secciones = ['Ayuda y aprendizaje', 'Seguridad y privacidad']
export function Seccion({
  pagina,
  c,
  oculto,
  privacidad,
}: {
  pagina: string
  c: Paleta
  oculto: boolean
  privacidad: () => void
}) {
  const [consulta, buscar] = useState('')
  const ayuda = buscarAyuda(consulta)
  const [abierto, elegir] = useState(-1)
  const titulo = { ...bold, color: c.tinta, fontSize: 18 }
  const caja = { backgroundColor: c.hoja, borderRadius: 18, padding: 16, gap: 10 }
  if (pagina === 'Seguridad y privacidad')
    return (
      <>
        <View style={caja}>
          <ShieldCheck size={30} color={c.verde} />
          <Text style={titulo}>Datos de prueba</Text>
          <Text style={{ color: c.gris, lineHeight: 22 }}>
            Los cambios se pierden al recargar o cerrar la demo. Usa solo datos ficticios.
          </Text>
        </View>
        <View style={{ ...caja, ...fila }}>
          <Text style={{ ...titulo, flex: 1 }}>Ocultar montos</Text>
          <Ojo c={c} oculto={oculto} privacidad={privacidad} />
        </View>
      </>
    )
  return (
    <>
      <Text style={titulo}>Guía rápida</Text>
      <Text style={{ color: c.gris }}>Guía local · Sin acceso a tus datos</Text>
      <TextInput
        accessibilityLabel="Buscar ayuda"
        value={consulta}
        maxLength={120}
        placeholder="¿Cómo cambio de moneda?"
        placeholderTextColor={c.gris}
        onChangeText={(v) => {
          buscar(v)
          elegir(v.trim() ? 0 : -1)
        }}
        style={{ ...caja, color: c.tinta, fontSize: 16, borderWidth: 1, borderColor: c.borde }}
      />
      {!ayuda.length && (
        <Text style={{ color: c.gris }}>No encontré ese tema. Prueba con «saldo» o «moneda».</Text>
      )}
      {ayuda.map(([k, v], i) => (
        <Pressable
          key={k}
          accessibilityRole="button"
          accessibilityState={{ expanded: abierto === i }}
          onPress={() => elegir(abierto === i ? -1 : i)}
          style={caja}
        >
          <View style={fila}>
            <Text style={{ ...titulo, flex: 1, fontSize: 16 }}>{k}</Text>
            <ChevronDown
              color={c.verde}
              size={18}
              style={{ transform: [{ rotate: abierto === i ? '180deg' : '0deg' }] }}
            />
          </View>
          {abierto === i && <Text style={{ color: c.gris, lineHeight: 22 }}>{v}</Text>}
        </Pressable>
      ))}
    </>
  )
}
export function Plan({
  c,
  lista,
  plan,
  guardar,
  oculto,
  privacidad,
}: {
  c: Paleta
  lista: Movimiento[]
  plan: Presupuesto
  guardar: (v: Presupuesto) => void
  oculto: boolean
  privacidad: () => void
}) {
  const { importe: importeMoneda } = useDinero()
  const gastos = new Map<string, number>()
  for (const item of lista) {
    if (item.tipo !== 'gasto') continue
    const rubro = categoria(item)
    gastos.set(rubro, (gastos.get(rubro) ?? 0) + item.monto)
  }
  const categorias = [...new Set([...plan.limites.keys(), ...gastos.keys()])]
  const metas: [LucideIcon, string, number, number][] = [
    [PiggyBank, 'Ahorro reservado', plan.reserva, plan.meta],
  ]
  for (const [rubro, limite] of plan.limites) {
    metas.push([Target, rubro, gastos.get(rubro) ?? 0, limite])
  }
  return (
    <View style={{ padding: 17, gap: 16, backgroundColor: c.hoja, borderRadius: 21 }}>
      <View style={fila}>
        <Text accessibilityRole="header" style={{ ...bold, flex: 1, color: c.tinta, fontSize: 18 }}>
          Metas y presupuestos
        </Text>
        <Ojo c={c} privacidad={privacidad} oculto={oculto} />
      </View>
      {oculto ? (
        <Text style={{ color: c.gris }}>Montos ocultos</Text>
      ) : (
        <Limites c={c} plan={plan} guardar={guardar} categorias={categorias}>
          {metas.map(([Icon, k, n, max], i) => {
            const ahorro = i === 0
            const exceso = !ahorro && n > max
            const color =
              !ahorro && n >= max ? '#CB4B56' : ahorro || n >= max * 0.8 ? '#E7B336' : c.verde
            const porcentaje = max ? (n / max) * 100 : 0
            const estado = ahorro
              ? !max
                ? 'Sin meta'
                : n >= max
                  ? 'Meta lograda'
                  : 'Faltan ' + importeMoneda(max - n)
              : exceso
                ? 'Exceso ' + importeMoneda(n - max)
                : n === max
                  ? 'Límite alcanzado'
                  : 'Quedan ' + importeMoneda(max - n)
            return (
              <View key={i + ':' + k} style={{ gap: 8 }}>
                <View style={fila}>
                  <Icon color={c.verde} strokeWidth={1.5} size={20} />
                  <Text style={{ ...bold, flex: 1, color: c.tinta, fontSize: 15 }}>{k}</Text>
                  <Text style={{ ...bold, color: c.tinta }}>
                    {porcentaje > 999 ? '>999' : Math.floor(porcentaje)} %
                  </Text>
                </View>
                <View style={{ backgroundColor: c.menta, height: 7, borderRadius: 7 }}>
                  <View
                    style={{
                      width: `${Math.min(100, porcentaje)}%`,
                      height: 7,
                      backgroundColor: color,
                      borderRadius: 7,
                    }}
                  />
                </View>
                <View style={{ ...fila, flexWrap: 'wrap', justifyContent: 'space-between', gap: 5 }}>
                  <Text style={{ color: c.gris, fontSize: 13 }}>
                    {importeMoneda(n)} de {importeMoneda(max)}
                  </Text>
                  {!ahorro && n >= max * 0.8 && n < max && (
                    <Text style={{ color: c.gris }}>Cerca del límite</Text>
                  )}
                  <Text style={{ ...bold, color: exceso ? c.tinta : c.verde, fontSize: 13 }}>
                    {estado}
                  </Text>
                </View>
              </View>
            )
          })}
        </Limites>
      )}
    </View>
  )
}
