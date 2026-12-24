import { useDinero } from './Divisa'
import React, { useState } from 'react'
import { Text, View, Pressable, TextInput } from 'react-native'
import { ArrowUpRight, ArrowDownLeft, Eye, EyeOff, Pencil, Trash2 } from 'lucide-react-native'
import type { Paleta } from './Informes'
import {
  fechaTexto,
  leerFecha,
  pendienteDe,
  type Movimiento,
  type Deuda,
  type Presupuesto,
} from './finanzas'
const fila = { flexDirection: 'row', alignItems: 'center', gap: 8 } as const
const bold = { fontFamily: 'Roboto_700Bold' }
type Base = { c: Paleta; oculto: boolean; privacidad: () => void }
export function controles(c: Paleta, moneda = 'CLP', decimal = false) {
  function boton(label: string, fn: () => void, activo = true, sec = false, peligro = false) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: !activo }}
        disabled={!activo}
        onPress={fn}
        style={({ pressed }) => ({
          backgroundColor: peligro ? '#A82237' : sec ? c.menta : c.verde,
          opacity: !activo ? 0.5 : pressed ? 0.78 : 1,
          minHeight: 48,
          padding: 10,
          borderRadius: 15,
          justifyContent: 'center',
        })}
      >
        <Text
          style={{
            ...bold,
            textAlign: 'center',
            color: peligro ? '#FFFFFF' : sec ? c.verde : c.hoja,
            fontSize: 15,
          }}
        >
          {label}
        </Text>
      </Pressable>
    )
  }
  function campo(
    label: string,
    v: string,
    set: (s: string) => void,
    tipo: 'texto' | 'fecha' | 'monto' | 'decimal' = 'monto',
  ) {
    return (
      <View style={{ gap: 6 }} key={label}>
        <Text style={{ ...bold, color: c.tinta }}>{label}</Text>
        <TextInput
          accessibilityLabel={label}
          value={v}
          placeholder={tipo === 'fecha' ? 'DD/MM/AAAA' : tipo === 'monto' ? moneda : undefined}
          placeholderTextColor={c.gris}
          selectTextOnFocus={tipo !== 'texto'}
          returnKeyType="done"
          autoCorrect={false}
          keyboardType={
            tipo === 'texto'
              ? 'default'
              : tipo === 'decimal' || (decimal && tipo === 'monto')
                ? 'decimal-pad'
                : 'number-pad'
          }
          maxLength={tipo === 'texto' ? 36 : tipo === 'fecha' ? 10 : 18}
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
      style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}
    >
      <Icon size={21} strokeWidth={1.6} color={c.verde} />
    </Pressable>
  )
}
type Props = Base & {
  prestamo: boolean
  deudas: Deuda[]
  datos: Movimiento[]
  fecha: string
  actualizar: (ds: Deuda[]) => void
  nuevoId: () => string
  pagar: (d: Deuda, n: number, f: string) => boolean
}
export function Deudas(p: Props) {
  const { c, oculto, deudas, datos, actualizar } = p
  const { importe: importeMoneda, leer, editar: valorEditable, ayuda, moneda, decimal } = useDinero()
  const { campo, boton } = controles(c, moneda, decimal)
  const [cobrar, tab] = useState(p.prestamo)
  const [hist, mostrar] = useState(false)
  type Modo = '' | 'editar' | 'alta' | 'borrar' | 'pago'
  const [modo, modoNuevo] = useState<Modo>(''),
    [id, elegir] = useState('')
  const [nombre, nom] = useState(''),
    [valor, val] = useState(''),
    [fecha, dia] = useState('')
  const d = deudas.find((x) => x.id === id)
  const todas = deudas
    .filter((x) => !!x.prestamo === p.prestamo && x.cobrar === cobrar)
    .map((x) => ({ x, falta: pendienteDe(x, datos) }))
  const lista = todas.filter((x) => (hist ? x.falta === 0 : x.falta > 0))
  const total = todas.reduce((s, { falta }) => s + falta, 0)
  const n = leer(valor),
    pago = modo === 'pago'
  const resto = d ? pendienteDe(d, datos) : 0
  const valido = !!(n && leerFecha(fecha) && (pago ? n <= resto : nombre.trim()))
  const tarjeta = { backgroundColor: c.hoja, padding: 17, gap: 12, borderRadius: 19 }
  const error = !leerFecha(fecha)
    ? 'Revisa la fecha (DD/MM/AAAA).'
    : pago && n && n > resto
      ? 'El abono supera el pendiente.'
      : !n && valor
        ? ayuda
        : ''
  const enviado = React.useRef(false)
  function abrir(m: Modo, x?: Deuda) {
    if (m) enviado.current = false
    modoNuevo(m)
    elegir(x?.id ?? '')
    nom(x?.nombre ?? '')
    val(x ? valorEditable(m === 'pago' ? pendienteDe(x, datos) : x.monto) : '')
    dia(m === 'pago' ? p.fecha : (x?.vence ?? p.fecha))
  }
  function guardar() {
    if (!n || !valido || enviado.current) return
    enviado.current = true
    if (pago && d) {
      if (!p.pagar(d, n, fecha)) {
        enviado.current = false
        return
      }
    } else {
      const fila = {
        prestamo: p.prestamo,
        id: d?.id ?? p.nuevoId(),
        nombre: nombre.trim(),
        monto: n,
        cobrar,
        vence: fecha,
      }
      actualizar(d ? deudas.map((x) => (x.id === id ? fila : x)) : [fila, ...deudas])
    }
    abrir('')
  }
  return (
    <>
      {p.prestamo && (
        <View style={{ ...fila, gap: 3, backgroundColor: c.hoja, borderRadius: 18, padding: 4 }}>
          {['Me prestaron', 'Yo presté'].map((t, i) => {
            const seleccionado = cobrar === Boolean(i)
            const Icon = i ? ArrowDownLeft : ArrowUpRight
            const color = seleccionado ? c.hoja : c.gris
            return (
              <Pressable
                key={t}
                accessibilityRole="button"
                accessibilityState={{ selected: seleccionado }}
                onPress={() => {
                  if (!seleccionado) {
                    tab(Boolean(i))
                    abrir('')
                  }
                }}
                style={{
                  ...fila,
                  flex: 1,
                  minHeight: 48,
                  paddingHorizontal: 6,
                  borderRadius: 14,
                  justifyContent: 'center',
                  backgroundColor: seleccionado ? c.verde : c.hoja,
                }}
              >
                <Icon size={18} color={color} strokeWidth={1.7} />
                <Text style={{ ...bold, color, flexShrink: 1 }}>{t}</Text>
              </Pressable>
            )
          })}
        </View>
      )}
      <View style={tarjeta}>
        <View style={fila}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={{ color: c.gris }}>
              {cobrar ? 'Por cobrar' : 'Por pagar'} · Todos los meses
            </Text>
            <Text
              adjustsFontSizeToFit
              numberOfLines={1}
              style={{ ...bold, fontSize: 28, color: c.tinta }}
            >
              {oculto ? '••••••' : importeMoneda(total)}
            </Text>
          </View>
          <Ojo
            {...p}
            privacidad={() => {
              abrir('')
              p.privacidad()
            }}
          />
        </View>
        {!oculto &&
          !modo &&
          !hist &&
          boton(p.prestamo ? 'Agregar préstamo' : 'Agregar deuda', () => abrir('alta'))}
      </View>
      {!modo && (
        <View style={fila}>
          {['Activos', 'Historial'].map((t, i) => (
            <View key={t} style={{ flex: 1 }}>
              {boton(t, () => mostrar(!!i), true, hist !== !!i)}
            </View>
          ))}
        </View>
      )}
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
                  : p.prestamo
                    ? 'Nuevo préstamo'
                    : 'Nueva deuda'}
          </Text>
          {modo === 'borrar' ? (
            <>
              <Text style={{ color: c.tinta }}>
                {nombre} · {d && importeMoneda(d.monto)}
              </Text>
              {boton(
                'Sí, eliminar',
                () => {
                  actualizar(deudas.filter((x) => x.id !== id))
                  abrir('')
                },
                true,
                false,
                true,
              )}
            </>
          ) : (
            <>
              {pago ? (
                <Text style={{ color: c.tinta }}>
                  {nombre} · Pendiente {importeMoneda(resto)}
                </Text>
              ) : (
                campo(p.prestamo ? 'Persona' : 'Concepto', nombre, nom, 'texto')
              )}
              {campo(pago ? 'Abono' : 'Monto total', valor, val)}
              {campo(pago ? 'Fecha del abono' : 'Vencimiento', fecha, dia, 'fecha')}
              {error ? (
                <Text accessibilityRole="alert" style={{ color: c.tinta }}>
                  {error}
                </Text>
              ) : pago && n ? (
                <View
                  accessibilityLiveRegion="polite"
                  style={{ backgroundColor: c.menta, borderRadius: 12, padding: 12, gap: 4 }}
                >
                  <Text style={{ color: c.verde, ...bold }}>
                    {cobrar ? 'Ingreso +' : 'Gasto −'}
                    {importeMoneda(n)}
                  </Text>
                  <Text style={{ color: c.tinta }}>
                    {resto === n ? 'Quedará saldado' : 'Quedará pendiente ' + importeMoneda(resto - n)}
                  </Text>
                </View>
              ) : !pago ? (
                <Text style={{ color: c.gris, lineHeight: 20 }}>Solo los abonos cambian tu saldo.</Text>
              ) : null}
              {boton(pago ? 'Confirmar abono' : 'Guardar registro', guardar, valido)}
            </>
          )}
          {boton('Cancelar', () => abrir(''), true, true)}
        </View>
      ) : !lista.length ? (
        <Text style={{ color: c.gris, textAlign: 'center', padding: 15 }}>
          {hist
            ? 'Sin registros finalizados'
            : cobrar
              ? 'Sin cobros pendientes'
              : 'Sin deudas registradas'}
        </Text>
      ) : (
        lista.map(({ x, falta }) => {
          const sinPagos = falta === x.monto
          return (
            <View key={x.id} style={{ ...tarjeta, gap: 10 }}>
              <View style={fila}>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={{ ...bold, fontSize: 17, color: c.tinta }}>{x.nombre}</Text>
                  <Text style={{ color: c.gris }}>Vence el {x.vence}</Text>
                </View>
                {!oculto && sinPagos && (
                  <>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Editar"
                      accessibilityHint={x.nombre}
                      onPress={() => abrir('editar', x)}
                      style={{ height: 48, width: 48, alignItems: 'center', justifyContent: 'center' }}
                    >
                      <Pencil size={19} color={c.verde} strokeWidth={1.6} />
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Eliminar"
                      accessibilityHint={x.nombre}
                      onPress={() => abrir('borrar', x)}
                      style={{ height: 48, width: 48, alignItems: 'center', justifyContent: 'center' }}
                    >
                      <Trash2 size={19} color={c.gris} strokeWidth={1.6} />
                    </Pressable>
                  </>
                )}
              </View>
              {!oculto && (
                <>
                  <Text style={{ ...bold, color: c.tinta }}>
                    {falta ? 'Pendiente ' + importeMoneda(falta) : 'Saldado'}
                    {sinPagos ? '' : ' · Total ' + importeMoneda(x.monto)}
                  </Text>
                  {!sinPagos &&
                    datos
                      .filter((m) => m.deudaId === x.id)
                      .map((m) => (
                        <Text key={m.id} style={{ color: c.gris }}>
                          {fechaTexto(m.mes, m.dia)} · {importeMoneda(m.monto)}
                        </Text>
                      ))}
                  {!sinPagos && (
                    <View style={{ backgroundColor: c.menta, borderRadius: 6, height: 6 }}>
                      <View
                        style={{
                          height: 6,
                          borderRadius: 6,
                          width: `${100 * (1 - falta / x.monto)}%`,
                          backgroundColor: c.verde,
                        }}
                      />
                    </View>
                  )}
                  {falta > 0 &&
                    boton(
                      cobrar ? 'Registrar cobro' : 'Registrar pago',
                      () => abrir('pago', x),
                      true,
                      true,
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
  children,
}: {
  c: Paleta
  plan: Presupuesto
  guardar: (v: Presupuesto) => void
  categorias: string[]
  children?: React.ReactNode
}) {
  const { leer, editar: valorEditable, ayuda, moneda, decimal } = useDinero()
  const { campo, boton } = controles(c, moneda, decimal)
  const [editar, set] = useState(false)
  const [meta, m] = useState(''),
    [ahorro, a] = useState('')
  const [limites, l] = useState(new Map<string, string>())
  if (!editar)
    return (
      <>
        {children}
        {boton(
          'Editar presupuesto',
          () => {
            m(plan.meta ? valorEditable(plan.meta) : '')
            a(valorEditable(plan.reserva))
            l(
              new Map(
                categorias.map((k) => [
                  k,
                  plan.limites.has(k) ? valorEditable(plan.limites.get(k)!) : '',
                ]),
              ),
            )
            set(true)
          },
          true,
          true,
        )}
      </>
    )
  const objetivo = meta.trim() ? leer(meta) : 0,
    reserva = /^(0|0[.,]0{1,2})$/.test(ahorro.trim()) ? 0 : leer(ahorro)
  const valores = new Map<string, number>()
  for (const [k, s] of limites) {
    if (s.trim()) valores.set(k, leer(s) ?? 0)
  }
  const metaValida = objetivo !== null && (objetivo > 0 || !reserva)
  const ok = metaValida && reserva !== null && ![...valores.values()].includes(0)
  return (
    <>
      {campo('Meta de ahorro', meta, m)}
      {campo('Ahorro reservado', ahorro, a)}
      <Text style={{ color: c.gris, lineHeight: 20 }}>
        La reserva reduce tu saldo disponible. Usa 0 para quitarla.
      </Text>
      {!!limites.size && <Text style={{ color: c.gris }}>Deja un límite vacío para quitarlo.</Text>}
      {[...limites].map(([k, s]) => campo('Límite · ' + k, s, (v) => l(new Map(limites).set(k, v))))}
      {!ok && (
        <Text style={{ color: c.gris }}>
          {!metaValida
            ? 'Indica una meta si vas a reservar dinero.'
            : reserva === null
              ? 'Revisa la reserva.'
              : 'Revisa el límite de ' + [...valores].find(([, v]) => !v)?.[0] + '.'}{' '}
          {ayuda}
        </Text>
      )}
      {boton(
        'Guardar presupuesto',
        () => {
          if (ok && objetivo !== null && reserva !== null) {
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
