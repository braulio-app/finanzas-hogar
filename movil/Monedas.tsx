import { useState } from 'react'
import { View, Text, Pressable, TextInput } from 'react-native'
import Svg, { Rect, Path, Circle } from 'react-native-svg'
import { Check, ChevronDown, ArrowRightLeft, Star, Search, Globe2 } from 'lucide-react-native'
import type { Paleta } from './tema'
import { Ojo, controles } from './Gestion'
import { useDinero } from './Divisa'
import {
  comprobarFondos,
  principal,
  divisas,
  codigos,
  unidad,
  editable,
  mostrarAhorro,
  leerAhorro,
  fechaTexto,
  leerFecha,
  normalizar,
  hoyDemo,
  libroDe,
  posicion,
  apuntes,
  revisarCambios,
  type Libros,
  type Cambio,
  type Moneda,
} from './finanzas'
const fila = { flexDirection: 'row', alignItems: 'center', gap: 8 } as const
const fuerte = { fontFamily: 'Roboto_700Bold' }
function Bandera({ m, c }: { m: Moneda; c: Paleta }) {
  const fondo = <Rect width={36} height={24} fill="white" />
  const estrella = 'M0 -5L1.2 -1.5H5L2 0.8L3.1 4.2L0 2L-3.1 4.2L-2 0.8L-5 -1.5H-1.2Z'
  if (m === 'CUP')
    return (
      <Svg width={36} height={24}>
        {fondo}
        {[0, 1, 2].map((i) => (
          <Rect key={i} y={9.6 * i} width={36} height={4.8} fill="#174391" />
        ))}
        <Path d="M0 0L20.8 12L0 24Z" fill="#CB2136" />
        <Path d={estrella} fill="white" transform="translate(7 12) scale(.8)" />
      </Svg>
    )
  if (m === 'UYU')
    return (
      <Svg width={36} height={24}>
        {fondo}
        {[1, 3, 5, 7].map((i) => (
          <Rect key={i} y={(24 * i) / 9} width={36} height={24 / 9} fill="#1449A0" />
        ))}
        <Rect width={13.34} height={13.34} fill="white" />
        {Array.from({ length: 16 }, (_, i) => (
          <Path
            key={i}
            d="M6.2 4.1L6.7 1L7.2 4.1"
            fill="#BD7700"
            transform={'rotate(' + i * 22.5 + ' 6.7 6.7)'}
          />
        ))}
        <Circle cx={6.7} cy={6.7} r={3.1} fill="#F4BC19" />
      </Svg>
    )
  if (m === 'CLP')
    return (
      <Svg width={36} height={24}>
        {fondo}
        <Rect y={12} width={36} height={12} fill="#D52B1E" />
        <Rect width={12} height={12} fill="#243D82" />
        <Path d={estrella} transform="translate(6 6) scale(.75)" fill="white" />
      </Svg>
    )
  if (m === 'USD')
    return (
      <Svg width={36} height={24}>
        {fondo}
        {Array.from({ length: 7 }, (_, i) => (
          <Rect key={i} width={36} y={(48 * i) / 13} height={24 / 13} fill="#BD2438" />
        ))}
        <Rect width={16} height={13} fill="#243D82" />
        {Array.from({ length: 50 }, (_, i) => (
          <Circle
            key={i}
            cx={1.3 + (i % 11 < 6 ? i % 11 : (i % 11) - 5.5) * 2.6}
            cy={1 + Math.floor(i / 11) * 2.7 + (i % 11 < 6 ? 0 : 1.35)}
            r={0.44}
            fill="white"
          />
        ))}
      </Svg>
    )
  return (
    <View style={{ width: 36, alignItems: 'center' }}>
      <Globe2 color={c.verde} size={23} />
    </View>
  )
}
export function Selector({
  c,
  valor,
  cambiar,
  excepto,
  etiqueta = 'Elegir moneda',
}: {
  c: Paleta
  valor: Moneda
  cambiar: (m: Moneda) => void
  excepto?: Moneda
  etiqueta?: string
}) {
  const [abierto, abrir] = useState(false)
  const [texto, buscar] = useState('')
  const lista = codigos.filter(
    (k) => k !== excepto && normalizar(k + ' ' + divisas[k]).includes(normalizar(texto)),
  )
  return (
    <View style={{ gap: 6 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={etiqueta}
        accessibilityState={{ expanded: abierto }}
        onPress={() => {
          abrir(!abierto)
          buscar('')
        }}
        style={{
          ...fila,
          minHeight: 54,
          borderRadius: 15,
          backgroundColor: c.menta,
          paddingHorizontal: 12,
        }}
      >
        <Bandera m={valor} c={c} />
        <Text style={{ ...fuerte, color: c.verde }}>{valor}</Text>
        <Text style={{ color: c.tinta, flex: 1 }}>{divisas[valor]}</Text>
        <ChevronDown color={c.verde} size={17} />
      </Pressable>
      {abierto && (
        <>
          <View
            style={{
              ...fila,
              paddingHorizontal: 10,
              borderWidth: 1,
              borderColor: c.borde,
              borderRadius: 12,
            }}
          >
            <Search color={c.gris} size={18} />
            <TextInput
              style={{ color: c.tinta, minHeight: 48, flex: 1, fontSize: 16 }}
              placeholderTextColor={c.gris}
              placeholder="Buscar moneda o código"
              accessibilityLabel="Buscar moneda"
              onChangeText={buscar}
              value={texto}
            />
          </View>
          {!lista.length && <Text style={{ color: c.gris }}>Sin coincidencias</Text>}
          {lista.map((m) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={m}
              accessibilityState={{ selected: m === valor }}
              key={m}
              onPress={() => {
                cambiar(m)
                abrir(false)
                buscar('')
              }}
              style={{
                ...fila,
                paddingHorizontal: 9,
                minHeight: 46,
                borderBottomWidth: 1,
                borderColor: c.borde,
              }}
            >
              <Bandera m={m} c={c} />
              <Text style={{ ...fuerte, color: c.tinta }}>{m}</Text>
              <Text style={{ color: c.gris, flex: 1 }}>{divisas[m]}</Text>
              {m === valor && <Check size={18} color={c.verde} />}
            </Pressable>
          ))}
        </>
      )}
    </View>
  )
}
type Props = {
  c: Paleta
  oculto: boolean
  privacidad: () => void
  libros: Libros
  cambios: Cambio[]
  guardarCambios: (n: Cambio[]) => void
  usar: (m: Moneda) => void
  preferida: Moneda
  preferir: (m: Moneda) => Promise<void>
  nuevoId: () => string
  fondos: Partial<Record<Moneda, number>>
  guardar: (m: Moneda, n: number) => void
}
export function Monedas(p: Props) {
  const { c, libros, cambios, oculto, fondos } = p
  const { moneda } = useDinero()
  const [m, elegir] = useState(moneda)
  const [ocupado, esperar] = useState(false)
  const [fallo, avisar] = useState(false)
  async function marcar() {
    esperar(true)
    avisar(false)
    try {
      await p.preferir(m)
    } catch {
      avisar(true)
    } finally {
      esperar(false)
    }
  }
  const [texto, escribir] = useState('')
  const [modo, abrir] = useState('')
  const { boton, campo } = controles(c, m)
  const caja = {
    padding: 16,
    borderRadius: 20,
    backgroundColor: c.hoja,
    borderColor: c.borde,
    borderWidth: 1,
    gap: 12,
  }
  const nota = { color: c.gris, fontSize: 14, lineHeight: 20 }
  const titulo = { ...fuerte, color: c.tinta, fontSize: 17 }
  const saldo = posicion(libroDe(libros, m), hoyDemo.mes, 0, apuntes(cambios, m)).saldo
  const valor = leerAhorro(texto, m)
  const lista = cambios.filter((x) => x.desde === m || x.hacia === m)
  function cambiar(k: Moneda) {
    elegir(k)
    abrir('')
    escribir('')
  }
  return (
    <>
      <View style={caja}>
        <View style={fila}>
          <Text style={{ ...titulo, flex: 1 }}>Moneda de trabajo</Text>
          <Ojo
            {...p}
            privacidad={() => {
              abrir('')
              p.privacidad()
            }}
          />
        </View>
        <Selector valor={m} cambiar={cambiar} c={c} />
        <Text style={nota}>Saldo de las cuentas · {fechaTexto(hoyDemo.mes, hoyDemo.dia)}</Text>
        <Text style={{ ...titulo, fontSize: 24 }}>{oculto ? '••••••' : mostrarAhorro(saldo, m)}</Text>
        {m === p.preferida ? (
          <View style={fila}>
            <Star size={16} color={c.verde} />
            <Text style={nota}>Moneda principal</Text>
          </View>
        ) : (
          <>
            {boton(ocupado ? 'Guardando…' : 'Marcar como principal', marcar, !ocupado, true)}
            {boton('Volver a ' + p.preferida, () => p.usar(p.preferida), true, true)}
          </>
        )}
        {fallo && (
          <Text accessibilityRole="alert" style={nota}>
            No se guardó la preferencia.
          </Text>
        )}
        {boton('Usar ' + m, () => p.usar(m), !ocupado)}
        <Text style={nota}>Cada moneda conserva sus propias cuentas, movimientos y presupuestos.</Text>
      </View>
      {!oculto && (
        <View style={caja}>
          <View style={fila}>
            <ArrowRightLeft color={c.verde} size={20} />
            <Text style={titulo}>Cambio de moneda</Text>
          </View>
          {modo === 'cambio' ? (
            <CambioManual {...p} origen={m} cerrar={() => abrir('')} />
          ) : (
            boton('Registrar cambio', () => abrir('cambio'), true, true)
          )}
          {lista.map((v) => {
            const sin = cambios.filter((x) => x.id !== v.id)
            let posible = true
            try {
              revisarCambios(libros, sin)
              const l = libroDe(libros, v.hacia)
              comprobarFondos(l.cuentas, l.datos, l.traspasos, apuntes(sin, v.hacia), {
                cuenta: principal,
                desde: v,
              })
            } catch {
              posible = false
            }
            return (
              <View
                key={v.id}
                style={{ gap: 6, borderTopWidth: 1, borderColor: c.borde, paddingTop: 10 }}
              >
                <Text style={nota}>
                  {fechaTexto(v.mes, v.dia)} · {v.desde} → {v.hacia}
                </Text>
                <Text style={titulo}>
                  {mostrarAhorro(v.entregado, v.desde)} → {mostrarAhorro(v.recibido, v.hacia)}
                </Text>
                <Text style={nota}>{tasa(v)}</Text>
                {!posible ? (
                  <Text style={nota}>Ya usaste esos fondos. No se puede revertir.</Text>
                ) : modo === v.id ? (
                  <>
                    {boton(
                      'Sí, revertir ambas partes',
                      () => {
                        p.guardarCambios(sin)
                        abrir('')
                      },
                      true,
                      false,
                      true,
                    )}
                    {boton('Cancelar', () => abrir(''), true, true)}
                  </>
                ) : (
                  boton('Revertir cambio', () => abrir(v.id), true, true)
                )}
              </View>
            )
          })}
        </View>
      )}
      <View style={caja}>
        <Text style={titulo}>Ahorro externo · {m}</Text>
        <Text style={nota}>
          Solo dinero fuera de tus cuentas. Esta nota no se suma al saldo ni a tus metas.
        </Text>
        {modo === 'nota' && !oculto ? (
          <>
            {campo('Ahorro en ' + m, texto, escribir, unidad(m) === 1 ? 'monto' : 'decimal')}
            {boton(
              'Guardar saldo',
              () => {
                if (valor !== null) {
                  p.guardar(m, valor)
                  abrir('')
                }
              },
              valor !== null,
            )}
            {boton('Cancelar', () => abrir(''), true, true)}
          </>
        ) : (
          <>
            <Text style={titulo}>{oculto ? '••••••' : mostrarAhorro(fondos[m] ?? 0, m)}</Text>
            {!oculto &&
              boton(
                'Actualizar ' + m,
                () => {
                  escribir(editable(fondos[m] ?? 0, m))
                  abrir('nota')
                },
                true,
                true,
              )}
          </>
        )}
      </View>
    </>
  )
}
function tasa(v: Omit<Cambio, 'id'>) {
  const r = (v.recibido * unidad(v.desde)) / (v.entregado * unidad(v.hacia))
  return '1 ' + v.desde + ' ≈ ' + Number(r.toPrecision(7)).toString().replace('.', ',') + ' ' + v.hacia
}
function CambioManual(p: Props & { origen: Moneda; cerrar: () => void }) {
  const { c, origen: desde, libros, cambios } = p
  const [hacia, destino] = useState<Moneda>(desde === 'USD' ? 'CLP' : 'USD')
  const [a, sale] = useState(''),
    [b, entra] = useState('')
  const [fecha, editar] = useState(fechaTexto(hoyDemo.mes, hoyDemo.dia))
  const [confirmar, revisar] = useState(false)
  const { boton, campo } = controles(c)
  const entregado = leerAhorro(a, desde),
    recibido = leerAhorro(b, hacia),
    f = leerFecha(fecha)
  const candidato = entregado && recibido && f ? { desde, hacia, entregado, recibido, ...f } : null
  let error = ''
  if (candidato) {
    try {
      revisarCambios(libros, [{ ...candidato, id: 'prueba' }, ...cambios])
    } catch {
      error = 'El cambio dejaría una transferencia sin fondos.'
    }
  } else if (!f || (a && !entregado) || (b && !recibido)) error = 'Revisa los importes y la fecha.'
  const nota = { color: c.gris, lineHeight: 20 }
  return (
    <>
      <Text style={nota}>
        Entre cuentas Principal. Introduce los importes reales del cambio. La app solo registra la
        operación.
      </Text>
      {confirmar && candidato ? (
        <>
          <Text style={{ ...fuerte, color: c.tinta }}>
            {fecha} · {mostrarAhorro(candidato.entregado, desde)} →{' '}
            {mostrarAhorro(candidato.recibido, hacia)}
          </Text>
          <Text style={nota}>{tasa(candidato)}</Text>
          {boton(
            'Confirmar cambio',
            () => {
              p.guardarCambios([{ ...candidato, id: p.nuevoId() }, ...cambios])
              p.cerrar()
            },
            !error,
          )}
          {boton('Editar', () => revisar(false), true, true)}
        </>
      ) : (
        <>
          {campo('Entrego en ' + desde, a, sale, unidad(desde) === 1 ? 'monto' : 'decimal')}
          <Selector
            c={c}
            valor={hacia}
            cambiar={(v) => {
              destino(v)
              entra('')
            }}
            excepto={desde}
            etiqueta="Moneda de destino"
          />
          {campo('Recibo en ' + hacia, b, entra, unidad(hacia) === 1 ? 'monto' : 'decimal')}
          {campo('Fecha del cambio', fecha, editar, 'fecha')}
          {!!error && (
            <Text accessibilityRole="alert" style={nota}>
              {error}
            </Text>
          )}
          {boton('Revisar cambio', () => revisar(true), !!candidato && !error)}
        </>
      )}
      {boton('Cancelar', p.cerrar, true, true)}
    </>
  )
}
