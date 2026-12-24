import { useDinero } from './Divisa'
import { useRef, useState } from 'react'
import { View, Text, TextInput, Pressable, Keyboard } from 'react-native'
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronUp,
  Tag,
} from 'lucide-react-native'
import {
  categoria,
  mismoGasto,
  normalizar,
  fechaTexto,
  leerFecha,
  principal,
  type Movimiento,
} from './finanzas'

import { Fecha } from './Fecha'
import { Escaner } from './Escaner'
import type { Paleta } from './tema'
type Props = {
  c: Paleta
  datos: Movimiento[]
  oculto: boolean
  actual?: Movimiento
  mes: number
  dia: number
  oscuro: boolean
  cuentas?: string[]
  extras?: string[]
  plantilla?: boolean
  programado?: boolean
  guardar: (valores: Omit<Movimiento, 'id'>) => boolean
}
const bold = { fontFamily: 'Roboto_700Bold' }
const row = { flexDirection: 'row', alignItems: 'center', gap: 8 } as const
export const rubros = {
  gasto: ['Alimentación', 'Transporte', 'Vivienda', 'Servicios', 'Salud', 'Educación', 'Ocio', 'Otros'],
  ingreso: ['Sueldo', 'Trabajo extra', 'Otros'],
}
export function Editor({
  actual,
  datos,
  oculto,
  mes,
  dia,
  oscuro,
  c,
  guardar,
  programado = false,
  extras = [],
  plantilla = false,
  cuentas = [principal],
}: Props) {
  const { importe: importeMoneda, moneda, decimal, leer, editar, ayuda } = useDinero()
  const [concepto, nombrar] = useState(actual?.nombre ?? '')
  const [importe, escribir] = useState(actual ? editar(actual.monto) : '')
  const [fecha, cambiarFecha] = useState(fechaTexto(actual?.mes ?? mes, actual?.dia ?? dia))
  const [tipo, clasificar] = useState<Movimiento['tipo']>(
    programado ? 'gasto' : (actual?.tipo ?? 'gasto'),
  )
  const [rubro, elegirRubro] = useState(actual?.categoria ?? '')
  const [cuenta, elegirCuenta] = useState(actual?.cuenta ?? principal)
  const [abierto, desplegar] = useState(false)
  const [ocupado, bloquear] = useState(false)
  const [calendario, mostrar] = useState(false)
  const [confirmado, confirmar] = useState('')
  const conceptoRef = useRef<React.ComponentRef<typeof TextInput>>(null)
  const [lectura, aviso] = useState('')
  const enviado = useRef(false)
  const seleccion = leerFecha(fecha)
  const monto = leer(importe)
  const duplicado =
    lectura &&
    tipo === 'gasto' &&
    seleccion &&
    monto &&
    mismoGasto(datos, { ...seleccion, monto, nombre: concepto })
      ? JSON.stringify([fecha, monto, concepto, cuenta])
      : ''
  const sugerencias =
    !actual && !lectura && !oculto && concepto.trim().length >= 2
      ? [
          ...new Set(
            datos
              .filter(
                (m) =>
                  m.tipo === tipo &&
                  normalizar(m.nombre).startsWith(normalizar(concepto)) &&
                  normalizar(m.nombre) !== normalizar(concepto),
              )
              .map((m) => m.nombre),
          ),
        ].slice(0, 3)
      : []
  const listo = !ocupado && !!(concepto.trim() && seleccion && monto && cuentas.includes(cuenta))
  const { tinta: texto, gris, fondo, verde, menta } = c
  const rojo = oscuro ? '#FFA3A8' : '#AD2C40'
  const label = { ...bold, color: texto, fontSize: 15 }
  const campo = {
    color: texto,
    backgroundColor: fondo,
    borderRadius: 14,
    paddingHorizontal: 13,
    paddingVertical: 10,
    minHeight: 46,
    fontSize: 16,
    fontFamily: 'Roboto_400Regular',
  }
  function enviar() {
    if (!listo || !seleccion || !monto || enviado.current) return
    if (duplicado && confirmado !== duplicado) {
      confirmar(duplicado)
      return
    }
    enviado.current = true
    const aceptado = guardar({
      nombre: concepto.trim(),
      ...seleccion,
      tipo,
      monto,
      cuenta,
      ...((rubro || anterior?.categoria) && { categoria: rubro || anterior?.categoria }),
    })
    if (!aceptado) enviado.current = false
  }
  function opcion(nombre: string, activo: boolean, elegir: () => void) {
    return (
      <Pressable
        key={nombre}
        accessibilityRole="radio"
        accessibilityLabel={nombre}
        accessibilityState={{ checked: activo }}
        onPress={elegir}
        style={{
          ...row,
          gap: 4,
          paddingHorizontal: 10,
          maxWidth: '100%',
          minHeight: 44,
          borderRadius: 14,
          backgroundColor: activo ? menta : fondo,
        }}
      >
        {activo && <Check color={verde} size={15} />}
        <Text style={{ ...bold, flexShrink: 1, color: activo ? verde : gris }}>{nombre}</Text>
      </Pressable>
    )
  }
  const anterior =
    !actual && !lectura && !oculto
      ? datos.find(
          (m) => m.tipo === tipo && normalizar(m.nombre) === normalizar(concepto) && m.categoria,
        )
      : undefined
  const sugerencia = anterior?.categoria || categoria({ nombre: concepto })
  const actualRubro = rubro || sugerencia || 'Automática'
  const Flecha = abierto ? ChevronUp : ChevronDown
  return (
    <View style={{ gap: 12 }}>
      {!programado && (
        <View style={row} accessibilityRole="radiogroup" accessibilityLabel="Tipo">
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
                onPress={() => {
                  if (!activo) {
                    if (lectura) {
                      aviso('')
                      escribir('')
                      nombrar('')
                      cambiarFecha(fechaTexto(mes, dia))
                    }
                    clasificar(v)
                    elegirRubro('')
                    desplegar(false)
                  }
                }}
                style={{
                  ...row,
                  justifyContent: 'center',
                  flex: 1,
                  minHeight: 46,
                  borderRadius: 15,
                  backgroundColor: activo ? (ingreso ? menta : oscuro ? '#41282F' : '#FFECEE') : fondo,
                  borderWidth: 1.5,
                  borderColor: activo ? color : 'transparent',
                }}
              >
                <Icon size={19} strokeWidth={1.7} color={color} />
                <Text style={{ ...label, color }}>{ingreso ? 'Ingreso' : 'Gasto'}</Text>
              </Pressable>
            )
          })}
        </View>
      )}
      {moneda === 'CLP' && !actual && !plantilla && !programado && tipo === 'gasto' && (
        <Escaner
          c={c}
          bloquear={bloquear}
          aplicar={(r) => {
            confirmar('')
            mostrar(false)
            const valor = r.total && r.total <= 99999999 ? importeMoneda(r.total) : ''
            escribir(valor)
            nombrar(r.comercio)
            cambiarFecha(r.fecha ? r.fecha.split('-').reverse().join('/') : '')
            elegirRubro(r.categoria)
            desplegar(false)
            aviso(
              !valor
                ? 'Total sin confirmar. Escríbelo antes de guardar.'
                : !r.fecha
                  ? 'Completa la fecha antes de guardar.'
                  : 'Revisa el monto, el comercio y la fecha.',
            )
          }}
        />
      )}
      {!!lectura && (
        <Text accessibilityLiveRegion="polite" style={{ color: gris, lineHeight: 19 }}>
          {lectura}
        </Text>
      )}
      <View
        style={{ backgroundColor: fondo, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 }}
      >
        <Text style={{ ...label, color: gris, fontSize: 14 }}>Monto · {moneda}</Text>
        <TextInput
          accessibilityLabel="Monto"
          returnKeyType="next"
          onSubmitEditing={() => conceptoRef.current?.focus()}
          placeholder={decimal ? '0,00' : '0'}
          keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
          placeholderTextColor={gris}
          style={{ ...bold, color: texto, fontSize: 29, padding: 0, minHeight: 44 }}
          value={importe}
          selectTextOnFocus
          onFocus={() => {
            if (monto) escribir(editar(monto))
          }}
          onBlur={() => {
            if (monto) escribir(moneda === 'CLP' ? importeMoneda(monto) : editar(monto))
          }}
          onChangeText={escribir}
        />
        {!!importe && !monto && <Text style={{ color: rojo }}>{ayuda}</Text>}
      </View>
      <View style={{ gap: 6 }}>
        <Text style={label}>Concepto</Text>
        <TextInput
          ref={conceptoRef}
          accessibilityLabel="Concepto"
          returnKeyType="done"
          placeholder={tipo === 'gasto' ? 'Ej. Supermercado' : 'Ej. Sueldo'}
          placeholderTextColor={gris}
          style={campo}
          value={concepto}
          onChangeText={nombrar}
          maxLength={32}
        />
        {!!sugerencias.length && (
          <View style={{ ...row, flexWrap: 'wrap' }}>
            {sugerencias.map((k) => (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={'Usar ' + k}
                key={k}
                onPress={() => {
                  nombrar(k)
                  Keyboard.dismiss()
                }}
                style={{
                  minHeight: 44,
                  maxWidth: '100%',
                  paddingHorizontal: 12,
                  borderRadius: 14,
                  justifyContent: 'center',
                  backgroundColor: menta,
                }}
              >
                <Text style={{ color: verde, ...bold }}>{k}</Text>
              </Pressable>
            ))}
          </View>
        )}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Categoría"
        accessibilityValue={{ text: actualRubro }}
        accessibilityState={{ expanded: abierto }}
        onPress={() => {
          Keyboard.dismiss()
          mostrar(false)
          desplegar(!abierto)
        }}
        style={{
          ...row,
          backgroundColor: fondo,
          borderRadius: 14,
          paddingHorizontal: 12,
          minHeight: 48,
        }}
      >
        <Tag size={18} strokeWidth={1.6} color={verde} />
        <Text style={label}>Categoría</Text>
        <Text numberOfLines={1} style={{ flex: 1, textAlign: 'right', color: verde, ...bold }}>
          {actualRubro}
        </Text>
        <Flecha size={18} color={verde} />
      </Pressable>
      {abierto && (
        <TextInput
          style={campo}
          placeholder="Categoría personalizada"
          accessibilityLabel="Categoría personalizada"
          placeholderTextColor={gris}
          maxLength={24}
          value={rubro}
          onChangeText={elegirRubro}
        />
      )}
      {abierto && (
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel="Categorías"
          style={{ ...row, flexWrap: 'wrap' }}
        >
          {[...new Set(['', ...rubros[tipo], ...extras])].map((r) =>
            opcion(r || 'Automática', rubro === r, () => {
              elegirRubro(r)
              desplegar(false)
            }),
          )}
        </View>
      )}
      {cuentas.length > 1 && (
        <View style={{ gap: 6 }}>
          <Text style={label}>Cuenta</Text>
          <View
            style={{ ...row, flexWrap: 'wrap' }}
            accessibilityRole="radiogroup"
            accessibilityLabel="Cuenta"
          >
            {cuentas.map((c) => opcion(c, c === cuenta, () => elegirCuenta(c)))}
          </View>
        </View>
      )}
      <View style={{ gap: 6 }}>
        <View style={row}>
          <Text style={label}>{programado ? 'Vencimiento' : 'Fecha'}</Text>
        </View>
        <View style={{ ...row, backgroundColor: fondo, borderRadius: 14 }}>
          <TextInput
            accessibilityLabel={programado ? 'Vencimiento' : 'Fecha'}
            placeholder="DD/MM/AAAA"
            placeholderTextColor={gris}
            style={{ ...campo, flex: 1 }}
            value={fecha}
            onFocus={() => mostrar(false)}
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
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Elegir fecha"
            accessibilityState={{ expanded: calendario }}
            onPress={() => {
              Keyboard.dismiss()
              desplegar(false)
              mostrar(!calendario)
            }}
            style={{ width: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center' }}
          >
            <CalendarDays color={verde} size={22} />
          </Pressable>
        </View>
        {calendario && (
          <Fecha
            c={c}
            inicio={seleccion?.mes ?? mes}
            valor={fecha}
            elegir={(v) => {
              cambiarFecha(v)
              mostrar(false)
            }}
          />
        )}
        {!seleccion && <Text style={{ color: rojo }}>Revisa la fecha.</Text>}
      </View>
      {!!duplicado && (
        <Text accessibilityRole="alert" style={{ color: rojo, ...bold }}>
          Ya hay un gasto con ese comercio, fecha y monto. Comprueba si es la misma boleta.
        </Text>
      )}
      <Text style={{ color: gris, fontSize: 13 }}>Demo · Solo datos ficticios</Text>
      <Pressable
        accessibilityRole="button"
        disabled={!listo}
        accessibilityState={{ disabled: !listo }}
        onPress={enviar}
        style={{
          ...row,
          backgroundColor: c.azul ? '#30598D' : '#306B18',
          minHeight: 51,
          opacity: listo ? 1 : 0.5,
          borderRadius: 16,
          justifyContent: 'center',
        }}
      >
        <Check color="white" size={20} />
        <Text style={{ ...bold, fontSize: 16, color: 'white' }}>
          {actual
            ? 'Guardar cambios'
            : programado
              ? 'Programar'
              : plantilla
                ? 'Crear plantilla'
                : lectura
                  ? duplicado
                    ? duplicado === confirmado
                      ? 'Guardar de todos modos'
                      : 'Es otro gasto'
                    : 'Confirmar gasto'
                  : 'Guardar'}
        </Text>
      </Pressable>
    </View>
  )
}
