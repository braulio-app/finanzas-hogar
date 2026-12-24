import { useDinero } from './Divisa'
import { Pressable, Text, View, useWindowDimensions } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import Svg, {
  Defs,
  Path,
  Circle,
  Ellipse,
  G,
  LinearGradient as Tinta,
  RadialGradient,
  Stop,
} from 'react-native-svg'
import {
  ArrowDownLeft,
  ArrowUpRight,
  ChevronRight,
  ChevronDown,
  Eye,
  EyeOff,
  CalendarClock,
  PiggyBank,
} from 'lucide-react-native'
import { Dinero } from './Apertura'
import {
  vencido,
  hoyDemo,
  periodo,
  limiteDestacado,
  type Movimiento,
  type Presupuesto,
} from './finanzas'
import type { Paleta } from './tema'

const fila = { flexDirection: 'row', alignItems: 'center' } as const
const medio = { fontFamily: 'Roboto_500Medium' }
const fuerte = { fontFamily: 'Roboto_700Bold' }
const centro = { alignItems: 'center', justifyContent: 'center' } as const

// Ilustración vectorial a dos tintas. La moneda comparte el eje de la fachada.
export function Casa({ azul, completa = false }: { azul: boolean; completa?: boolean }) {
  const luz = azul ? '#D5F4FF' : '#E8FFC0',
    medio = azul ? '#7FC3FF' : '#A8EE65',
    sombra = azul ? '#295BA3' : '#268151',
    fondo = azul ? '#142F64' : '#0B4A3B'
  const tintas = [
    ['tejado', luz, medio],
    ['pared', azul ? '#F1FAFF' : '#FAFFE9', azul ? '#ABDBFF' : '#BCF18C'],
    ['lateral', medio, sombra],
    ['canto', sombra, fondo],
    ['oro', '#FFF7BF', '#F6AC31'],
    ['base', medio, fondo],
  ]
  return (
    <Svg width="100%" height="100%" viewBox={completa ? '-4 -23 212 212' : '0 0 190 158'} fill="none">
      <Defs>
        {tintas.map(([id, a, b]) => (
          <Tinta id={id} key={id} x1="0%" y1="0%" x2="40%" y2="100%">
            <Stop offset="0" stopColor={a} />
            <Stop offset="1" stopColor={b} />
          </Tinta>
        ))}
        <RadialGradient id="aura" cx="50%" cy="50%" rx="50%" ry="50%">
          <Stop offset="0" stopColor={medio} stopOpacity={0.5} />
          <Stop offset="1" stopColor={medio} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={102} cy={82} r={100} fill="url(#aura)" />
      <Circle cx={103} cy={84} r={68} stroke={luz} opacity={0.15} />
      <Circle cx={103} cy={84} r={82} stroke={luz} opacity={0.12} />
      <Ellipse cx={99} cy={132} rx={80} ry={10} fill={fondo} opacity={0.48} />
      <Path d="M14 126L107 108L178 124L86 146Z" fill="url(#base)" opacity={0.65} />
      <G strokeLinejoin="round">
        <Path d="M120 74L159 63V118L120 130Z" fill="url(#lateral)" />
        <Path d="M48 121V73L83 36L122 76V131Z" fill="url(#pared)" />
        <Path d="M48 80L83 44L122 87L159 74V61L83 29L48 67Z" fill={fondo} opacity={0.28} />
        <Path d="M34 76L81 24L126 18L170 64L169 70L126 82L84 38L42 83L34 82Z" fill="url(#canto)" />
        <Path d="M81 24L126 18L170 64L126 75Z" fill="url(#tejado)" stroke={luz} strokeWidth={1.4} />
        <Path d="M34 76L81 24L126 75L126 82L82 34L40 81Z" fill={medio} stroke={luz} strokeWidth={1.6} />
        <Path d="M126 75L170 64V70L126 82Z" fill="url(#lateral)" />
        <Path d="M132 88L151 83V105L132 110Z" fill={fondo} opacity={0.72} />
        <Path d="M141.5 85V108M132 99L151 94" stroke={medio} strokeWidth={2.5} />
        <Path d="M47 120L122 130L160 117V123L122 136L47 126Z" fill={fondo} opacity={0.7} />
        <G transform="translate(84 91) rotate(-6)">
          <Ellipse cy={3} rx={24} ry={25} fill="#915023" opacity={0.45} />
          <Ellipse rx={24} ry={25} fill="url(#oro)" stroke="#FFF4AF" strokeWidth={2} />
          <Ellipse rx={19.5} ry={20} stroke="#D88720" strokeWidth={1.6} />
          <Path
            d="M6 -9C0 -13 -8 -10 -7 -5C-7 1 7 -1 7 5C7 10 0 12 -7 9M0 -14V14"
            stroke="#955619"
            strokeWidth={3.3}
            strokeLinecap="round"
          />
        </G>
        {[
          [24, 107, 9],
          [36, 101, 13],
          [46, 117, 10],
          [160, 104, 11],
          [171, 114, 8],
        ].map(([x, y, r]) => (
          <G key={x}>
            <Ellipse cx={x} cy={y} rx={r} ry={r * 1.55} fill="url(#lateral)" />
            <Path
              d={'M' + x + ' ' + y + 'v' + r * 1.95}
              stroke={fondo}
              strokeWidth={2}
              strokeLinecap="round"
            />
          </G>
        ))}
      </G>
      {[
        [31, 48, 5],
        [153, 20, 6],
        [176, 83, 4],
        [52, 18, 2],
      ].map(([x, y, r]) => (
        <Path
          key={x}
          transform={'translate(' + x + ' ' + y + ') scale(' + r + ')'}
          d="M0 -1Q.1 -.1 1 0Q.1 .1 0 1Q-.1 .1 -1 0Q-.1 -.1 0 -1"
          fill={luz}
        />
      ))}
    </Svg>
  )
}
type Base = { c: Paleta; oculto: boolean }
type SaldoProps = Base & {
  mes: number
  disponible: number
  ingresos: number
  gastos: number
  apertura: number
  reducido: boolean | null
  desglose: boolean
  alternar: () => void
  privacidad: () => void
  ver: (tipo: Movimiento['tipo']) => void
}
export function Saldo({
  c,
  disponible,
  mes,
  ingresos,
  gastos,
  apertura,
  oculto,
  reducido,
  desglose,
  alternar,
  privacidad,
  ver,
}: SaldoProps) {
  const { importe: importeMoneda } = useDinero()
  const { width, fontScale } = useWindowDimensions()
  const w = Math.min(505, width),
    peque = w < 360,
    p = peque ? 15 : 20
  const monto = (n: number) => <Dinero key={apertura} valor={n} oculto={oculto} reducido={reducido} />
  const tam = (n: number, ancho: number, max: number) =>
    Math.min(max, Math.floor(ancho / ((oculto ? 6 : importeMoneda(n).length) * 0.55 * fontScale)))
  const grande = fontScale > 1.25
  return (
    <LinearGradient
      colors={c.degradado}
      start={{ x: 0, y: 0.4 }}
      end={{ x: 1, y: 0 }}
      style={{ borderRadius: 26, overflow: 'hidden', boxShadow: '0 7px 15px rgba(8,50,40,.15)' }}
    >
      <View style={{ paddingHorizontal: p, paddingTop: 9, paddingBottom: 6 }}>
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            width: grande ? '29%' : '42%',
            height: '100%',
            right: 0,
            top: 0,
          }}
        >
          <Casa azul={c.azul} />
        </View>
        <View style={{ ...fila, maxWidth: grande ? '77%' : '66%' }}>
          <Text style={{ ...medio, color: '#EEFFF9', fontSize: peque ? 15 : 16, flexShrink: 1 }}>
            {mes > hoyDemo.mes ? 'Saldo proyectado' : 'Saldo disponible'}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={oculto ? 'Mostrar montos' : 'Ocultar montos'}
            onPress={privacidad}
            style={{ ...centro, width: 42, height: 44 }}
          >
            {oculto ? (
              <EyeOff size={20} color="white" />
            ) : (
              <Eye size={20} strokeWidth={1.7} color="white" />
            )}
          </Pressable>
        </View>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={{
            ...fuerte,
            color: 'white',
            letterSpacing: -1.3,
            marginTop: -4,
            fontSize: tam(disponible, w * 0.51, 46),
            fontVariant: ['tabular-nums'],
            maxWidth: grande ? '76%' : '62%',
          }}
        >
          {monto(disponible)}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: desglose }}
          onPress={alternar}
          style={{ ...fila, alignSelf: 'flex-start', minHeight: 44, gap: 5 }}
        >
          <Text style={{ ...medio, fontSize: 14, color: c.azul ? '#C4E5FF' : '#C5F6B1' }}>
            {desglose ? 'Ocultar desglose' : 'Ver desglose'}
          </Text>
          <ChevronDown
            size={16}
            color={c.azul ? '#C4E5FF' : '#C5F6B1'}
            style={{ transform: [{ rotate: desglose ? '180deg' : '0deg' }] }}
          />
        </Pressable>
      </View>
      <View
        style={{
          ...fila,
          backgroundColor: '#001B213D',
          paddingVertical: 15,
          borderTopWidth: 1,
          borderColor: '#FFFFFF22',
        }}
      >
        {(
          [
            ['Ingresos', ingresos, ArrowDownLeft, '#86F1BC'],
            ['Gastos', gastos, ArrowUpRight, '#FFB7AE'],
          ] as const
        ).map(([label, n, Icon, tinta], i) => (
          <Pressable
            key={label}
            accessibilityRole="button"
            accessibilityLabel={'Ver ' + label.toLowerCase()}
            onPress={() => ver(i ? 'gasto' : 'ingreso')}
            style={{
              flex: 1,
              borderLeftWidth: i,
              borderColor: '#FFFFFF35',
              paddingLeft: p,
              paddingRight: 6,
              gap: 4,
            }}
          >
            <View style={{ ...fila, gap: 6 }}>
              <View
                style={{
                  ...centro,
                  backgroundColor: tinta + '22',
                  width: 22,
                  height: 22,
                  borderRadius: 14,
                }}
              >
                <Icon size={16} strokeWidth={2.2} color={tinta} />
              </View>
              <Text style={{ ...medio, fontSize: 14, color: '#F1FAF9' }}>{label}</Text>
              <ChevronRight color="#C1DAD7" size={14} />
            </View>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={{
                ...fuerte,
                color: 'white',
                fontSize: tam(n, (w - 32) / 2 - p - 8, peque ? 19 : 22),
                letterSpacing: -0.45,
              }}
            >
              {monto(n)}
            </Text>
          </Pressable>
        ))}
      </View>
    </LinearGradient>
  )
}

export function ResumenInicio({
  c,
  oculto,
  pago,
  plan,
  lista,
  navegar,
}: Base & { pago?: Movimiento; plan: Presupuesto; lista: Movimiento[]; navegar: (s: string) => void }) {
  const { importe: importeMoneda } = useDinero()
  const { width, fontScale } = useWindowDimensions()
  const limite = oculto ? null : limiteDestacado(plan, lista)
  const alerta = limite && limite.resta < 0
  const compacto = width < 360
  const items = [
    {
      nombre: pago && vencido(pago) ? 'Pago vencido' : 'Próximo pago',
      icono: CalendarClock,
      ruta: 'Recordatorios',
      texto: pago
        ? pago.nombre + ' · ' + pago.dia + ' ' + periodo(pago.mes).nombre.slice(0, 3).toLowerCase()
        : 'Sin pagos pendientes',
      valor: pago ? importeMoneda(pago.monto) : 'Al día',
      color: c.dark ? '#FFD28C' : '#A25705',
      fondo: c.dark ? '#422F1D' : '#FFF1DB',
    },
    {
      nombre: 'Presupuesto',
      icono: PiggyBank,
      ruta: 'Presupuestos',
      texto: limite ? limite.nombre : 'Límites del mes',
      valor: limite ? importeMoneda(Math.abs(limite.resta)) : 'Fijar límites',
      color: alerta ? (c.dark ? '#FFB8B6' : '#A93238') : c.verde,
      fondo: alerta ? (c.dark ? '#4C2024' : '#FFE8E5') : c.menta,
    },
  ]
  return (
    <View style={{ flexDirection: fontScale > 1.18 ? 'column' : 'row', gap: 10 }}>
      {items.map(({ nombre, icono: Icon, ruta, texto, valor, color, fondo }, i) => (
        <Pressable
          key={nombre}
          accessibilityRole="button"
          onPress={() => navegar(ruta)}
          style={({ pressed }) => ({
            flexGrow: 1,
            flexBasis: fontScale > 1.18 ? 'auto' : 0,
            borderRadius: 20,
            padding: compacto ? 10 : 13,
            gap: 6,
            borderWidth: 1,
            borderColor: c.borde,
            backgroundColor: pressed ? c.menta : c.hoja,
            boxShadow: '0px 3px 8px rgba(10,51,32,.035)',
          })}
        >
          <View style={{ ...fila, gap: compacto ? 5 : 6 }}>
            <View
              style={{
                ...centro,
                backgroundColor: fondo,
                width: compacto ? 25 : 30,
                height: compacto ? 25 : 30,
                borderRadius: 10,
              }}
            >
              <Icon color={color} size={compacto ? 16 : 19} strokeWidth={1.8} />
            </View>
            <Text style={{ ...medio, flex: 1, color: c.tinta, fontSize: compacto ? 12 : 13.5 }}>
              {nombre}
            </Text>
            {width >= 410 && <ChevronRight size={14} color={c.gris} />}
          </View>
          <Text
            style={{
              ...fuerte,
              fontSize: !oculto && valor.length > 9 ? (compacto ? 15 : 17) : compacto ? 19 : 22,
              letterSpacing: -0.55,
              color: alerta && i ? color : c.tinta,
            }}
          >
            {!oculto && i === 1 && limite && (
              <Text style={{ ...medio, fontSize: compacto ? 12 : 13, letterSpacing: 0 }}>
                {alerta ? 'Exceso ' : limite.resta === 1 ? 'Queda ' : 'Quedan '}
              </Text>
            )}
            {oculto ? '••••••' : valor}
          </Text>
          <Text style={{ ...medio, fontSize: compacto ? 12 : 13, color: c.gris }}>{texto}</Text>
        </Pressable>
      ))}
    </View>
  )
}
