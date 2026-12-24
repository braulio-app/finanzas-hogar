import { useState } from 'react'
import { View, Text, Pressable } from 'react-native'
import { Target, Plane, House, Car, Check, Tag, Repeat2 } from 'lucide-react-native'
import Svg, { Rect, Path } from 'react-native-svg'
import { pasteles, type Paleta } from './tema'
import {
  leerAhorro,
  mostrarAhorro,
  ocurrencia,
  fechaTexto,
  pesos,
  normalizar,
  type Moneda,
  type Movimiento,
} from './finanzas'
import { Ojo, controles } from './Gestion'
import { rubros } from './Editor'

type Base = { c: Paleta; oculto: boolean; privacidad: () => void }
const fila = { flexDirection: 'row', alignItems: 'center', gap: 10 } as const
const iconos = { Objetivo: Target, Viaje: Plane, Casa: House, Auto: Car }
export type Meta = {
  id: string
  nombre: string
  moneda: Moneda
  objetivo: number
  ahorro: number
  lugar: string
  icono: keyof typeof iconos
  color: string
}
function estilos(c: Paleta) {
  return {
    caja: {
      backgroundColor: c.hoja,
      borderColor: c.borde,
      borderWidth: 1,
      padding: 16,
      borderRadius: 20,
      gap: 12,
    },
    titulo: { fontFamily: 'Roboto_700Bold', fontSize: 18, color: c.tinta },
    nota: { fontFamily: 'Roboto_400Regular', fontSize: 15, lineHeight: 21, color: c.gris },
    ...controles(c),
  }
}
function Bandera({ moneda }: { moneda: Moneda }) {
  const chile = moneda === 'CLP'
  return (
    <Svg width={39} height={26} viewBox="0 0 39 26">
      <Rect width={39} height={26} fill="#fff" />
      {chile ? (
        <Rect width={39} height={13} y={13} fill="#D52B1E" />
      ) : (
        Array.from({ length: 7 }, (_, i) => (
          <Rect key={i} width={39} height={2} y={i * 4} fill="#BD2438" />
        ))
      )}
      <Rect width={chile ? 13 : 17} height={chile ? 13 : 14} fill="#243D82" />
      {chile ? (
        <Path d="M6.5 2L7.6 5.3H11L8.2 7.4L9.3 10.7L6.5 8.6L3.7 10.7L4.8 7.4L2 5.3H5.4Z" fill="white" />
      ) : (
        Array.from({ length: 50 }, (_, i) => (
          <Rect
            key={i}
            x={1 + (i % 11 < 6 ? i % 11 : (i % 11) - 5.5) * 2.8}
            y={0.8 + Math.floor(i / 11) * 2.9 + (i % 11 < 6 ? 0 : 1.45)}
            width={0.85}
            height={0.85}
            fill="#fff"
          />
        ))
      )}
    </Svg>
  )
}
const editable = (n: number, m: Moneda) =>
  m === 'CLP' ? String(n) : Math.floor(n / 100) + ',' + String(n % 100).padStart(2, '0')
export function Monedas(
  props: Base & { fondos: Record<Moneda, number>; guardar: (m: Moneda, n: number) => void },
) {
  const { c, oculto, fondos, guardar } = props
  const { titulo, caja, nota, campo, boton } = estilos(c)
  const [actual, elegir] = useState<Moneda>()
  const [texto, escribir] = useState('')
  const valor = actual ? leerAhorro(texto, actual) : null
  return (
    <>
      <View style={fila}>
        <Text style={{ ...nota, flex: 1 }}>
          Saldos manuales por moneda. No cambian el saldo de Inicio.
        </Text>
        <Ojo {...props} />
      </View>
      {(['CLP', 'USD'] as const).map((m) => (
        <View key={m} style={caja}>
          <View style={fila}>
            <Bandera moneda={m} />
            <Text style={{ ...titulo, flex: 1 }}>
              {m === 'CLP' ? 'Pesos chilenos' : 'Dólares de EE. UU.'}
            </Text>
            <Text style={nota}>{m}</Text>
          </View>
          <Text style={{ ...titulo, fontSize: 26 }}>
            {oculto ? '••••••' : mostrarAhorro(fondos[m], m)}
          </Text>
          {!oculto &&
            (actual === m ? (
              <>
                {campo('Ahorro en ' + m, texto, escribir, m === 'CLP' ? 'monto' : 'decimal')}
                {valor === null && (
                  <Text style={nota}>
                    {m === 'CLP'
                      ? 'Escribe pesos enteros.'
                      : 'Usa hasta dos decimales, sin separar miles.'}
                  </Text>
                )}
                {boton(
                  'Guardar saldo',
                  () => {
                    if (valor !== null) {
                      guardar(m, valor)
                      elegir(undefined)
                    }
                  },
                  valor !== null,
                )}
                {boton('Cancelar', () => elegir(undefined), true, true)}
              </>
            ) : (
              boton(
                'Actualizar ' + m,
                () => {
                  escribir(editable(fondos[m], m))
                  elegir(m)
                },
                true,
                true,
              )
            ))}
        </View>
      ))}
    </>
  )
}

type MetasProps = Base & { metas: Meta[]; guardar: (ms: Meta[]) => void; nuevoId: () => string }
export function Metas(props: MetasProps) {
  const { metas, guardar, nuevoId, c, oculto } = props
  const { titulo, caja, nota, boton } = estilos(c)
  const [editar, elegir] = useState<Meta | null>()
  if (editar !== undefined)
    return (
      <FormularioMeta
        c={c}
        meta={editar}
        cancelar={() => elegir(undefined)}
        quitar={() => {
          guardar(metas.filter((m) => m.id !== editar?.id))
          elegir(undefined)
        }}
        guardar={(v) => {
          guardar(
            editar
              ? metas.map((m) => (m.id === editar.id ? { ...v, id: m.id } : m))
              : [{ ...v, id: nuevoId() }, ...metas],
          )
          elegir(undefined)
        }}
      />
    )
  return (
    <>
      <View style={fila}>
        <View style={{ flex: 1 }}>{boton('Agregar meta', () => elegir(null))}</View>
        <Ojo {...props} />
      </View>
      {!metas.length && (
        <View style={{ ...caja, alignItems: 'center', paddingVertical: 32 }}>
          <Target color={c.verde} size={40} strokeWidth={1.5} />
          <Text style={titulo}>Tu primera meta</Text>
          <Text style={nota}>Elige un objetivo y registra tus avances.</Text>
        </View>
      )}
      {metas.map((m) => {
        const Icon = iconos[m.icono],
          progreso = Math.min(100, Math.floor((m.ahorro * 100) / m.objetivo))
        const importe = (n: number) => mostrarAhorro(n, m.moneda)
        return (
          <View key={m.id} style={caja}>
            <View style={fila}>
              <View style={{ backgroundColor: m.color, borderRadius: 16, padding: 12 }}>
                <Icon color="#142121" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={titulo}>{m.nombre}</Text>
                <Text style={nota}>{[m.moneda, m.lugar].filter(Boolean).join(' · ')}</Text>
              </View>
            </View>
            {oculto ? (
              <Text style={titulo}>••••••</Text>
            ) : (
              <>
                <Text style={titulo}>
                  {importe(m.ahorro)} de {importe(m.objetivo)}
                </Text>
                <View
                  style={{ backgroundColor: c.fondo, height: 10, borderRadius: 8, overflow: 'hidden' }}
                >
                  <View
                    style={{
                      backgroundColor: c.verde,
                      width: (progreso + '%') as `${number}%`,
                      height: 10,
                    }}
                  />
                </View>
                <Text style={{ ...titulo, fontSize: 15, color: c.verde }}>
                  {progreso === 100
                    ? 'Cumplida'
                    : progreso + ' % · Faltan ' + importe(m.objetivo - m.ahorro)}
                </Text>
                <Text style={nota}>
                  {progreso === 100
                    ? '¡Lo lograste!'
                    : progreso >= 75
                      ? 'Ya estás cerca. Sigue a tu ritmo.'
                      : progreso >= 50
                        ? '¡Ya llegaste a la mitad!'
                        : 'Cada aporte cuenta.'}
                </Text>
                {boton('Actualizar meta', () => elegir(m), true, true)}
              </>
            )}
          </View>
        )
      })}
      <Text style={nota}>Tus metas son de seguimiento. Para reservar dinero usa Presupuestos.</Text>
    </>
  )
}
function FormularioMeta({
  c,
  meta,
  guardar,
  cancelar,
  quitar,
}: {
  c: Paleta
  meta: Meta | null
  guardar: (m: Omit<Meta, 'id'>) => void
  cancelar: () => void
  quitar: () => void
}) {
  const { caja, campo, boton, titulo, nota } = estilos(c)
  const [nombre, nombrar] = useState(meta?.nombre ?? '')
  const [moneda, cambiar] = useState<Moneda>(meta?.moneda ?? 'CLP')
  const [total, fijar] = useState(meta ? editable(meta.objetivo, moneda) : '')
  const [tengo, anotar] = useState(meta ? editable(meta.ahorro, moneda) : '0')
  const [lugar, situar] = useState(meta?.lugar ?? '')
  const [icono, elegir] = useState<Meta['icono']>(meta?.icono ?? 'Objetivo')
  const [color, pintar] = useState(meta?.color ?? pasteles[0])
  const [borrar, confirmar] = useState(false)
  const objetivo = leerAhorro(total, moneda),
    ahorro = leerAhorro(tengo, moneda)
  const tipo = moneda === 'CLP' ? 'monto' : 'decimal'
  const chip = (activo: boolean) =>
    ({
      minWidth: 48,
      minHeight: 46,
      backgroundColor: activo ? c.menta : c.fondo,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: activo ? c.verde : c.borde,
      alignItems: 'center',
      justifyContent: 'center',
      padding: 8,
    }) as const
  return (
    <View style={caja}>
      <Text style={titulo}>{meta ? 'Actualizar meta' : 'Nueva meta'}</Text>
      {campo('Nombre de la meta', nombre, nombrar, 'texto')}
      <View style={fila}>
        {(['CLP', 'USD'] as const).map((m) => (
          <Pressable
            key={m}
            accessibilityRole="button"
            accessibilityState={{ selected: m === moneda }}
            onPress={() => {
              if (m !== moneda) {
                cambiar(m)
                fijar('')
                anotar('0')
              }
            }}
            style={{ ...fila, ...chip(m === moneda), flex: 1 }}
          >
            <Bandera moneda={m} />
            <Text style={nota}>{m}</Text>
          </Pressable>
        ))}
      </View>
      {campo('Total a ahorrar', total, fijar, tipo)}
      {campo('Ya tengo', tengo, anotar, tipo)}
      <Text style={nota}>
        {objetivo && ahorro !== null
          ? 'Faltan ' + mostrarAhorro(Math.max(0, objetivo - ahorro), moneda)
          : moneda === 'CLP'
            ? 'Usa pesos enteros.'
            : 'Hasta dos decimales, sin separar miles.'}
      </Text>
      {campo('Dónde ahorro (opcional)', lugar, situar, 'texto')}
      <View style={{ ...fila, flexWrap: 'wrap' }}>
        {['Banco', 'Efectivo', 'Billetera'].map((v) => (
          <Pressable
            key={v}
            accessibilityRole="button"
            onPress={() => situar(v)}
            style={chip(v === lugar)}
          >
            <Text style={nota}>{v}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={nota}>Ícono y color</Text>
      <View style={{ ...fila, flexWrap: 'wrap' }}>
        {(Object.keys(iconos) as Meta['icono'][]).map((k) => {
          const I = iconos[k]
          return (
            <Pressable
              key={k}
              accessibilityRole="button"
              accessibilityLabel={k}
              accessibilityState={{ selected: icono === k }}
              onPress={() => elegir(k)}
              style={{ ...chip(icono === k), backgroundColor: icono === k ? color : c.fondo }}
            >
              <I color={icono === k ? '#142121' : c.gris} />
            </Pressable>
          )
        })}
      </View>
      <View style={{ ...fila, flexWrap: 'wrap' }}>
        {['Turquesa', 'Rosa', 'Amarillo', 'Lila', 'Verde', 'Celeste'].map((n, i) => (
          <Pressable
            key={n}
            accessibilityRole="button"
            accessibilityLabel={n}
            accessibilityState={{ selected: color === pasteles[i] }}
            onPress={() => pintar(pasteles[i])}
            style={{ ...chip(false), backgroundColor: pasteles[i], borderRadius: 25 }}
          >
            {color === pasteles[i] && <Check color="#142121" />}
          </Pressable>
        ))}
      </View>
      {boton(
        'Guardar meta',
        () => {
          if (objetivo && ahorro !== null)
            guardar({
              nombre: nombre.trim(),
              moneda,
              objetivo,
              ahorro,
              lugar: lugar.trim(),
              icono,
              color,
            })
        },
        !!nombre.trim() && !!objetivo && ahorro !== null,
      )}
      {boton('Cancelar', cancelar, true, true)}
      {meta &&
        boton(
          borrar ? 'Sí, eliminar meta' : 'Eliminar meta',
          () => (borrar ? quitar() : confirmar(true)),
          true,
          false,
          borrar,
        )}
    </View>
  )
}

export function Categorias({
  c,
  extras,
  guardar,
}: {
  c: Paleta
  extras: string[]
  guardar: (xs: string[]) => void
}) {
  const { caja, nota, titulo, boton, campo } = estilos(c)
  const [texto, escribir] = useState('')
  const [quitar, elegir] = useState('')
  const nombre = texto.trim()
  const repetida = [...rubros.gasto, ...rubros.ingreso, ...extras, 'Automática'].some(
    (k) => normalizar(k) === normalizar(nombre),
  )
  return (
    <>
      <View style={caja}>
        {campo('Nueva categoría', texto, escribir, 'texto')}
        {!!nombre && (nombre.length > 24 || repetida) && (
          <Text style={nota}>{repetida ? 'Esa categoría ya existe.' : 'Usa hasta 24 caracteres.'}</Text>
        )}
        {boton(
          'Añadir categoría',
          () => {
            guardar([...extras, nombre])
            escribir('')
          },
          !!nombre && nombre.length <= 24 && !repetida,
        )}
        <Text style={nota}>Aparecerá al registrar gastos e ingresos.</Text>
      </View>
      {extras.map((k) => (
        <View style={caja} key={k}>
          <View style={fila}>
            <Tag color={c.verde} />
            <Text style={{ ...titulo, flex: 1 }}>{k}</Text>
            {boton('Quitar', () => elegir(k), true, true)}
          </View>
          {quitar === k && (
            <>
              <Text style={nota}>Se conserva en los movimientos anteriores.</Text>
              {boton(
                'Sí, quitar',
                () => {
                  guardar(extras.filter((x) => x !== k))
                  elegir('')
                },
                true,
                false,
                true,
              )}
              {boton('Cancelar', () => elegir(''), true, true)}
            </>
          )}
        </View>
      ))}
      {(['gasto', 'ingreso'] as const).map((tipo) => (
        <View style={caja} key={tipo}>
          <Text style={titulo}>{tipo === 'gasto' ? 'Gastos' : 'Ingresos'}</Text>
          <Text style={nota}>{rubros[tipo].join(' · ')}</Text>
        </View>
      ))}
    </>
  )
}

export function Recurrentes(
  props: Base & {
    plantillas: Movimiento[]
    datos: Movimiento[]
    mes: number
    nuevo: () => void
    registrar: (p: Movimiento) => void
    quitar: (p: Movimiento) => void
  },
) {
  const { c, oculto, plantillas, datos, mes, nuevo, registrar, quitar } = props
  const { caja, nota, titulo, boton } = estilos(c)
  const [accion, elegir] = useState('')
  return (
    <>
      <View style={fila}>
        <View style={{ flex: 1 }}>{boton('Nueva plantilla', nuevo)}</View>
        <Ojo {...props} />
      </View>
      <Text style={nota}>Confirma cada mes. Crear una plantilla no cambia tu saldo.</Text>
      {plantillas.map((p) => {
        const m = ocurrencia(p, mes)
        const hecho = m && datos.some((v) => v.id === m.id)
        const borrar = accion === 'quitar' + p.id
        const confirmar = accion === 'registrar' + p.id
        return (
          <View key={p.id} style={caja}>
            <View style={fila}>
              <Repeat2 color={c.verde} />
              <Text style={{ ...titulo, flex: 1 }}>{p.nombre}</Text>
            </View>
            <Text style={nota}>
              {p.tipo === 'gasto' ? 'Gasto' : 'Ingreso'} · {p.cuenta} ·{' '}
              {m ? fechaTexto(mes, m.dia) : 'Desde ' + fechaTexto(p.mes, p.dia)}
            </Text>
            <Text style={titulo}>{oculto ? '••••••' : pesos(p.monto)}</Text>
            {borrar ? (
              <>
                <Text style={nota}>Se conservan los movimientos registrados.</Text>
                {boton(
                  'Sí, quitar plantilla',
                  () => {
                    quitar(p)
                    elegir('')
                  },
                  true,
                  false,
                  true,
                )}
              </>
            ) : (
              <>
                {hecho ? (
                  <Text style={{ ...nota, color: c.verde }}>Registrado este mes</Text>
                ) : (
                  m &&
                  !oculto &&
                  boton(confirmar ? 'Confirmar registro' : 'Registrar este mes', () => {
                    if (confirmar) {
                      registrar(p)
                      elegir('')
                    } else elegir('registrar' + p.id)
                  })
                )}
                {!confirmar && boton('Quitar plantilla', () => elegir('quitar' + p.id), true, true)}
              </>
            )}
            {(borrar || confirmar) && boton('Cancelar', () => elegir(''), true, true)}
          </View>
        )
      })}
    </>
  )
}
