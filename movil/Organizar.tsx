import { useState } from 'react'
import { View, Text, Pressable } from 'react-native'
import { Target, Check, Tag, Repeat2 } from 'lucide-react-native'
import { iconos } from './Iconos'
import { Selector } from './Monedas'
import { useDinero } from './Divisa'
import { pasteles, type Paleta } from './tema'
import {
  leerAhorro,
  mostrarAhorro,
  ocurrencia,
  fechaTexto,
  unidad,
  editable,
  normalizar,
  type Moneda,
  type Movimiento,
} from './finanzas'
import { Ojo, controles } from './Gestion'
import { rubros } from './Editor'

type Base = { c: Paleta; oculto: boolean; privacidad: () => void }
const fila = { flexDirection: 'row', alignItems: 'center', gap: 10 } as const
const colores = [
  ...pasteles,
  '#B5E4FE',
  '#C2A3CD',
  '#EEC9E8',
  '#FCEDDA',
  '#F8D4E2',
  '#E6F3F9',
  '#C5D7CB',
  '#CFE2E8',
  '#D0D2DF',
  '#BBBABF',
  '#F2D1CC',
  '#EDDBDB',
  '#78E9B4',
  '#FBAF80',
  '#A3BBFD',
  '#EEE193',
  '#F89BB1',
  '#A5CEC4',
]
const nombres = [
  'Turquesa',
  'Rosa',
  'Amarillo',
  'Lila',
  'Verde',
  'Celeste',
  'Coral',
  'Malva',
  'Melocotón',
  'Agua',
  'Salmón',
  'Lavanda',
  'Cielo',
  'Orquídea',
  'Algodón',
  'Crema',
  'Pétalo',
  'Hielo',
  'Salvia',
  'Niebla',
  'Perla',
  'Gris',
  'Arcilla',
  'Arena',
  'Menta',
  'Naranja',
  'Azul',
  'Limón',
  'Frambuesa',
  'Eucalipto',
]
export type Meta = {
  id: string
  nombre: string
  moneda: Moneda
  objetivo: number
  ahorro: number
  lugar: string
  icono: keyof typeof iconos
  color: string
  historial: number[]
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
type MetasProps = Base & { metas: Meta[]; guardar: (ms: Meta[]) => void; nuevoId: () => string }
export function Metas(props: MetasProps) {
  const { metas, guardar, nuevoId, c, oculto } = props
  const { titulo, caja, nota, boton } = estilos(c)
  const [editar, elegir] = useState<Meta | null>()
  const [detalle, mostrar] = useState('')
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
                {!!m.historial.length &&
                  boton(
                    detalle === m.id ? 'Cerrar historial' : 'Historial de aportes',
                    () => mostrar(detalle === m.id ? '' : m.id),
                    true,
                    true,
                  )}
                {detalle === m.id &&
                  m.historial.map((n, i) => (
                    <Text key={i} style={nota}>
                      {n > 0 ? 'Aporte' : 'Retiro'} · {importe(Math.abs(n))}
                    </Text>
                  ))}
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
  const { caja, boton, titulo, nota } = estilos(c)
  const [nombre, nombrar] = useState(meta?.nombre ?? '')
  const { moneda: activa } = useDinero()
  const [moneda, cambiar] = useState<Moneda>(meta?.moneda ?? activa)
  const [mas, verMas] = useState(false)
  const [tonos, verTonos] = useState(false)
  const { campo } = controles(c, moneda)
  const [total, fijar] = useState(meta ? editable(meta.objetivo, moneda) : '')
  const [tengo, anotar] = useState(meta ? editable(meta.ahorro, moneda) : '0')
  const [lugar, situar] = useState(meta?.lugar ?? '')
  const [icono, elegir] = useState<Meta['icono']>(meta?.icono ?? 'Objetivo')
  const [color, pintar] = useState(meta?.color ?? pasteles[0])
  const [borrar, confirmar] = useState(false)
  const objetivo = leerAhorro(total, moneda),
    ahorro = leerAhorro(tengo, moneda)
  const tipo = unidad(moneda) === 1 ? 'monto' : 'decimal'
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
      {meta ? (
        <Text style={nota}>{moneda} · Importe de la meta</Text>
      ) : (
        <Selector
          c={c}
          valor={moneda}
          cambiar={(m) => {
            if (m !== moneda) {
              cambiar(m)
              fijar('')
              anotar('0')
            }
          }}
        />
      )}
      {campo('Total a ahorrar', total, fijar, tipo)}
      {campo('Ya tengo', tengo, anotar, tipo)}
      <Text style={nota}>
        {objetivo && ahorro !== null
          ? 'Faltan ' + mostrarAhorro(Math.max(0, objetivo - ahorro), moneda)
          : unidad(moneda) === 1
            ? 'Usa importes enteros.'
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
        {(Object.keys(iconos) as Meta['icono'][])
          .filter((k, i) => mas || i < 4 || k === icono)
          .map((k) => {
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
      {boton(mas ? 'Mostrar menos' : 'Ver 80 íconos', () => verMas(!mas), true, true)}
      <View style={{ ...fila, flexWrap: 'wrap' }}>
        {nombres.map(
          (n, i) =>
            (tonos || i < 6 || colores[i] === color) && (
              <Pressable
                key={n}
                accessibilityRole="button"
                accessibilityLabel={n}
                accessibilityState={{ selected: color === colores[i] }}
                onPress={() => pintar(colores[i])}
                style={{ ...chip(false), backgroundColor: colores[i], borderRadius: 25 }}
              >
                {color === colores[i] && <Check color="#142121" />}
              </Pressable>
            ),
        )}
      </View>
      {boton(tonos ? 'Ocultar colores' : 'Ver 30 colores', () => verTonos(!tonos), true, true)}
      {boton(
        'Guardar meta',
        () => {
          if (objetivo && ahorro !== null)
            guardar({
              nombre: nombre.trim(),
              moneda,
              objetivo,
              ahorro,
              historial:
                ahorro === (meta?.ahorro ?? 0)
                  ? (meta?.historial ?? [])
                  : [ahorro - (meta?.ahorro ?? 0), ...(meta?.historial ?? [])],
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
  const { importe } = useDinero()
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
            <Text style={titulo}>{oculto ? '••••••' : importe(p.monto)}</Text>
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
