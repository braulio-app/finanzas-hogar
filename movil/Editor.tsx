import React, { useState } from 'react'
import { View, Text, TextInput, Pressable } from 'react-native'
import {
  CalendarDays,
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  ScanLine,
  ArrowLeftRight,
} from 'lucide-react-native'
import { fechaTexto, leerFecha, pesos, montoCLP, type Movimiento } from './finanzas'

type Props = {
  actual?: Movimiento
  mes: number
  dia: number
  oscuro: boolean
  guardar: (valores: Omit<Movimiento, 'id'>) => void
  abrir: (pagina: string) => void
}
const bold = { fontFamily: 'Roboto_700Bold' }
const row = { flexDirection: 'row', alignItems: 'center', gap: 8 } as const
export function Editor({ actual, mes, dia, oscuro, guardar, abrir }: Props) {
  const [concepto, nombrar] = useState(actual?.nombre ?? '')
  const [importe, escribir] = useState(actual ? pesos(actual.monto) : '')
  const [fecha, cambiarFecha] = useState(fechaTexto(actual?.mes ?? mes, actual?.dia ?? dia))
  const [tipo, clasificar] = useState<Movimiento['tipo']>(actual?.tipo ?? 'gasto')
  const seleccion = leerFecha(fecha)
  const monto = montoCLP(importe)
  const listo = !!(concepto.trim() && seleccion && monto)
  const texto = oscuro ? '#F5FFFA' : '#0C271E',
    gris = oscuro ? '#BACEC6' : '#536961',
    fondo = oscuro ? '#13241E' : '#F2F7F4',
    verde = oscuro ? '#88E4B4' : '#006446',
    rojo = oscuro ? '#FFA3A8' : '#AD2C40'
  const label = { ...bold, color: texto, fontSize: 15 }
  const campo = {
    color: texto,
    backgroundColor: fondo,
    borderRadius: 14,
    padding: 13,
    fontSize: 17,
    fontFamily: 'Roboto_400Regular',
  }
  function enviar() {
    if (!listo || !seleccion || !monto) return
    guardar({ nombre: concepto.trim(), ...seleccion, tipo, monto })
  }
  return (
    <View style={{ gap: 13 }}>
      <View style={row}>
        {(['gasto', 'ingreso'] as const).map((v) => {
          const activo = tipo === v,
            ingreso = v === 'ingreso',
            Icon = ingreso ? ArrowDownLeft : ArrowUpRight
          const color = activo ? (ingreso ? verde : rojo) : gris
          return (
            <Pressable
              key={v}
              accessibilityRole="radio"
              accessibilityState={{ checked: activo }}
              onPress={() => clasificar(v)}
              style={{
                ...row,
                justifyContent: 'center',
                flex: 1,
                minHeight: 48,
                borderRadius: 15,
                backgroundColor: activo
                  ? ingreso
                    ? oscuro
                      ? '#153E32'
                      : '#DDF7E9'
                    : oscuro
                      ? '#41282F'
                      : '#FFECEE'
                  : fondo,
                borderWidth: 1.5,
                borderColor: activo ? color : 'transparent',
              }}
            >
              <Icon size={19} color={color} />
              <Text style={{ ...label, color }}>{ingreso ? 'Ingreso' : 'Gasto'}</Text>
            </Pressable>
          )
        })}
      </View>
      <View style={{ backgroundColor: fondo, borderRadius: 18, padding: 15, gap: 5 }}>
        <Text style={{ ...label, color: gris }}>Monto en pesos · CLP</Text>
        <TextInput
          accessibilityLabel="Monto"
          placeholder="$0"
          keyboardType="number-pad"
          placeholderTextColor={gris}
          style={{ ...bold, color: texto, fontSize: 31, padding: 0 }}
          value={importe}
          onChangeText={escribir}
        />
        {!!importe && !monto && (
          <Text style={{ color: rojo }}>Usa pesos enteros entre $1 y $99.999.999.</Text>
        )}
        {!!monto && importe !== pesos(monto) && (
          <Text style={{ color: verde, ...bold }}>{pesos(monto)}</Text>
        )}
      </View>
      <Text style={label}>Concepto</Text>
      <TextInput
        accessibilityLabel="Concepto"
        placeholder="Ej. Supermercado"
        placeholderTextColor={gris}
        style={campo}
        value={concepto}
        onChangeText={nombrar}
        maxLength={32}
      />
      <View style={row}>
        <CalendarDays size={18} color={verde} />
        <Text style={label}>Fecha</Text>
        <Text style={{ color: gris }}>DD/MM/AAAA</Text>
      </View>
      <TextInput
        accessibilityLabel="Fecha"
        placeholder="DD/MM/AAAA"
        placeholderTextColor={gris}
        style={campo}
        value={fecha}
        selectTextOnFocus
        keyboardType="number-pad"
        onChangeText={(v) => {
          if (!/^[0-9/]*$/.test(v) || v.replaceAll('/', '').length > 8) {
            cambiarFecha(v)
            return
          }
          const n = v.replaceAll('/', '')
          cambiarFecha([n.slice(0, 2), n.slice(2, 4), n.slice(4)].filter(Boolean).join('/'))
        }}
      />
      {!seleccion && <Text style={{ color: rojo }}>Escribe una fecha válida.</Text>}
      <Text style={{ color: gris, fontSize: 14 }}>Prueba temporal. Usa solo datos ficticios.</Text>
      <Pressable
        accessibilityRole="button"
        disabled={!listo}
        onPress={enviar}
        style={{
          ...row,
          backgroundColor: '#00573F',
          minHeight: 51,
          opacity: listo ? 1 : 0.5,
          borderRadius: 16,
          justifyContent: 'center',
        }}
      >
        <Check color="white" size={20} />
        <Text style={{ ...bold, fontSize: 16, color: 'white' }}>
          {actual ? 'Guardar cambios' : 'Guardar ejemplo'}
        </Text>
      </Pressable>
      {!actual && (
        <View style={row}>
          {(
            [
              ['Escáner inteligente', ScanLine],
              ['Transferir dinero', ArrowLeftRight],
            ] as const
          ).map(([label, Icon]) => (
            <Pressable
              key={label}
              accessibilityRole="button"
              onPress={() => abrir(label)}
              style={{ alignItems: 'center', justifyContent: 'center', minHeight: 52, flex: 1, gap: 4 }}
            >
              <Icon color={verde} />
              <Text style={{ fontSize: 13, color: verde, textAlign: 'center' }}>{label}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  )
}
