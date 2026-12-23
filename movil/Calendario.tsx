import React from 'react'
import { View, Text, Pressable, useWindowDimensions } from 'react-native'
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  ArrowDownLeft,
  ArrowUpRight,
} from 'lucide-react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { periodo, diasDelMes, pesos, cifra, type Movimiento } from './finanzas'
type Props = {
  mes: number
  dia: number
  lista: Movimiento[]
  dark: boolean
  oculto: boolean
  cambiarMes: (n: number) => void
  seleccionar: (n: number) => void
  privacidad: () => void
  filtro: string
  filtrar: (tipo: string) => void
  historial: (items: Movimiento[]) => React.ReactNode
}
const row = { flexDirection: 'row', alignItems: 'center' } as const
const center = { alignItems: 'center', justifyContent: 'center' } as const
const bold = { fontFamily: 'Roboto_700Bold' }
export function Calendario({
  mes,
  dia,
  lista,
  dark,
  oculto,
  cambiarMes,
  seleccionar,
  privacidad,
  filtro,
  filtrar,
  historial,
}: Props) {
  const { width, fontScale, height } = useWindowDimensions()
  const { titulo, nombre, desfase } = periodo(mes)
  const dias = diasDelMes(lista, mes)
  const hoy = dias[dia - 1]
  const mostrar = (n: number) => (oculto ? '••••' : pesos(n))
  const tinta = dark ? '#F1FAF6' : '#102F27',
    gris = dark ? '#B4CEC5' : '#506D63',
    hoja = dark ? '#172D27' : 'white',
    verde = dark ? '#73E7BA' : '#00754C',
    rojo = dark ? '#FFACA9' : '#B32D42'
  const fondo = dark ? '#254238' : '#E7F6EE'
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
  const linea = (positivo: boolean, n: number, activo: boolean) => {
    const color = activo ? (positivo ? '#96F9C9' : '#FFB7B6') : positivo ? verde : rojo
    return (
      <View style={{ ...row, justifyContent: 'center', height: 16, gap: 2 }}>
        <View style={{ ...center, borderRadius: 9, width: 10, height: 10, backgroundColor: color }}>
          <View
            style={{ width: 6, height: 1.4, backgroundColor: activo || dark ? '#103B31' : 'white' }}
          />
          {positivo && (
            <View
              style={{
                position: 'absolute',
                width: 1.4,
                height: 6,
                backgroundColor: activo || dark ? '#103B31' : 'white',
              }}
            />
          )}
        </View>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          maxFontSizeMultiplier={1.05}
          style={{ ...bold, color, fontSize: width < 365 ? 9 : 10.5, letterSpacing: -0.25 }}
        >
          {oculto ? '•••' : cifra(n)}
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
          flex: 1,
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
        <Text numberOfLines={1} adjustsFontSizeToFit style={{ ...bold, color, fontSize: 20 }}>
          {mostrar(ingreso ? hoy.ingresos : hoy.gastos)}
        </Text>
      </Pressable>
    )
  }
  const items = hoy.lista.filter((m) => !filtro || m.tipo === filtro)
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
          colors={['#097858', '#004433']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{ padding: 8 }}
        >
          <View style={{ ...row, justifyContent: 'space-between' }}>
            {cambio(-1)}
            <Text style={{ ...bold, color: 'white', fontSize: 21 }}>{titulo}</Text>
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
              const n = lista.filter((m) => m.tipo === tipo).reduce((s, m) => s + m.monto, 0)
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
                    <Text style={{ color: 'white', fontSize: 13 }}>
                      {i ? 'Gastos del mes' : 'Ingresos del mes'}
                    </Text>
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
        <View style={{ paddingHorizontal: 4, paddingVertical: 10 }}>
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
                  paddingBottom: 7,
                }}
              >
                {t}
              </Text>
            ))}
          </View>
          {Array.from({ length: Math.ceil((dias.length + desfase) / 7) }, (_, i) => (
            <View
              key={i}
              style={{ ...row, borderTopWidth: 1, borderColor: dark ? '#28453A' : '#EFF4F1' }}
            >
              {Array.from({ length: 7 }, (_, j) => {
                const f = dias[i * 7 + j - desfase]
                if (!f) return <View key={j} style={{ flex: 1 }} />
                const activo = f.dia === dia
                return (
                  <Pressable
                    key={j}
                    accessibilityRole="button"
                    accessibilityLabel={
                      f.dia +
                      ' de ' +
                      titulo +
                      ', ingresos ' +
                      mostrar(f.ingresos) +
                      ', gastos ' +
                      mostrar(f.gastos)
                    }
                    accessibilityState={{ selected: activo }}
                    onPress={() => seleccionar(f.dia)}
                    style={{
                      flex: 1,
                      alignItems: 'center',
                      paddingTop: 3,
                      minHeight: height < 750 ? 51 : 57,
                      marginVertical: 1,
                      borderRadius: 13,
                      backgroundColor: activo
                        ? '#00543F'
                        : f.lista.length
                          ? dark
                            ? '#203A32'
                            : '#F5FAF7'
                          : 'transparent',
                    }}
                  >
                    <Text style={{ ...bold, fontSize: 16, color: activo ? 'white' : tinta }}>
                      {f.dia}
                    </Text>
                    {!!f.ingresos && linea(true, f.ingresos, activo)}
                    {!!f.gastos && linea(false, f.gastos, activo)}
                  </Pressable>
                )
              })}
            </View>
          ))}
        </View>
        {!oculto && dias.some((f) => Math.max(f.ingresos, f.gastos) >= 100000) && (
          <Text style={{ color: gris, textAlign: 'center', fontSize: 12, paddingBottom: 10 }}>
            CLP · k = mil · M = millón · Toca una fecha
          </Text>
        )}
      </View>
      <View style={{ ...row, justifyContent: 'space-between', gap: 4 }}>
        <Text style={{ ...bold, fontSize: 19, color: tinta, flex: 1 }}>
          {diaTexto} de {nombre.toLowerCase()}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={oculto ? 'Mostrar montos' : 'Ocultar montos'}
          onPress={privacidad}
          style={{ ...center, width: 44, height: 44 }}
        >
          {oculto ? <EyeOff color={gris} /> : <Eye color={gris} />}
        </Pressable>
      </View>
      <View style={{ flexDirection: fontScale > 1.35 ? 'column' : 'row', gap: 9 }}>
        {resumenDia(true)}
        {resumenDia(false)}
      </View>
      <View style={{ ...row, justifyContent: 'space-between', paddingHorizontal: 5 }}>
        <Text style={{ color: gris, fontSize: 15 }}>Balance del día</Text>
        <Text style={{ ...bold, color: hoy.saldo < 0 ? rojo : verde, fontSize: 19 }}>
          {!oculto && hoy.saldo > 0 ? '+' : ''}
          {mostrar(hoy.saldo)}
        </Text>
      </View>
      {!!filtro && (
        <Pressable
          accessibilityRole="button"
          onPress={() => filtrar('')}
          style={{ ...center, minHeight: 44, backgroundColor: fondo, borderRadius: 12 }}
        >
          <Text style={{ ...bold, color: verde }}>Ver todos los movimientos del día</Text>
        </Pressable>
      )}
      {items.length ? (
        historial(items)
      ) : (
        <Text style={{ color: gris, textAlign: 'center', padding: 15 }}>
          {filtro ? 'Sin movimientos de este tipo.' : 'Sin movimientos. Pulsa + para registrar uno.'}
        </Text>
      )}
    </>
  )
}
