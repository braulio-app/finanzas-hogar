import { useDinero } from './Divisa'
import React, { useState } from 'react'
import { View, Text, Pressable, useWindowDimensions } from 'react-native'
import { Entrada } from './Apertura'
import Svg, { Path, G, Ellipse, Defs, LinearGradient, Stop } from 'react-native-svg'
import { ArrowDownLeft, ArrowUpRight, Eye, EyeOff, ChevronDown, ChevronUp } from 'lucide-react-native'
import { periodo, categoria, informe, type Movimiento } from './finanzas'

import { type Paleta, pasteles as colores } from './tema'
export type { Paleta } from './tema'
const row = { flexDirection: 'row', alignItems: 'center' } as const
const centro = { alignItems: 'center', justifyContent: 'center' } as const
const fuerte = { fontFamily: 'Roboto_700Bold' }
type Props = {
  reducido: boolean | null
  datos: Movimiento[]
  mes: number
  c: Paleta
  oculto: boolean
  privacidad: () => void
  historial: (items: Movimiento[]) => React.ReactNode
}
export function Informes({ reducido, datos, mes, c, oculto, privacidad, historial }: Props) {
  const { importe: importeMoneda } = useDinero()
  const [tipo, elegir] = useState<Movimiento['tipo']>('gasto')
  const [rubro, ver] = useState('')
  const [semana, enfocar] = useState(-1)
  const { width, fontScale } = useWindowDimensions()
  const compacto = width / fontScale < 365
  const [vista, poner] = useState('Categorías')
  const mensual = vista === 'Meses'
  const actual = informe(datos, mes, tipo)
  const grupos = actual.grupos
  const anterior = informe(datos, mes - 1, tipo).total
  const diferencia = actual.total - anterior
  const comparacion =
    !anterior || !actual.total || oculto
      ? ''
      : !diferencia
        ? 'Igual que el mes anterior'
        : importeMoneda(Math.abs(diferencia)) +
          (diferencia > 0 ? ' más' : ' menos') +
          ' que en ' +
          periodo(mes - 1).nombre.toLowerCase()
  const semanas = mensual
    ? Array.from({ length: 5 }, (_, i) => {
        const inicio = mes - 4 + i
        return { inicio, fin: inicio, monto: informe(datos, inicio, tipo).total }
      })
    : actual.semanas
  const total = mensual ? semanas.reduce((s, x) => s + x.monto, 0) : actual.total

  const filas = oculto ? [...grupos].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')) : grupos
  const elegido = grupos.find((g) => g.nombre === rubro)
  const semanaActiva = semanas[semana]
  const max = Math.max(...semanas.map((s) => s.monto), 1)
  const caja = {
    backgroundColor: c.hoja,
    borderRadius: 22,
    borderColor: c.borde,
    borderWidth: 1,
    padding: compacto ? 12 : 16,
    gap: 6,
  }
  const titulo = { ...fuerte, color: c.tinta, fontSize: 18 }
  const dinero = (n: number) => (oculto ? '••••••' : importeMoneda(n))
  const nombre = tipo === 'gasto' ? 'Gastos' : 'Ingresos'
  const detalles = mensual
    ? datos.filter((m) => m.tipo === tipo && m.mes === semanaActiva?.inicio)
    : datos.filter(
        (m) =>
          m.mes === mes &&
          m.tipo === tipo &&
          (elegido
            ? categoria(m) === rubro
            : semanaActiva && m.dia >= semanaActiva.inicio && m.dia <= semanaActiva.fin),
      )
  function detalleCategoria(k: string) {
    ver(k === elegido?.nombre ? '' : k)
    enfocar(-1)
  }
  function flecha(activo: boolean) {
    const Flecha = activo ? ChevronUp : ChevronDown
    return <Flecha color={activo ? c.verde : c.gris} size={16} strokeWidth={1.7} />
  }
  const central = dinero(elegido?.monto ?? total)

  const totalSem = semanaActiva?.monto ?? total
  let acumulado = 0
  const sectores = grupos.map((g, i) => {
    const ini = acumulado / total
    acumulado += g.monto
    const fin = acumulado / total,
      ang = (ini + fin) * Math.PI
    const r = g === elegido ? 12 : 2
    const x = 150 + r * Math.sin(ang),
      y = 84 - r * 0.64 * Math.cos(ang)
    const punto = (v: number) =>
      x + 110 * Math.sin(v * 2 * Math.PI) + ' ' + (y - 68 * Math.cos(v * 2 * Math.PI))
    const d =
      'M' +
      x +
      ' ' +
      y +
      ' L' +
      punto(ini) +
      ' A110 68 0 ' +
      (fin - ini > 0.5 ? 1 : 0) +
      ' 1 ' +
      punto(fin) +
      'Z'
    return { g, x, y, d, color: colores[i % colores.length] }
  })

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
        <View style={{ ...row, gap: 8 }}>
          {['Categorías', 'Semanas', 'Meses'].map((k) => (
            <Pressable
              key={k}
              accessibilityRole="button"
              accessibilityState={{ selected: vista === k }}
              onPress={() => {
                poner(k)
                enfocar(-1)
                ver('')
              }}
              style={{
                minHeight: 44,
                ...centro,
                flex: 1,
                borderBottomWidth: 2,
                borderColor: k === vista ? c.verde : c.borde,
              }}
            >
              <Text
                style={{
                  ...fuerte,
                  color: k === vista ? c.verde : c.gris,
                  fontSize: compacto ? 13 : 15,
                }}
              >
                {k}
              </Text>
            </Pressable>
          ))}
        </View>
        <View style={{ ...row, justifyContent: 'space-between' }}>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={{ color: c.gris, fontSize: 14 }}>
              {elegido?.nombre ??
                (semanaActiva
                  ? mensual
                    ? periodo(semanaActiva.inicio).titulo
                    : 'Días ' + semanaActiva.inicio + ' – ' + semanaActiva.fin
                  : mensual
                    ? nombre + ' · 5 meses'
                    : nombre + ' del mes')}
            </Text>
            <Text style={{ ...titulo, fontSize: 24 }}>
              {vista === 'Categorías' ? central : dinero(totalSem)}
            </Text>
          </View>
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
        {!!comparacion && !mensual && !semanaActiva && !elegido && (
          <Text style={{ color: c.gris, fontSize: 14 }}>{comparacion}</Text>
        )}
        {!total ? (
          <Text style={{ color: c.gris }}>Sin {nombre.toLowerCase()} en este período.</Text>
        ) : (
          <>
            {vista === 'Categorías' && (
              <>
                {!oculto && (
                  <Entrada reducido={reducido}>
                    <Svg width="100%" height={compacto ? 155 : 184} viewBox="0 0 300 182">
                      <Defs>
                        {colores.map((color, i) => (
                          <LinearGradient
                            id={'pastel' + i}
                            key={color}
                            x1="0%"
                            y1="0%"
                            x2="55%"
                            y2="100%"
                          >
                            <Stop offset="0" stopColor={colorClaro(color)} />
                            <Stop offset="1" stopColor={color} />
                          </LinearGradient>
                        ))}
                      </Defs>
                      <Ellipse cx={150} cy={116} rx={110} ry={52} fill={c.tinta} opacity={0.06} />
                      {[13, 10, 7, 4, 1, 0].map((dy) => (
                        <G key={dy} y={dy}>
                          {sectores.map(({ g, x, y, color, d }) => {
                            const fill = dy
                              ? oscurecer(color)
                              : 'url(#pastel' + colores.indexOf(color) + ')'
                            const press = dy ? undefined : () => detalleCategoria(g.nombre)
                            return grupos.length === 1 ? (
                              <Ellipse
                                key={g.nombre}
                                cx={x}
                                cy={y}
                                rx={110}
                                ry={68}
                                fill={fill}
                                onPress={press}
                              />
                            ) : (
                              <Path
                                key={g.nombre}
                                d={d}
                                fill={fill}
                                onPress={press}
                                stroke={dy ? 'none' : c.hoja}
                                strokeWidth={dy ? 0 : 1.5}
                                opacity={elegido && elegido !== g ? 0.55 : 1}
                              />
                            )
                          })}
                        </G>
                      ))}
                    </Svg>
                  </Entrada>
                )}
                {filas.map((g, i) => {
                  const activo = g === elegido
                  const pct = (g.monto * 100) / total
                  const porcentaje =
                    pct < 0.1 ? '<0,1 %' : Number(pct.toFixed(1)).toString().replace('.', ',') + ' %'
                  return (
                    <React.Fragment key={g.nombre}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityState={{ expanded: activo }}
                        onPress={() => detalleCategoria(g.nombre)}
                        style={({ pressed }) => ({
                          ...row,
                          minHeight: 48,
                          paddingVertical: 6,
                          gap: 8,
                          paddingHorizontal: 7,
                          borderRadius: 12,
                          backgroundColor: activo || pressed ? c.menta : c.hoja,
                        })}
                      >
                        {!oculto && (
                          <View
                            style={{
                              width: 11,
                              height: 11,
                              borderRadius: 6,
                              backgroundColor: colores[i % colores.length],
                            }}
                          />
                        )}
                        <View style={{ flex: 1, gap: 2 }}>
                          <Text
                            style={{ color: c.tinta, fontFamily: 'Roboto_500Medium', fontSize: 15 }}
                          >
                            {g.nombre}
                          </Text>
                          {!oculto && compacto && (
                            <Text style={{ color: c.gris, fontSize: 12 }}>{porcentaje}</Text>
                          )}
                        </View>
                        {!oculto && !compacto && (
                          <Text style={{ color: c.gris, fontSize: 13 }}>{porcentaje}</Text>
                        )}
                        <Text style={{ ...fuerte, color: c.tinta }}>{dinero(g.monto)}</Text>
                        {flecha(activo)}
                      </Pressable>
                      {activo && historial(detalles)}
                    </React.Fragment>
                  )
                })}
              </>
            )}
            {vista !== 'Categorías' && !oculto && (
              <>
                <Entrada key={vista + tipo} reducido={reducido}>
                  <View style={{ ...row, alignItems: 'flex-end', marginVertical: 12 }}>
                    {[0, 1, 2].map((n) => (
                      <View
                        pointerEvents="none"
                        key={n}
                        style={{
                          position: 'absolute',
                          left: 0,
                          right: 0,
                          bottom: 22 + n * 56,
                          height: 1,
                          backgroundColor: c.borde,
                        }}
                      />
                    ))}
                    {semanas.map((s, i) => {
                      const h = (s.monto / max) * 112
                      const activo = semana === i
                      const frente = c.azul ? '#2967AA' : '#227445'
                      const lado = c.azul ? '#1A4E86' : '#15552B'
                      return (
                        <Pressable
                          key={s.inicio}
                          disabled={!s.monto}
                          accessibilityRole="button"
                          accessibilityLabel={
                            (mensual ? 'Mes ' + periodo(s.inicio).titulo : 'Semana ' + (i + 1)) +
                            ', ' +
                            importeMoneda(s.monto)
                          }
                          accessibilityState={{ selected: activo }}
                          onPress={() => enfocar(activo ? -1 : i)}
                          style={{
                            flex: 1,
                            alignItems: 'center',
                            gap: 6,
                            opacity: semana === -1 || activo ? 1 : 0.55,
                            minHeight: 0,
                          }}
                        >
                          <Text style={{ ...fuerte, color: c.tinta, fontSize: 12 }}>
                            {Number(((s.monto * 100) / total).toFixed(1))
                              .toString()
                              .replace('.', ',')}{' '}
                            %
                          </Text>
                          {s.monto > 0 && (
                            <Svg
                              width={compacto ? 39 : 48}
                              height={h + 6}
                              viewBox={'0 0 48 ' + (h + 6)}
                              preserveAspectRatio="none"
                            >
                              <Defs>
                                <LinearGradient id={'barra' + i} x1="0%" y1="0%" x2="10%" y2="100%">
                                  <Stop offset="0" stopColor={c.azul ? '#61ACEC' : '#7BD44F'} />
                                  <Stop offset="1" stopColor={frente} />
                                </LinearGradient>
                              </Defs>
                              <Path d={'M0 6h39v' + h + 'H0Z'} fill={'url(#barra' + i + ')'} />
                              <Path d={'M39 6L48 0v' + h + 'l-9 6Z'} fill={lado} />
                              <Path d="M0 6L9 0H48L39 6Z" fill={c.acento} />
                            </Svg>
                          )}
                          <Text style={{ color: c.gris, fontSize: 12 }}>
                            {mensual
                              ? periodo(s.inicio).nombre.slice(0, 3)
                              : s.inicio === s.fin
                                ? s.fin
                                : s.inicio + '–' + s.fin}
                          </Text>
                        </Pressable>
                      )
                    })}
                  </View>
                </Entrada>
                {semanas.map((s, i) => {
                  const activo = i === semana
                  const rango = mensual
                    ? periodo(s.inicio).titulo
                    : s.inicio === s.fin
                      ? 'Día ' + s.inicio
                      : 'Del ' + s.inicio + ' al ' + s.fin
                  return (
                    <React.Fragment key={s.inicio}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={rango + ', ' + importeMoneda(s.monto)}
                        accessibilityState={{ expanded: activo, disabled: !s.monto }}
                        disabled={!s.monto}
                        onPress={() => {
                          enfocar(activo ? -1 : i)
                          ver('')
                        }}
                        style={({ pressed }) => ({
                          gap: 8,
                          padding: 9,
                          borderRadius: 12,
                          backgroundColor: activo || pressed ? c.menta : c.hoja,
                        })}
                      >
                        <View style={{ ...row, gap: 6 }}>
                          <Text style={{ color: c.gris, flex: 1 }}>{rango}</Text>
                          <Text style={{ ...fuerte, color: c.tinta }}>{importeMoneda(s.monto)}</Text>
                          {s.monto > 0 ? flecha(activo) : <View style={{ width: 16 }} />}
                        </View>
                      </Pressable>
                      {activo && s.monto > 0 && historial(detalles)}
                    </React.Fragment>
                  )
                })}
              </>
            )}
            {vista !== 'Categorías' && oculto && <Text style={{ color: c.gris }}>Montos ocultos</Text>}
          </>
        )}
      </View>
    </>
  )
}
function oscurecer(valor: string) {
  return (
    '#' +
    [1, 3, 5]
      .map((i) =>
        Math.floor(parseInt(valor.slice(i, i + 2), 16) * 0.72)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  )
}

function colorClaro(hex: string) {
  return (
    '#' +
    [1, 3, 5]
      .map((i) =>
        Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.73 + 255 * 0.27)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  )
}
