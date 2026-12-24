import { useState } from 'react'
import { View, Text, Pressable } from 'react-native'
import { PiggyBank, Target, ChevronDown, ShieldCheck, type LucideIcon } from 'lucide-react-native'
import { type Movimiento, type Presupuesto, pesos, categoria } from './finanzas'
import type { Paleta } from './tema'
import { Ojo, Limites } from './Gestion'
const fila = { flexDirection: 'row', alignItems: 'center', gap: 10 } as const
const bold = { fontFamily: 'Roboto_700Bold' }
export const secciones = ['Ayuda y aprendizaje', 'Seguridad y privacidad']
const ayuda = [
  [
    'Registrar un movimiento',
    'Toca +, elige gasto o ingreso y completa el monto, el concepto y la fecha. Puedes cambiar la categoría sugerida.',
  ],
  [
    'Entender el saldo',
    'El disponible es el saldo total menos los pagos pendientes del mes y el ahorro reservado. Ver desglose muestra cada importe.',
  ],
  [
    'Leer el calendario',
    'Verde indica ingresos, rojo indica gastos y naranja indica pagos pendientes. Toca un día para ver las cifras exactas o el mes para cambiar de período.',
  ],
  [
    'Programar un pago',
    'Abre la campana o el calendario. Al marcar un pago como realizado se registra un solo gasto, con la fecha indicada.',
  ],
  ['Mover dinero', 'En Mis cuentas crea otra cuenta para transferir. El saldo total se mantiene.'],
  [
    'Gestionar deudas y préstamos',
    'Registra el importe pendiente. Cada abono genera un movimiento en Principal. Para corregirlo, elimina ese movimiento y vuelve a registrarlo.',
  ],
  ['Comparar gastos', 'En Análisis elige una categoría o una semana para ver sus movimientos.'],
  [
    'Planificar el mes',
    'En Presupuestos fija tu reserva y los límites por categoría. Inicio destaca la categoría con mayor porcentaje usado.',
  ],
  [
    'Escáner inteligente',
    'Toca +, Gasto y Escáner inteligente. En la web puedes leer una foto de prueba. Si coinciden el comercio, la fecha y el monto de otro gasto, revisa la boleta antes de guardar.',
  ],
]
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
            const color = exceso ? '#CB4B56' : ahorro ? '#E7B336' : c.verde
            const porcentaje = (n / max) * 100
            const estado = ahorro
              ? n >= max
                ? 'Meta lograda'
                : 'Faltan ' + pesos(max - n)
              : exceso
                ? 'Exceso ' + pesos(n - max)
                : n === max
                  ? 'Límite alcanzado'
                  : 'Quedan ' + pesos(max - n)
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
                    {pesos(n)} de {pesos(max)}
                  </Text>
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
