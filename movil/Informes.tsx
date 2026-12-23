import React, { useState } from 'react'
import { View, Text, Pressable, useWindowDimensions } from 'react-native'
import Svg, { Circle } from 'react-native-svg'
import { ArrowDownLeft, ArrowUpRight, Eye, EyeOff, ChartNoAxesColumn } from 'lucide-react-native'
import { categoria, informe, pesos, type Movimiento } from './finanzas'

export type Paleta = {
  hoja: string
  verde: string
  menta: string
  tinta: string
  gris: string
  borde: string
  fondo: string
}
const row = { flexDirection: 'row', alignItems: 'center' } as const
const centro = { alignItems: 'center', justifyContent: 'center' } as const
const fuerte = { fontFamily: 'Roboto_700Bold' }
const colores = ['#037558', '#4EC89B', '#EAB139', '#7089C2', '#CA7B66', '#9F81C5', '#79B6C0']

type Props = {
  datos: Movimiento[]
  mes: number
  c: Paleta
  oculto: boolean
  privacidad: () => void
  historial: (items: Movimiento[]) => React.ReactNode
  categorias?: boolean
}
export function Informes({ datos, mes, c, oculto, privacidad, historial, categorias }: Props) {
  const [tipo, elegir] = useState<Movimiento['tipo']>('gasto')
  const [rubro, ver] = useState('')
  const [semana, enfocar] = useState(-1)
  const { width } = useWindowDimensions()
  const { total, grupos, semanas } = informe(datos, mes, tipo)
  const elegido = grupos.find((g) => g.nombre === rubro)
  const semanaActiva = semanas[semana]
  const max = Math.max(...semanas.map((s) => s.monto), 1)
  const caja = {
    backgroundColor: c.hoja,
    borderRadius: 22,
    borderColor: c.borde,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  }
  const titulo = { ...fuerte, color: c.tinta, fontSize: 18 }
  const dinero = (n: number) => (oculto ? '••••••' : pesos(n))
  const nombre = tipo === 'gasto' ? 'Gastos' : 'Ingresos'
  const detalles = datos.filter(
    (m) =>
      m.mes === mes &&
      m.tipo === tipo &&
      (elegido
        ? categoria(m) === rubro
        : semanaActiva && m.dia >= semanaActiva.inicio && m.dia <= semanaActiva.fin),
  )
  const radio = 76,
    largo = 2 * Math.PI * radio
  let offset = 0
  return (
    <>
      <View style={{ ...row, backgroundColor: c.hoja, borderRadius: 17, padding: 4 }}>
        {(['gasto', 'ingreso'] as const).map((v) => {
          const activo = tipo === v,
            Icon = v === 'gasto' ? ArrowUpRight : ArrowDownLeft,
            color = activo ? c.hoja : c.verde
          return (
            <Pressable
              key={v}
              accessibilityRole="button"
              accessibilityState={{ selected: activo }}
              onPress={() => {
                elegir(v)
                ver('')
                enfocar(-1)
              }}
              style={{
                ...row,
                ...centro,
                flex: 1,
                gap: 6,
                minHeight: 44,
                backgroundColor: activo ? c.verde : c.hoja,
                borderRadius: 14,
              }}
            >
              <Icon color={color} size={18} strokeWidth={1.6} />
              <Text style={{ ...fuerte, color, fontSize: 15 }}>
                {v === 'gasto' ? 'Gastos' : 'Ingresos'}
              </Text>
            </Pressable>
          )
        })}
      </View>
      <View style={caja}>
        <View style={{ ...row, justifyContent: 'space-between' }}>
          <Text style={titulo}>{nombre} por categoría</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={oculto ? 'Mostrar montos' : 'Ocultar montos'}
            onPress={privacidad}
            style={{ ...centro, width: 44, height: 44 }}
          >
            {oculto ? (
              <EyeOff color={c.verde} strokeWidth={1.6} />
            ) : (
              <Eye color={c.verde} strokeWidth={1.6} />
            )}
          </Pressable>
        </View>
        {!total ? (
          <Text style={{ color: c.gris }}>Sin {nombre.toLowerCase()} para este mes.</Text>
        ) : (
          <>
            {!categorias && (
              <View style={{ ...centro, alignSelf: 'center', width: 190, height: 190 }}>
                <Svg width={190} height={190} viewBox="0 0 190 190">
                  <Circle cx={95} cy={95} r={radio} stroke={c.menta} strokeWidth={21} fill="none" />
                  {!oculto &&
                    grupos.map((g, i) => {
                      const tramo = (g.monto / total) * largo
                      const comienzo = offset
                      offset += tramo
                      const arco = tramo - (grupos.length === 1 ? 0 : Math.min(3, tramo * 0.1))
                      return (
                        <Circle
                          key={g.nombre}
                          cx={95}
                          cy={95}
                          r={radio}
                          fill="none"
                          stroke={colores[i % colores.length]}
                          strokeWidth={g === elegido ? 26 : 21}
                          opacity={!elegido || elegido === g ? 1 : 0.25}
                          strokeDasharray={[arco, largo - arco]}
                          strokeDashoffset={-comienzo}
                          transform="rotate(-90 95 95)"
                          onPress={() => {
                            ver(g === elegido ? '' : g.nombre)
                            enfocar(-1)
                          }}
                        />
                      )
                    })}
                </Svg>
                <View
                  pointerEvents="none"
                  style={{ ...centro, position: 'absolute', width: 126, gap: 4 }}
                >
                  <Text numberOfLines={1} style={{ color: c.gris, fontSize: 13 }}>
                    {elegido?.nombre ?? 'Total del mes'}
                  </Text>
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    style={{ ...titulo, fontSize: width < 350 ? 18 : 21 }}
                  >
                    {dinero(elegido?.monto ?? total)}
                  </Text>
                </View>
              </View>
            )}
            {grupos.map((g, i) => (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: g === elegido }}
                key={g.nombre}
                onPress={() => {
                  ver(g === elegido ? '' : g.nombre)
                  enfocar(-1)
                }}
                style={{
                  ...row,
                  minHeight: 44,
                  gap: 8,
                  paddingHorizontal: 7,
                  borderRadius: 12,
                  backgroundColor: g === elegido ? c.menta : c.hoja,
                }}
              >
                <View
                  style={{
                    width: 11,
                    height: 11,
                    borderRadius: 6,
                    backgroundColor: colores[i % colores.length],
                  }}
                />
                <Text style={{ color: c.tinta, flex: 1, fontFamily: 'Roboto_500Medium' }}>
                  {g.nombre}
                </Text>
                {!oculto && (
                  <Text style={{ color: c.gris, fontSize: 13 }}>
                    {((g.monto * 100) / total).toFixed(1).replace('.', ',')} %
                  </Text>
                )}
                <Text style={{ ...fuerte, color: c.tinta }}>{dinero(g.monto)}</Text>
              </Pressable>
            ))}
          </>
        )}
      </View>
      {!!elegido && historial(detalles)}
      {!categorias && !!total && !oculto && (
        <>
          <View style={caja}>
            <View style={{ ...row, gap: 8 }}>
              <ChartNoAxesColumn color={c.verde} strokeWidth={1.6} />
              <Text style={titulo}>Por semana</Text>
            </View>
            <View style={{ ...row, gap: 6, alignItems: 'flex-end' }}>
              {semanas.map((s, i) => (
                <Pressable
                  key={s.inicio}
                  accessibilityRole="button"
                  accessibilityLabel={'Del ' + s.inicio + ' al ' + s.fin + ', ' + pesos(s.monto)}
                  accessibilityState={{ selected: i === semana }}
                  onPress={() => {
                    enfocar(i === semana ? -1 : i)
                    ver('')
                  }}
                  style={{ alignItems: 'center', flex: 1, gap: 7 }}
                >
                  <View
                    style={{
                      height: 100,
                      backgroundColor: c.fondo,
                      borderRadius: 9,
                      width: '72%',
                      justifyContent: 'flex-end',
                    }}
                  >
                    <View
                      style={{
                        backgroundColor: i === semana ? '#ECB63D' : c.verde,
                        height: (100 * s.monto) / max,
                        borderRadius: 9,
                      }}
                    />
                  </View>
                  <Text style={{ color: c.gris, fontSize: 12 }}>
                    {s.inicio}–{s.fin}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Text style={{ color: c.gris, fontSize: 14 }}>
              {semanaActiva
                ? 'Del ' +
                  semanaActiva.inicio +
                  ' al ' +
                  semanaActiva.fin +
                  ' · ' +
                  pesos(semanaActiva.monto)
                : 'Toca una barra para consultar los movimientos.'}
            </Text>
          </View>
          {!!semanaActiva && historial(detalles)}
        </>
      )}
    </>
  )
}
