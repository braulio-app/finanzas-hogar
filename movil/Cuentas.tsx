import { useDinero } from './Divisa'
import { useState } from 'react'
import { View, Text, TextInput, Pressable } from 'react-native'
import { Wallet, ArrowRightLeft, Plus, ChevronRight, ArrowRight } from 'lucide-react-native'
import type { Paleta } from './Informes'
import { Ojo } from './Gestion'
import {
  normalizar,
  fechaTexto,
  leerFecha,
  saldosPorCuenta,
  transferir,
  type Movimiento,
  type Traspaso,
  type ApunteCambio,
  comprobarFondos,
  compararFecha,
  type FechaCorta,
} from './finanzas'

const bold = { fontFamily: 'Roboto_700Bold' }
const fila = { flexDirection: 'row', alignItems: 'center', gap: 9 } as const
type Props = {
  c: Paleta
  oculto: boolean
  privacidad: () => void
  datos: Movimiento[]
  mes: number
  dia: number
  cuentas: string[]
  agregar: (n: string) => void
  traspasos: Traspaso[]
  guardar: (t: Traspaso[]) => void
  cambios: ApunteCambio[]
  corte: FechaCorta
  saldo: number
  ver: (cuenta: string) => void
  nuevoId: () => string
}
export function Cuentas(p: Props) {
  const { c, cuentas, mes, dia, datos, traspasos, oculto } = p
  const { importe: importeMoneda, leer, moneda, decimal, ayuda } = useDinero()
  const [modo, modoNuevo] = useState('')
  const [nombre, nom] = useState(''),
    [origen, de] = useState(cuentas[0]),
    [destino, a] = useState(cuentas[1] ?? '')
  const [valor, val] = useState(''),
    [fecha, diaNuevo] = useState(fechaTexto(mes, dia))
  const [borrar, confirmar] = useState('')
  const saldos = saldosPorCuenta(
    cuentas,
    datos.filter((x) => compararFecha(x, p.corte) <= 0),
    traspasos.filter((x) => compararFecha(x, p.corte) <= 0),
    mes,
    p.cambios.filter((x) => compararFecha(x, p.corte) <= 0),
  )
  const lista = traspasos.filter((t) => t.mes === mes).sort((x, y) => y.dia - x.dia)
  const dinero = (v: number) => (oculto ? '••••••' : importeMoneda(v))
  const card = {
    backgroundColor: c.hoja,
    borderRadius: 21,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: c.borde,
  }
  const v = leer(valor),
    f = leerFecha(fecha)
  const duplicada = cuentas.some((x) => normalizar(x) === normalizar(nombre))
  const texto = { color: c.tinta, fontSize: 16 }
  const nota = { color: c.gris, lineHeight: 20 }
  const abrir = (m: string) => {
    modoNuevo(m)
    confirmar('')
    nom('')
    val('')
    diaNuevo(fechaTexto(mes, dia))
    de(cuentas[0])
    a(cuentas[1] ?? '')
  }
  function boton(s: string, fn: () => void, activo = true, sec = false) {
    const Icon = s === 'Nueva cuenta' ? Plus : s === 'Transferir' ? ArrowRightLeft : null
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: !activo }}
        onPress={fn}
        disabled={!activo}
        style={{
          ...fila,
          opacity: activo ? 1 : 0.45,
          borderRadius: 14,
          minHeight: 46,
          justifyContent: 'center',
          backgroundColor: sec ? c.menta : c.verde,
          paddingHorizontal: 8,
        }}
      >
        {Icon && <Icon size={17} color={sec ? c.verde : c.hoja} />}
        <Text style={{ ...bold, color: sec ? c.verde : c.hoja, fontSize: 15 }}>{s}</Text>
      </Pressable>
    )
  }
  function input(s: string, x: string, set: (s: string) => void, numeric = false) {
    return (
      <View style={{ gap: 6 }}>
        <Text style={{ color: c.gris, ...bold }}>{s}</Text>
        <TextInput
          value={x}
          onChangeText={set}
          keyboardType={numeric ? (decimal && s === 'Monto' ? 'decimal-pad' : 'number-pad') : 'default'}
          accessibilityLabel={s}
          maxLength={numeric ? 14 : 24}
          style={{
            ...texto,
            padding: 12,
            minHeight: 48,
            backgroundColor: c.fondo,
            borderRadius: 12,
            borderColor: c.borde,
            borderWidth: 1,
          }}
        />
      </View>
    )
  }
  function elegir(s: string, actual: string, set: (s: string) => void) {
    return (
      <View style={{ gap: 6 }}>
        <Text style={{ color: c.gris, ...bold }}>{s}</Text>
        <View style={{ ...fila, flexWrap: 'wrap' }}>
          {cuentas.map((k) => (
            <Pressable
              key={k}
              accessibilityRole="button"
              accessibilityLabel={s + ' ' + k}
              accessibilityState={{ selected: k === actual }}
              onPress={() => set(k)}
              style={{
                minHeight: 44,
                padding: 12,
                borderRadius: 14,
                backgroundColor: k === actual ? c.menta : c.fondo,
              }}
            >
              <Text style={{ ...bold, color: k === actual ? c.verde : c.gris }}>{k}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    )
  }
  let error = ''
  if (modo === 'transferir') {
    if (origen === destino) error = 'Elige dos cuentas distintas.'
    else if (!f || f.mes !== mes) error = 'Elige una fecha de este mes.'
    else if (valor && !v) error = ayuda
    else if (v) {
      try {
        transferir(
          cuentas,
          datos,
          traspasos,
          { id: 'validar', origen, destino, monto: v, ...f },
          p.cambios,
        )
      } catch {
        error = 'Saldo insuficiente para esta transferencia o una posterior.'
      }
    }
  }
  function admiteReversion(id: string) {
    const original = traspasos.find((t) => t.id === id)
    if (!original) return false
    try {
      comprobarFondos(
        cuentas,
        datos,
        traspasos.filter((t) => t.id !== id),
        p.cambios,
        { cuenta: original.destino, desde: original },
      )
      return true
    } catch {
      return false
    }
  }
  return (
    <>
      <View style={card}>
        <View style={fila}>
          <Text style={{ ...bold, ...texto, flex: 1 }}>
            Saldo · {moneda} · {fechaTexto(p.corte.mes, p.corte.dia)}
          </Text>
          <Ojo
            c={c}
            oculto={oculto}
            privacidad={() => {
              abrir('')
              p.privacidad()
            }}
          />
        </View>
        <Text style={{ ...bold, color: c.verde, fontSize: 29, marginTop: -10 }}>{dinero(p.saldo)}</Text>
        {!modo &&
          cuentas.map((k) => (
            <Pressable
              key={k}
              accessibilityRole="button"
              onPress={() => p.ver(k)}
              style={{ ...fila, minHeight: 56, borderTopWidth: 1, borderColor: c.borde, paddingTop: 8 }}
            >
              <View style={{ backgroundColor: c.menta, padding: 10, borderRadius: 14 }}>
                <Wallet color={c.verde} size={21} strokeWidth={1.6} />
              </View>
              <Text style={{ ...texto, flex: 1 }}>{k}</Text>
              <Text style={{ ...bold, color: c.tinta, fontSize: 16 }}>{dinero(saldos.get(k)!)}</Text>
              <ChevronRight size={16} color={c.gris} />
            </Pressable>
          ))}
        {!modo && !oculto && (
          <View style={{ ...fila, flexWrap: 'wrap' }}>
            <View style={{ flex: 1, minWidth: 135 }}>
              {boton('Nueva cuenta', () => abrir('nueva'), true, cuentas.length > 1)}
            </View>
            {cuentas.length > 1 && (
              <View style={{ flex: 1, minWidth: 115 }}>
                {boton('Transferir', () => abrir('transferir'))}
              </View>
            )}
          </View>
        )}
        <Text style={nota}>Cuentas de prueba. Sin conexión bancaria.</Text>
      </View>
      {!oculto && modo === 'nueva' && (
        <View style={card}>
          {input('Nombre de la cuenta', nombre, nom)}
          <Text style={nota}>
            {duplicada
              ? 'Ya existe una cuenta con ese nombre.'
              : 'Saldo inicial de ' + importeMoneda(0) + '.'}
          </Text>
          {boton(
            'Crear cuenta',
            () => {
              p.agregar(nombre.trim())
              abrir('')
            },
            !!normalizar(nombre) && !duplicada,
          )}
          {boton('Cancelar', () => abrir(''), true, true)}
        </View>
      )}
      {!oculto && modo === 'transferir' && (
        <View style={card}>
          {elegir('Desde', origen, de)}
          {elegir('Hacia', destino, a)}
          {input('Monto', valor, val, true)}
          {input(
            'Fecha',
            fecha,
            (s) =>
              diaNuevo(
                s
                  .replace(/\D/g, '')
                  .slice(0, 8)
                  .replace(/^(\d{2})(\d)/, '$1/$2')
                  .replace(/^(\d{2}\/\d{2})(\d)/, '$1/$2'),
              ),
            true,
          )}
          <Text style={nota}>{error || 'Solo cambia el saldo de estas dos cuentas.'}</Text>
          {boton(
            'Registrar transferencia',
            () => {
              if (!error && v && f) {
                p.guardar(
                  transferir(
                    cuentas,
                    datos,
                    traspasos,
                    {
                      id: p.nuevoId(),
                      origen,
                      destino,
                      monto: v,
                      ...f,
                    },
                    p.cambios,
                  ),
                )
                abrir('')
              }
            },
            !!v && !error,
          )}
          {boton('Cancelar', () => abrir(''), true, true)}
        </View>
      )}
      {!modo && lista.length > 0 && (
        <View style={card}>
          <Text style={{ ...texto, ...bold }}>Transferencias del mes</Text>
          {lista.map((t) => (
            <View
              key={t.id}
              style={{ borderTopWidth: 1, borderColor: c.borde, paddingTop: 10, gap: 8 }}
            >
              <View style={fila}>
                <Text style={{ ...texto, flexShrink: 1 }}>{t.origen}</Text>
                <ArrowRight size={17} color={c.verde} />
                <Text style={{ ...texto, flexShrink: 1 }}>{t.destino}</Text>
              </View>
              <View style={fila}>
                <Text style={{ ...nota, flex: 1 }}>{fechaTexto(t.mes, t.dia)}</Text>
                <Text style={{ ...texto, ...bold }}>{dinero(t.monto)}</Text>
              </View>
              {!oculto &&
                (!admiteReversion(t.id) ? (
                  <Text style={nota}>Ya usaste esos fondos. No se puede revertir.</Text>
                ) : borrar === t.id ? (
                  <>
                    <Text style={nota}>¿Revertir la transferencia?</Text>
                    {boton('Sí, revertir', () => {
                      p.guardar(traspasos.filter((x) => x.id !== t.id))
                      confirmar('')
                    })}
                    {boton('Cancelar', () => confirmar(''), true, true)}
                  </>
                ) : (
                  boton('Revertir', () => confirmar(t.id), true, true)
                ))}
            </View>
          ))}
        </View>
      )}
    </>
  )
}
