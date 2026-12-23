import React, { useState } from 'react'
import { Text, View, Pressable, TextInput } from 'react-native'
import { ArrowUpRight, ArrowDownLeft, Eye, EyeOff } from 'lucide-react-native'
import type { Paleta } from './Informes'
import {
  leerFecha,
  montoCLP,
  pesos,
  pendienteDe,
  type Movimiento,
  type Deuda,
  type Presupuesto,
} from './finanzas'
const fila = { flexDirection: 'row', alignItems: 'center', gap: 8 } as const
const bold = { fontFamily: 'Roboto_700Bold' }
type Base = { c: Paleta; oculto: boolean; privacidad: () => void }
function controles(c: Paleta) {
  function boton(label: string, fn: () => void, activo = true, sec = false) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: !activo }}
        disabled={!activo}
        onPress={fn}
        style={{
          backgroundColor: sec ? c.menta : c.verde,
          opacity: activo ? 1 : 0.5,
          minHeight: 46,
          padding: 10,
          borderRadius: 15,
          justifyContent: 'center',
        }}
      >
        <Text style={{ ...bold, textAlign: 'center', color: sec ? c.verde : c.hoja, fontSize: 15 }}>
          {label}
        </Text>
      </Pressable>
    )
  }
  function campo(
    label: string,
    v: string,
    set: (s: string) => void,
    tipo: 'texto' | 'fecha' | 'monto' = 'monto',
  ) {
    return (
      <View style={{ gap: 6 }} key={label}>
        <Text style={{ ...bold, color: c.tinta }}>{label}</Text>
        <TextInput
          accessibilityLabel={label}
          value={v}
          keyboardType={tipo === 'texto' ? 'default' : 'number-pad'}
          maxLength={tipo === 'texto' ? 36 : tipo === 'fecha' ? 10 : 14}
          style={{
            color: c.tinta,
            fontSize: 17,
            borderWidth: 1,
            borderColor: c.borde,
            borderRadius: 12,
            padding: 12,
            minHeight: 48,
            backgroundColor: c.fondo,
          }}
          onChangeText={(s) =>
            set(
              tipo === 'fecha'
                ? s
                    .replace(/\D/g, '')
                    .slice(0, 8)
                    .replace(/^(\d{2})(\d)/, '$1/$2')
                    .replace(/^(\d{2}\/\d{2})(\d)/, '$1/$2')
                : s,
            )
          }
        />
      </View>
    )
  }
  return { boton, campo }
}
export function Ojo({ c, oculto, privacidad }: Base) {
  const Icon = oculto ? EyeOff : Eye
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={oculto ? 'Mostrar montos' : 'Ocultar montos'}
      onPress={privacidad}
      style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
    >
      <Icon size={21} strokeWidth={1.6} color={c.verde} />
    </Pressable>
  )
}
type Props = Base & {
  deudas: Deuda[]
  datos: Movimiento[]
  fecha: string
  actualizar: (ds: Deuda[]) => void
  nuevoId: () => string
  pagar: (d: Deuda, n: number, f: string) => void
}
export function Deudas(p: Props) {
  const { c, oculto, deudas, datos, actualizar } = p
  const { campo, boton } = controles(c)
  const [cobrar, tab] = useState(false)
  const [modo, modoNuevo] = useState(''),
    [id, elegir] = useState('')
  const [nombre, nom] = useState(''),
    [valor, val] = useState(''),
    [fecha, dia] = useState('')
  const d = deudas.find((x) => x.id === id)
  const lista = deudas.filter((x) => x.cobrar === cobrar)
  const total = lista.reduce((s, x) => s + pendienteDe(x, datos), 0)
  const n = montoCLP(valor),
    pago = modo === 'pago'
  const resto = d ? pendienteDe(d, datos) : 0
  const valido = !!(n && leerFecha(fecha) && (pago ? n <= resto : nombre.trim()))
  const tarjeta = { backgroundColor: c.hoja, padding: 17, gap: 12, borderRadius: 19 }
  const T = cobrar ? ArrowDownLeft : ArrowUpRight
  const enviado = React.useRef(false)
  function abrir(m: string, x?: Deuda) {
    if (m) enviado.current = false
    modoNuevo(m)
    elegir(x?.id ?? '')
    nom(x?.nombre ?? '')
    val(x ? String(m === 'pago' ? pendienteDe(x, datos) : x.monto) : '')
    dia(m === 'pago' ? p.fecha : (x?.vence ?? p.fecha))
  }
  function guardar() {
    if (!n || !valido || enviado.current) return
    enviado.current = true
    if (pago && d) p.pagar(d, n, fecha)
    else {
      const fila = { id: d?.id ?? p.nuevoId(), nombre: nombre.trim(), monto: n, cobrar, vence: fecha }
      actualizar(d ? deudas.map((x) => (x.id === id ? fila : x)) : [fila, ...deudas])
    }
    abrir('')
  }
  return (
    <>
      <View style={fila}>
        {['Por pagar', 'Por cobrar'].map((t, i) => (
          <Pressable
            key={t}
            accessibilityRole="button"
            accessibilityState={{ selected: cobrar === !!i }}
            onPress={() => {
              tab(!!i)
              abrir('')
            }}
            style={{
              flex: 1,
              padding: 14,
              borderRadius: 16,
              backgroundColor: cobrar === !!i ? c.menta : c.hoja,
            }}
          >
            <Text style={{ ...bold, color: c.verde, textAlign: 'center' }}>{t}</Text>
          </Pressable>
        ))}
      </View>
      <View style={tarjeta}>
        <View style={fila}>
          <T color={c.verde} size={22} />
          <Text style={{ flex: 1, color: c.gris }}>Total pendiente</Text>
          <Ojo
            {...p}
            privacidad={() => {
              abrir('')
              p.privacidad()
            }}
          />
        </View>
        <Text style={{ ...bold, fontSize: 27, color: c.tinta }}>
          {oculto ? '••••••' : pesos(total)}
        </Text>
        <Text style={{ color: c.gris, lineHeight: 20 }}>
          Todos los meses. Solo los pagos y cobros registrados cambian el saldo. Usa datos ficticios.
        </Text>
        {!oculto && !modo && boton(cobrar ? 'Nuevo préstamo' : 'Nueva deuda', () => abrir('alta'))}
      </View>
      {!oculto && modo ? (
        <View style={tarjeta}>
          <Text style={{ ...bold, fontSize: 18, color: c.tinta }}>
            {modo === 'borrar'
              ? '¿Eliminar este registro?'
              : pago
                ? cobrar
                  ? 'Registrar cobro'
                  : 'Registrar pago'
                : d
                  ? 'Editar registro'
                  : cobrar
                    ? 'Nuevo préstamo'
                    : 'Nueva deuda'}
          </Text>
          {modo === 'borrar' ? (
            <>
              <Text style={{ color: c.tinta }}>{nombre}</Text>
              {boton('Sí, eliminar', () => {
                actualizar(deudas.filter((x) => x.id !== id))
                abrir('')
              })}
            </>
          ) : (
            <>
              {pago ? (
                <Text style={{ color: c.tinta }}>
                  {nombre} · Pendiente {pesos(resto)}
                </Text>
              ) : (
                campo('Concepto', nombre, nom, 'texto')
              )}
              {campo(pago ? 'Abono' : 'Monto total', valor, val)}
              {campo(pago ? 'Fecha del abono' : 'Vencimiento', fecha, dia, 'fecha')}
              <Text style={{ color: c.gris }}>
                {!leerFecha(fecha)
                  ? 'Usa una fecha válida DD/MM/AAAA.'
                  : pago && n && n > resto
                    ? 'El abono supera el pendiente.'
                    : !n && valor
                      ? 'Ingresa pesos enteros entre $1 y $99.999.999.'
                      : pago
                        ? 'El abono aparecerá en Movimientos.'
                        : 'El vencimiento es una referencia. No se envían avisos.'}
              </Text>
              {boton(pago ? 'Confirmar abono' : 'Guardar registro', guardar, valido)}
            </>
          )}
          {boton('Cancelar', () => abrir(''), true, true)}
        </View>
      ) : !lista.length ? (
        <Text style={{ color: c.gris, textAlign: 'center', padding: 15 }}>
          {cobrar ? 'Sin cobros pendientes' : 'Sin deudas registradas'}
        </Text>
      ) : (
        lista.map((x) => {
          const falta = pendienteDe(x, datos)
          return (
            <View key={x.id} style={tarjeta}>
              <Text style={{ ...bold, fontSize: 18, color: c.tinta }}>{x.nombre}</Text>
              <Text style={{ color: c.gris }}>Vence el {x.vence}</Text>
              {!oculto && (
                <>
                  <View style={{ backgroundColor: c.menta, borderRadius: 8, height: 8 }}>
                    <View
                      style={{
                        height: 8,
                        borderRadius: 8,
                        width: `${100 * (1 - falta / x.monto)}%`,
                        backgroundColor: c.verde,
                      }}
                    />
                  </View>
                  <Text style={{ ...bold, color: c.tinta }}>
                    {falta ? 'Pendiente ' + pesos(falta) : 'Saldado'} · Total {pesos(x.monto)}
                  </Text>
                  {falta > 0 &&
                    boton(cobrar ? 'Registrar cobro' : 'Registrar pago', () => abrir('pago', x))}
                  {falta === x.monto ? (
                    <>
                      {boton('Editar', () => abrir('editar', x), true, true)}
                      {boton('Eliminar', () => abrir('borrar', x), true, true)}
                    </>
                  ) : (
                    <Text style={{ color: c.gris }}>
                      Para corregir un abono, elimínalo en Movimientos y vuelve a registrarlo.
                    </Text>
                  )}
                </>
              )}
            </View>
          )
        })
      )}
    </>
  )
}
export function Limites({
  c,
  plan,
  guardar,
  categorias,
}: {
  c: Paleta
  plan: Presupuesto
  guardar: (v: Presupuesto) => void
  categorias: string[]
}) {
  const { campo, boton } = controles(c)
  const [editar, set] = useState(false)
  const [meta, m] = useState(''),
    [ahorro, a] = useState('')
  const [limites, l] = useState(new Map<string, string>())
  if (!editar)
    return boton(
      'Editar presupuesto',
      () => {
        m(String(plan.meta))
        a(String(plan.reserva))
        l(new Map(categorias.map((k) => [k, String(plan.limites.get(k) ?? '')])))
        set(true)
      },
      true,
      true,
    )
  const objetivo = montoCLP(meta),
    reserva = ahorro.trim() === '0' ? 0 : montoCLP(ahorro)
  const valores = new Map<string, number>()
  for (const [k, s] of limites) {
    if (s.trim()) valores.set(k, montoCLP(s) ?? 0)
  }
  const ok = !!objetivo && reserva !== null && ![...valores.values()].includes(0)
  return (
    <>
      {campo('Meta de ahorro', meta, m)}
      {campo('Ahorro reservado', ahorro, a)}
      <Text style={{ color: c.gris, lineHeight: 20 }}>
        Solo la reserva reduce el saldo disponible del mes. Usa 0 para quitarla. Deja un límite vacío
        para eliminarlo.
      </Text>
      {[...limites].map(([k, s]) => campo('Límite · ' + k, s, (v) => l(new Map(limites).set(k, v))))}
      {!ok && (
        <Text style={{ color: c.gris }}>
          Revisa los importes. Usa pesos enteros, hasta $99.999.999 y una meta mayor que cero.
        </Text>
      )}
      {boton(
        'Guardar presupuesto',
        () => {
          if (ok && objetivo && reserva !== null) {
            guardar({ meta: objetivo, reserva, limites: valores })
            set(false)
          }
        },
        ok,
      )}
      {boton('Cancelar', () => set(false), true, true)}
    </>
  )
}
