import { useDinero } from './Divisa'
import React from 'react'
import { View, Text, Pressable, useWindowDimensions } from 'react-native'
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Eye,
  EyeOff,
  ArrowDownLeft,
  ArrowUpRight,
} from 'lucide-react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { hoyDemo, periodo, diasDelMes, cifra, type Movimiento } from './finanzas'
import type { Paleta } from './tema'
type Props = {
  c: Paleta
  pagos: Movimiento[]
  recordar: () => void
  verPago: (pago: Movimiento) => void
  mes: number
  dia: number
  lista: Movimiento[]
  dark: boolean
  oculto: boolean
  abrirMes: () => void
  cambiarMes: (n: number) => void
  seleccionar: (n: number) => void
  privacidad: () => void
  registrar: () => void
  filtro: string
  filtrar: (tipo: string) => void
  historial: (items: Movimiento[]) => React.ReactNode
}
const row = { flexDirection: 'row', alignItems: 'center' } as const
const center = { alignItems: 'center', justifyContent: 'center' } as const
const bold = { fontFamily: 'Roboto_700Bold' }
export function Calendario({
  c,
  pagos,
  recordar,
  verPago,
  mes,
  dia,
  lista,
  dark,
  oculto,
  cambiarMes,
  abrirMes,
  seleccionar,
  privacidad,
  registrar,
  filtro,
  filtrar,
  historial,
}: Props) {
  const { width, fontScale, height } = useWindowDimensions()
  const { titulo, nombre, desfase } = periodo(mes)
  const dias = diasDelMes(lista, mes)
  const semanasDobles = new Set(
    dias.filter((d) => d.ingresos && d.gastos).map((d) => Math.floor((desfase + d.dia - 1) / 7)),
  )
  const elegido = dias[dia - 1]
  const actual = mes === hoyDemo.mes ? hoyDemo.dia : 0
  const { importe: importeMoneda, decimal } = useDinero()
  const compacto = width / fontScale < 357
  const celdasCortas = width / fontScale < 400
  const mostrar = (n: number) => (oculto ? '••••' : importeMoneda(n))
  const { tinta, gris, hoja, menta: fondo } = c,
    verde = dark ? '#92E8B0' : '#12723A',
    rojo = dark ? '#FFACA9' : '#B32D42'
  const [vista, poner] = React.useState('Mes')
  const semana = Math.floor((desfase + dia - 1) / 7)
  const vencen = pagos.filter((x) => x.dia === dia)
  const cambio = (dir: number) => {
    const Icon = dir < 0 ? ChevronLeft : ChevronRight
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={dir < 0 ? 'Mes anterior' : 'Mes siguiente'}
        onPress={() => cambiarMes(mes + dir)}
        style={{ ...center, width: 44, height: 44 }}
      >
        <Icon color="white" size={22} />
      </Pressable>
    )
  }
  function corto(n: number) {
    if (decimal) {
      if (n < 100000) return (n / 100).toString().replace('.', ',')
      n = Math.floor(n / 100)
    }
    if (celdasCortas && n >= 1000 && n < 100000)
      return String(Math.floor(n / 100) / 10).replace('.', ',') + 'k'
    return cifra(n)
  }
  const linea = (positivo: boolean, n: number, activo: boolean) => {
    const color = activo ? (positivo ? '#96F9C9' : '#FFB7B6') : positivo ? verde : rojo
    return (
      <View style={{ ...row, justifyContent: 'center', height: 16, gap: 2 }}>
        <View
          style={{
            ...center,
            borderRadius: 9,
            width: celdasCortas ? 7 : 9,
            height: celdasCortas ? 7 : 9,
            backgroundColor: color,
          }}
        >
          <View
            style={{ width: 5, height: 1.2, backgroundColor: activo || dark ? '#103B31' : 'white' }}
          />
          {positivo && (
            <View
              style={{
                position: 'absolute',
                width: 1.2,
                height: 5,
                backgroundColor: activo || dark ? '#103B31' : 'white',
              }}
            />
          )}
        </View>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          maxFontSizeMultiplier={1.05}
          style={{
            ...bold,
            color,
            fontSize: oculto
              ? 10
              : Math.max(
                  8,
                  (celdasCortas ? 10 : 11) - Math.max(0, corto(n).length - (celdasCortas ? 5 : 6)),
                ),
            letterSpacing: -0.25,
            fontVariant: ['tabular-nums'],
          }}
        >
          {oculto ? '•••' : corto(n)}
        </Text>
      </View>
    )
  }
  const resumenDia = (ingreso: boolean) => {
    const tipo = ingreso ? 'ingreso' : 'gasto',
      color = ingreso ? verde : rojo,
      Icon = ingreso ? ArrowDownLeft : ArrowUpRight
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected: filtro === tipo }}
        onPress={() => filtrar(filtro === tipo ? '' : tipo)}
        style={{
          flex: fontScale > 1.35 ? undefined : 1,
          backgroundColor: ingreso ? fondo : dark ? '#40282D' : '#FFF0F0',
          padding: 12,
          borderRadius: 16,
          borderWidth: 1.5,
          borderColor: filtro === tipo ? color : 'transparent',
          gap: 4,
        }}
      >
        <View style={{ ...row, gap: 4 }}>
          <Icon size={17} color={color} />
          <Text style={{ ...bold, color, fontSize: 14 }}>{ingreso ? 'Ingresos' : 'Gastos'}</Text>
        </View>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={{ ...bold, color, fontSize: compacto ? 17 : 20 }}
        >
          {mostrar(ingreso ? elegido.ingresos : elegido.gastos)}
        </Text>
      </Pressable>
    )
  }
  const items = elegido.lista.filter((m) => !filtro || m.tipo === filtro)
  const diaTexto =
    ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'][
      (desfase + dia - 1) % 7
    ] +
    ' ' +
    dia
  return (
    <>
      <View
        style={{
          borderRadius: 24,
          backgroundColor: hoja,
          overflow: 'hidden',
          boxShadow: '0px 4px 16px rgba(12,67,41,.09)',
        }}
      >
        <LinearGradient
          colors={c.degradado}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ padding: 8 }}
        >
          <View style={{ ...row, justifyContent: 'space-between' }}>
            {cambio(-1)}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Elegir mes"
              onPress={abrirMes}
              style={{ ...center, minHeight: 44, flex: 1 }}
            >
              <Text
                style={{
                  ...bold,
                  color: 'white',
                  fontSize: compacto ? 18 : 21,
                  flexShrink: 1,
                  textAlign: 'center',
                }}
              >
                {titulo}
              </Text>
            </Pressable>
            {cambio(1)}
          </View>
          <View
            style={{
              ...row,
              borderTopWidth: 1,
              borderColor: '#FFFFFF35',
              paddingTop: 9,
              paddingBottom: 5,
              marginHorizontal: 6,
            }}
          >
            {(['ingreso', 'gasto'] as const).map((tipo, i) => {
              const n = dias.reduce((s, d) => s + (i ? d.gastos : d.ingresos), 0)
              return (
                <View
                  key={tipo}
                  style={{ ...center, flex: 1, gap: 3, borderLeftWidth: i, borderColor: '#FFFFFF50' }}
                >
                  <View style={{ ...row, gap: 5 }}>
                    <View
                      style={{
                        height: 9,
                        width: 9,
                        borderRadius: 9,
                        backgroundColor: i ? '#FF949B' : '#73F0BC',
                      }}
                    />
                    <Text style={{ color: 'white', fontSize: 13 }}>{i ? 'Gastos' : 'Ingresos'}</Text>
                  </View>
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    style={{ ...bold, color: 'white', fontSize: 19 }}
                  >
                    {mostrar(n)}
                  </Text>
                </View>
              )
            })}
          </View>
        </LinearGradient>
        <View style={{ ...row, padding: 6, gap: 6 }}>
          {['Mes', 'Semana', 'Día'].map((k) => (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: vista === k }}
              key={k}
              onPress={() => poner(k)}
              style={{
                flex: 1,
                ...center,
                borderRadius: 14,
                backgroundColor: vista === k ? fondo : hoja,
                minHeight: 44,
              }}
            >
              <Text style={{ ...bold, color: vista === k ? c.verde : gris }}>{k}</Text>
            </Pressable>
          ))}
        </View>
        {vista !== 'Mes' && (
          <View style={{ ...row, justifyContent: 'space-around' }}>
            {[-1, 1].map((n) => (
              <Pressable
                key={n}
                accessibilityRole="button"
                onPress={() => {
                  const d = new Date(2026, mes, dia + n * (vista === 'Semana' ? 7 : 1), 12)
                  cambiarMes((d.getFullYear() - 2026) * 12 + d.getMonth())
                  seleccionar(d.getDate())
                }}
                style={{ minHeight: 44, ...center }}
              >
                <Text style={{ color: c.verde, ...bold }}>
                  {vista}
                  {n < 0 ? ' anterior' : ' siguiente'}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
        {vista !== 'Día' && (
          <View style={{ paddingHorizontal: 4, paddingVertical: 7 }}>
            <View style={row}>
              {['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'].map((t) => (
                <Text
                  key={t}
                  style={{
                    ...bold,
                    flex: 1,
                    textAlign: 'center',
                    fontSize: 13,
                    color: gris,
                    paddingBottom: 5,
                  }}
                >
                  {t}
                </Text>
              ))}
            </View>
            {Array.from({ length: Math.ceil((dias.length + desfase) / 7) }, (_, i) =>
              vista === 'Semana' && i !== semana ? null : (
                <View key={i} style={{ ...row, borderTopWidth: 1, borderColor: c.borde }}>
                  {Array.from({ length: 7 }, (_, j) => {
                    const f = dias[i * 7 + j - desfase]
                    if (!f) return <View key={j} style={{ flex: 1 }} />
                    const activo = f.dia === dia
                    const esHoy = f.dia === actual
                    return (
                      <Pressable
                        key={j}
                        accessibilityRole="button"
                        accessibilityLabel={
                          (esHoy ? 'Hoy, ' : '') +
                          f.dia +
                          ' de ' +
                          titulo.toLowerCase() +
                          ', ingresos ' +
                          mostrar(f.ingresos) +
                          ', gastos ' +
                          mostrar(f.gastos) +
                          (pagos.some((m) => m.dia === f.dia) ? ', pago pendiente' : '')
                        }
                        accessibilityState={{ selected: activo }}
                        onPress={() => seleccionar(f.dia)}
                        style={{
                          flex: 1,
                          alignItems: 'center',
                          paddingTop: 3,
                          minHeight: semanasDobles.has(i) ? 58 : height < 750 ? 45 : 50,
                          marginVertical: 1,
                          borderRadius: 12,
                          backgroundColor: activo
                            ? c.azul
                              ? '#173864'
                              : '#0B4934'
                            : f.lista.length
                              ? c.fondo
                              : 'transparent',
                        }}
                      >
                        <Text
                          style={{
                            ...bold,
                            fontSize: 15,
                            color: activo ? 'white' : esHoy ? c.verde : tinta,
                            textDecorationLine: esHoy ? 'underline' : 'none',
                          }}
                        >
                          {f.dia}
                        </Text>
                        {pagos.some((m) => m.dia === f.dia) && (
                          <View
                            style={{
                              position: 'absolute',
                              top: 4,
                              right: 3,
                              width: 7,
                              height: 7,
                              borderRadius: 4,
                              backgroundColor: '#F69021',
                            }}
                          />
                        )}
                        {!!f.ingresos && linea(true, f.ingresos, activo)}
                        {!!f.gastos && linea(false, f.gastos, activo)}
                      </Pressable>
                    )
                  })}
                </View>
              ),
            )}
          </View>
        )}
        {!oculto &&
          vista !== 'Día' &&
          dias.some(
            (f) => Math.max(f.ingresos, f.gastos) >= (decimal ? 100000 : celdasCortas ? 1000 : 100000),
          ) && (
            <Text style={{ color: gris, textAlign: 'center', fontSize: 12, paddingBottom: 10 }}>
              k = mil · M = millón
            </Text>
          )}
      </View>
      <View style={{ ...row, justifyContent: 'space-between', gap: 4 }}>
        <Text style={{ ...bold, fontSize: compacto ? 16 : 18, color: tinta, flex: 1 }}>
          {diaTexto} de {compacto ? nombre.toLowerCase().slice(0, 3) : nombre.toLowerCase()}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={oculto ? 'Mostrar montos' : 'Ocultar montos'}
          onPress={privacidad}
          style={{ ...center, width: 44, height: 44 }}
        >
          {oculto ? (
            <EyeOff size={21} strokeWidth={1.65} color={gris} />
          ) : (
            <Eye size={21} strokeWidth={1.65} color={gris} />
          )}
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Registrar en este día"
          accessibilityHint={diaTexto + ' de ' + nombre.toLowerCase()}
          onPress={registrar}
          style={({ pressed }) => ({
            ...center,
            width: 44,
            height: 44,
            backgroundColor: fondo,
            borderRadius: 14,
            opacity: pressed ? 0.7 : 1,
          })}
        >
          <Plus color={verde} size={23} strokeWidth={1.8} />
        </Pressable>
      </View>
      <View style={{ flexDirection: fontScale > 1.35 ? 'column' : 'row', gap: 9 }}>
        {resumenDia(true)}
        {resumenDia(false)}
      </View>
      <View style={{ ...row, justifyContent: 'space-between', paddingHorizontal: 5 }}>
        <Text style={{ color: gris, fontSize: 15 }}>Balance del día</Text>
        <Text
          style={{ ...bold, color: oculto ? gris : elegido.saldo < 0 ? rojo : verde, fontSize: 19 }}
        >
          {!oculto && elegido.saldo > 0 ? '+' : ''}
          {mostrar(elegido.saldo)}
        </Text>
      </View>
      {vencen.map((x) => (
        <Pressable
          key={x.id}
          accessibilityRole="button"
          style={{
            ...row,
            minHeight: 52,
            backgroundColor: hoja,
            padding: 12,
            gap: 10,
            borderRadius: 14,
          }}
          accessibilityHint="Abre los detalles del recordatorio"
          onPress={() => verPago(x)}
        >
          <View style={{ backgroundColor: '#F69021', width: 10, height: 10, borderRadius: 5 }} />
          <Text style={{ ...bold, color: tinta, flex: 1 }}>{x.nombre} · Pendiente</Text>
          <Text style={{ color: tinta }}>{mostrar(x.monto)}</Text>
          <ChevronRight size={17} color={tinta} />
        </Pressable>
      ))}
      <Pressable
        accessibilityRole="button"
        style={{ ...center, backgroundColor: fondo, minHeight: 46, borderRadius: 14 }}
        onPress={recordar}
      >
        <Text style={{ ...bold, color: c.verde }}>Agregar recordatorio</Text>
      </Pressable>
      {!!filtro && (
        <Pressable
          accessibilityRole="button"
          onPress={() => filtrar('')}
          style={{ ...center, minHeight: 44, backgroundColor: fondo, borderRadius: 12 }}
        >
          <Text style={{ ...bold, color: verde }}>Ver todo el día</Text>
        </Pressable>
      )}
      {items.length ? (
        historial(items)
      ) : (
        <Text style={{ color: gris, textAlign: 'center', padding: 15 }}>
          {filtro ? 'Sin resultados' : 'Sin movimientos este día'}
        </Text>
      )}
    </>
  )
}
