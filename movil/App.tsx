import React, { useEffect, useRef, useState } from 'react'
import {
  BackHandler,
  Image,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  useColorScheme,
  useWindowDimensions,
  type TextStyle,
} from 'react-native'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'
import { StatusBar } from 'expo-status-bar'
import { useFonts } from 'expo-font'
import { Roboto_400Regular } from '@expo-google-fonts/roboto/400Regular'
import { Roboto_500Medium } from '@expo-google-fonts/roboto/500Medium'
import { Roboto_600SemiBold } from '@expo-google-fonts/roboto/600SemiBold'
import { Roboto_700Bold } from '@expo-google-fonts/roboto/700Bold'
import { Roboto_800ExtraBold } from '@expo-google-fonts/roboto/800ExtraBold'
import Svg, { Path } from 'react-native-svg'
import {
  Menu,
  Search,
  Trash2,
  Pencil,
  Zap,
  Wifi,
  PiggyBank,
  Crown,
  ScanLine,
  Users,
  ChevronDown,
  Sparkles,
  ChartPie,
  Bell,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  ArrowDown,
  ArrowUpRight,
  CalendarDays,
  Calendar,
  ShoppingBasket,
  Bus,
  BriefcaseBusiness,
  House,
  ArrowLeftRight,
  Plus,
  ChartNoAxesColumn,
  X,
  Database,
  Landmark,
  BookOpen,
  SlidersHorizontal,
  ChartColumn,
  Tag,
  Sun,
  ShieldCheck,
  CloudUpload,
  UserRound,
  LogOut,
  Check,
  Wallet,
  type LucideIcon,
} from 'lucide-react-native'
import { Dinero, Saludo, useApertura } from './Apertura'
import { Informes } from './Informes'
import { abonar, planInicial, type Deuda, type Presupuesto } from './finanzas'
import { Deudas } from './Gestion'
import { Plan, Seccion, secciones } from './Secciones'
import { Calendario } from './Calendario'
import { Editor } from './Editor'
import {
  guardarMovimiento,
  eliminarMovimiento,
  fechaTexto,
  demo,
  periodo,
  pesos,
  resumen,
  type Movimiento,
} from './finanzas'

const logo = require('./assets/logo.png')
const claro = {
  fondo: '#F5F8F6',
  hoja: '#FFFFFF',
  tinta: '#081B17',
  verde: '#064B39',
  gris: '#535F5D',
  borde: '#E0E9E5',
  menta: '#DAF2E7',
  sombra: '#1C4639',
}
const oscuro = {
  fondo: '#101B18',
  hoja: '#182D26',
  tinta: '#FAFFFC',
  verde: '#9AEBBD',
  gris: '#C0D3CB',
  borde: '#28463B',
  menta: '#20523F',
  sombra: '#000000',
}
const grupos: [string, [string, LucideIcon][]][] = [
  [
    '',
    [
      ['Inicio', House],
      ['Mis ingresos y gastos', ArrowLeftRight],
      ['Mis cuentas', Wallet],
      ['Calendario', CalendarDays],
      ['Planificación', Calendar],
      ['Deudas y préstamos', Landmark],
      ['Escáner inteligente', ScanLine],
      ['Informes', ChartNoAxesColumn],
    ],
  ],
  [
    'Preferencias',
    [
      ['Mi hogar', Users],
      ['Configuración', SlidersHorizontal],
      ['Ayuda', BookOpen],
      ['Mi cuenta', UserRound],
      ['Cerrar sesión', LogOut],
    ],
  ],
]
const ajustes: [string, LucideIcon][] = [
  ['Categorías', Tag],
  ['Recordatorios', Bell],
  ['Apariencia', Sun],
  ['Seguridad y privacidad', ShieldCheck],
  ['Copias de seguridad', CloudUpload],
]
const rutas: Record<string, string> = {
  'Mis ingresos y gastos': 'Movimientos',
  Planificación: 'Planificar',
  Informes: 'Análisis',
  Ayuda: 'Ayuda y aprendizaje',
}
const tabs: [string, LucideIcon][] = [
  ['Inicio', House],
  ['Movimientos', ArrowLeftRight],
  ['Registrar', Plus],
  ['Planificar', Calendar],
  ['Análisis', ChartColumn],
]
const tipos: Record<string, [LucideIcon, string, string]> = {
  'Trabajo extra': [BriefcaseBusiness, '#D5F9E9', '#064B39'],
  Luz: [Zap, '#FFF2C4', '#754900'],
  Internet: [Wifi, '#EAE3FF', '#4C3D90'],
  Supermercado: [ShoppingBasket, '#FFF1C9', '#18271F'],
  Transporte: [Bus, '#D5F9E9', '#064B39'],
  Sueldo: [BriefcaseBusiness, '#D4F8E6', '#064B39'],
  Arriendo: [House, '#E5F1FF', '#16405B'],
}
const fila = { flexDirection: 'row', alignItems: 'center' } as const
const centro = { alignItems: 'center', justifyContent: 'center' } as const
const familias = {
  400: 'Roboto_400Regular',
  500: 'Roboto_500Medium',
  600: 'Roboto_600SemiBold',
  700: 'Roboto_700Bold',
  800: 'Roboto_800ExtraBold',
}
const opciones = ['Sistema', 'Claro', 'Oscuro'] as const
const programa = [
  'Calendario',
  'Mis cuentas',
  'Deudas y préstamos',
  'Categorías',
  'Recordatorios',
  'Planificar',
  'Análisis',
  'Movimientos',
  'Inicio',
]

function Casa() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 140 110" fill="none">
      <Path
        d="M1 98 Q49 70 97 88 T144 107 M38 39 L82 3 L134 45 M48 32 V81 M123 36 V98 M109 22 V11 H120 V32 M70 81 V49 H96 V87 M70 65 H96 M83 50 V84"
        stroke="#89D6B5"
        strokeWidth={2.0}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={0.7}
      />
    </Svg>
  )
}

function Hogar() {
  const { width, height, fontScale } = useWindowDimensions()
  const [modo, tema] = useState<(typeof opciones)[number]>('Sistema')
  const sistema = useColorScheme()
  const dark = modo === 'Sistema' ? sistema === 'dark' : modo === 'Oscuro'
  const c = dark ? oscuro : claro
  const { apertura, reducido } = useApertura()
  const [menu, mostrarMenu] = useState(false)
  const [pagina, ir] = useState('Inicio')
  const [config, verConfig] = useState(false)
  const [dia, elegirDia] = useState(18)
  const [filtro, filtrar] = useState('')
  const [busqueda, buscar] = useState('')
  const [tipoLista, verTipo] = useState('')
  const [modal, abrir] = useState('')
  const [oculto, ocultar] = useState(false)
  const [mes, elegir] = useState(1)
  function cambiarMes(n: number) {
    elegir(n)
    elegirDia(Math.min(dia, periodo(n).dias))
    filtrar('')
  }
  const [datos, cambiar] = useState(demo)
  const [desglose, desplegar] = useState(false)
  const [detalle, seleccionar] = useState<Movimiento>()
  const [cerrada, cerrar] = useState(false)
  const id = useRef(5)
  const s = Math.min(1.17, Math.max(0.82, Math.min(width, 505) / 390))
  const u = (n: number) => Math.round(n * s)
  const t = (n: number, p: keyof typeof familias = 400, color = c.tinta): TextStyle => ({
    fontSize: u(n),
    fontFamily: familias[p],
    color,
    letterSpacing: n > 24 ? -0.9 : -0.2,
  })
  const caja = {
    borderRadius: u(19),
    backgroundColor: c.hoja,
    borderWidth: 1,
    borderColor: c.borde,
    boxShadow: '0px 3px 10px rgba(10,51,32,.055)',
  }
  const dinero = (n: number) => (oculto ? '••••••' : pesos(n))
  const { lista, ingresos, gastos, saldo, inicial } = resumen(datos, mes)
  const pago = mes === 0 || mes === 1
  const mesTexto = periodo(mes).titulo
  const enCal = pagina === 'Calendario'
  const pendientes = mes === 1 ? 120000 : mes === 0 ? 32000 : 0
  const [deudas, actualizar] = useState<Deuda[]>([])
  const [planes, ajustar] = useState<Record<number, Presupuesto>>({})
  const plan = planes[mes] ?? planInicial(mes)
  const reserva = plan.reserva
  const disponible = saldo - pendientes - reserva
  const fecha = (d: number) =>
    String(d).padStart(2, '0') + ' ' + periodo(mes).nombre.slice(0, 3).toLowerCase()
  const icono = (
    label: string,
    Icon: LucideIcon,
    fn: () => void,
    dimension = 24,
    desactivado = false,
  ) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={desactivado}
      onPress={fn}
      style={{ ...centro, width: 46, minHeight: 48, opacity: desactivado ? 0.3 : 1 }}
    >
      <Icon size={u(dimension)} strokeWidth={1.6} color={c.tinta} />
    </Pressable>
  )
  const marca = (n: number) => (
    <Image source={logo} style={{ width: u(n), height: u(n), borderRadius: u(n * 0.19) }} />
  )
  const accion = (label: string, fn: () => void, activo = true) => (
    <Pressable
      accessibilityRole="button"
      disabled={!activo}
      onPress={fn}
      style={{
        ...centro,
        opacity: activo ? 1 : 0.45,
        backgroundColor: c.verde,
        padding: 14,
        borderRadius: 16,
      }}
    >
      <Text style={t(16, 600, c.hoja)}>{label}</Text>
    </Pressable>
  )
  function navegar(destino: string) {
    if (destino === 'Configuración') {
      verConfig(!config)
      return
    }
    destino = rutas[destino] ?? destino
    mostrarMenu(false)
    if (programa.includes(destino) || secciones.includes(destino)) {
      abrir('')
      ir(destino)
    } else abrir(destino)
  }
  useEffect(() => {
    const evento = BackHandler.addEventListener('hardwareBackPress', () => {
      if (pagina === 'Inicio') return false
      ir('Inicio')
      return true
    })
    return () => evento.remove()
  }, [pagina])
  const balance = (
    <LinearGradient
      colors={['#08795B', '#00523F', '#00372F']}
      start={{ x: 0, y: 0 }}
      end={{ x: 0.75, y: 1 }}
      style={{
        borderRadius: u(25),
        overflow: 'hidden',
        paddingHorizontal: u(20),
        paddingTop: u(11),
        paddingBottom: u(18),
        boxShadow: '0 6px 18px rgba(0,68,45,0.14)',
      }}
    >
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          right: -94,
          top: -108,
          width: 265,
          height: 265,
          borderRadius: 140,
          backgroundColor: '#9BFFDC0D',
          borderWidth: 1,
          borderColor: '#DCFFEF18',
        }}
      />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          right: -74,
          top: -76,
          width: 206,
          height: 206,
          borderRadius: 110,
          borderWidth: 1,
          borderColor: '#DCFFEF16',
        }}
      />
      <View style={{ position: 'absolute', right: 0, top: u(27), width: '38%', height: u(104) }}>
        <Casa />
      </View>
      <View style={{ ...fila, minHeight: 44 }}>
        <Text style={t(18, 500, 'white')}>Saldo disponible</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={oculto ? 'Mostrar montos' : 'Ocultar montos'}
          onPress={() => ocultar(!oculto)}
          style={{ ...centro, width: 46, height: 44 }}
        >
          {oculto ? <EyeOff size={23} color="white" /> : <Eye size={23} color="white" />}
        </Pressable>
      </View>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        style={{
          ...t(Math.abs(disponible) > 9999999 ? 34 : 46, 700, 'white'),
          letterSpacing: -1.4,
          marginTop: -5,
          maxWidth: '82%',
          lineHeight: u(55),
        }}
      >
        <Dinero key={apertura} valor={disponible} reducido={reducido} oculto={oculto} />
      </Text>
      <View style={{ height: 1, backgroundColor: '#C0EFDA59', marginVertical: u(14) }} />
      <View style={{ ...fila, alignItems: 'stretch' }}>
        {(
          [
            ['Ingresos', ingresos, ArrowDown, '#80EFBF'],
            ['Gastos', gastos, ArrowUpRight, '#FFC9B6'],
          ] as const
        ).map(([label, n, Icon, color], i) => (
          <View
            key={label}
            style={{
              flex: 1,
              borderLeftWidth: i,
              borderColor: '#C0EFDA59',
              paddingLeft: i ? u(20) : 0,
            }}
          >
            <View style={{ ...fila, gap: u(7) }}>
              <Icon size={u(23)} color={color} strokeWidth={1.75} />
              <Text style={t(16, 500, 'white')}>{label}</Text>
            </View>
            <Text
              adjustsFontSizeToFit
              numberOfLines={1}
              style={{ ...t(n > 9999999 ? 17 : 22, 700, 'white'), paddingLeft: u(n > 999999 ? 0 : 26) }}
            >
              <Dinero key={apertura} valor={n} reducido={reducido} oculto={oculto} />
            </Text>
          </View>
        ))}
      </View>
    </LinearGradient>
  )
  const proximo = (
    <Pressable
      accessibilityRole="button"
      disabled={!pago}
      onPress={() => abrir('Próximo pago')}
      style={{ ...caja, ...fila, paddingHorizontal: u(18), minHeight: u(73), paddingVertical: 12 }}
    >
      <View
        style={{ ...centro, width: u(43), height: u(43), borderRadius: 15, backgroundColor: c.menta }}
      >
        <CalendarDays size={u(25)} color={c.verde} strokeWidth={1.8} />
      </View>
      <View
        style={{
          flex: 1,
          borderLeftWidth: 1,
          borderColor: c.borde,
          marginLeft: u(14),
          paddingLeft: u(14),
        }}
      >
        <Text style={t(16, 700)}>Próximo pago</Text>
        <Text style={t(15, 400, c.gris)}>
          {mes === 1 ? 'Arriendo · 28 feb' : pago ? 'Luz · 18 ene' : 'Sin pagos previstos'}
        </Text>
      </View>
      {pago && <Text style={t(20, 700)}>{dinero(pendientes)}</Text>}
    </Pressable>
  )
  function historial(items: Movimiento[]) {
    return (
      <View style={{ ...caja, paddingHorizontal: u(16) }}>
        {!items.length && (
          <Text style={{ ...t(16, 400, c.gris), paddingVertical: 24 }}>
            No hay movimientos para esta selección.
          </Text>
        )}
        {items.map((m, i) => {
          const [Icon, bg, stroke] = Object.prototype.hasOwnProperty.call(tipos, m.nombre)
            ? tipos[m.nombre]
            : [Wallet, '#EBF4F2', '#064B39']
          const ingreso = m.tipo === 'ingreso'
          return (
            <Pressable
              key={m.id}
              accessibilityRole="button"
              onPress={() => {
                seleccionar(m)
                abrir('Detalle del movimiento')
              }}
              style={{
                ...fila,
                gap: u(8),
                minHeight: u(63),
                paddingVertical: 8,
                borderTopWidth: i ? 1 : 0,
                borderColor: c.borde,
              }}
            >
              <View
                style={{
                  ...centro,
                  backgroundColor: bg,
                  width: u(42),
                  height: u(42),
                  borderRadius: 14,
                }}
              >
                <Icon size={u(23)} strokeWidth={1.55} color={stroke} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={t(16, 600)}>{m.nombre}</Text>
                <Text style={t(14, 400, c.gris)}>{fecha(m.dia)}</Text>
              </View>
              <Text
                adjustsFontSizeToFit
                numberOfLines={1}
                style={{
                  ...t(17, 700, ingreso ? (dark ? c.verde : '#00754C') : c.tinta),
                  maxWidth: '45%',
                }}
              >
                {oculto ? '' : ingreso ? '+' : '−'}
                {dinero(m.monto)}
              </Text>
              <ChevronRight size={15} color={c.gris} />
            </Pressable>
          )
        })}
      </View>
    )
  }
  const info: Record<string, string> = {
    'Próximo pago':
      mes === 1
        ? 'Arriendo · 28 de febrero de 2026. Ya está descontado del disponible.'
        : 'Luz · 18 de enero de 2026. Ya está descontada del disponible.',
    'Cerrar sesión': 'Se borrarán los cambios temporales y se cerrará la demostración.',
  }
  const esInicio = pagina === 'Inicio'
  const visibles = lista.filter(
    (m) =>
      (!tipoLista || tipoLista === m.tipo) &&
      m.nombre.toLowerCase().includes(busqueda.trim().toLowerCase()),
  )
  const resumenVisible = resumen(visibles, mes)
  const verTodos = () => {
    verTipo('')
    buscar('')
    ir('Movimientos')
  }

  const pantalla = secciones.includes(pagina) ? (
    <Seccion
      key={pagina}
      pagina={pagina}
      c={c}
      oculto={oculto}
      privacidad={() => ocultar(!oculto)}
      navegar={navegar}
      registrar={() => {
        seleccionar(undefined)
        abrir('Registrar movimiento')
      }}
      mes={mes}
      pendientes={pendientes}
      deudas={
        pagina === 'Deudas y préstamos' ? (
          <Deudas
            c={c}
            deudas={deudas}
            datos={datos}
            fecha={fechaTexto(mes, dia)}
            oculto={oculto}
            privacidad={() => ocultar(!oculto)}
            actualizar={actualizar}
            nuevoId={() => 'deuda-' + id.current++}
            pagar={(d, n, f) => {
              const clave = 'local-' + id.current++
              cambiar((prev) =>
                prev.some((x) => x.id === clave) ? prev : abonar(prev, d, n, f, clave),
              )
            }}
          />
        ) : null
      }
    />
  ) : enCal ? (
    <Calendario
      mes={mes}
      dia={dia}
      lista={lista}
      dark={dark}
      oculto={oculto}
      cambiarMes={cambiarMes}
      seleccionar={(n) => {
        elegirDia(n)
        filtrar('')
      }}
      privacidad={() => ocultar(!oculto)}
      filtro={filtro}
      filtrar={filtrar}
      historial={historial}
    />
  ) : (
    <>
      <View style={{ ...fila, justifyContent: 'center', gap: u(2) }}>
        <View
          style={{
            ...fila,
            backgroundColor: c.hoja,
            borderColor: c.borde,
            borderWidth: 1,
            borderRadius: 24,
            minHeight: 44,
            gap: u(10),
          }}
        >
          {icono('Mes anterior', ChevronLeft, () => cambiarMes(mes - 1), 22)}
          <Text style={t(18, 600)}>{mesTexto}</Text>
          {icono('Mes siguiente', ChevronRight, () => cambiarMes(mes + 1), 22)}
        </View>
      </View>
      {esInicio && balance}

      {esInicio && (
        <View style={{ ...fila, gap: 9 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: desglose }}
            onPress={() => desplegar(!desglose)}
            style={{ ...fila, ...centro, ...caja, flex: 1, minHeight: 49, gap: u(6), borderRadius: 15 }}
          >
            <Wallet color={c.verde} size={19} />
            <Text style={t(14, 600, c.verde)}>Ver desglose</Text>
            <ChevronDown
              size={15}
              color={c.verde}
              style={{ transform: [{ rotate: desglose ? '180deg' : '0deg' }] }}
            />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => ir('Calendario')}
            style={{
              ...fila,
              ...centro,
              backgroundColor: c.menta,
              borderRadius: 15,
              flex: 1,
              minHeight: 49,
              gap: 8,
            }}
          >
            <CalendarDays color={c.verde} size={19} />
            <Text style={t(14, 700, c.verde)}>Ver calendario</Text>
          </Pressable>
        </View>
      )}
      {((esInicio && desglose) || pagina === 'Mis cuentas') && (
        <View style={{ ...caja, padding: 16, gap: 12 }}>
          {(
            [
              ['Saldo anterior', inicial, Wallet],
              ['Balance del mes', ingresos - gastos, ArrowLeftRight],
              ['Saldo total', saldo, Database],
              ['Pagos pendientes', -pendientes, CalendarDays],
              ['Ahorro reservado', -reserva, PiggyBank],
              ['Disponible', disponible, Check],
            ] as const
          ).map(([k, v, Icon]) => (
            <View key={k} style={{ ...fila, gap: 8 }}>
              <Icon color={c.verde} size={18} />
              <Text style={{ ...t(15, 500, c.gris), flex: 1 }}>{k}</Text>
              <Text style={t(16, 700)}>{dinero(v)}</Text>
            </View>
          ))}
          {pagina === 'Mis cuentas' && accion('Transferir dinero', () => navegar('Transferir dinero'))}
        </View>
      )}
      {pagina === 'Movimientos' && (
        <>
          <View style={{ ...fila, ...caja, paddingHorizontal: 14, gap: 9, borderRadius: 15 }}>
            <Search color={c.gris} size={20} />
            <TextInput
              value={busqueda}
              onChangeText={buscar}
              placeholder="Buscar movimiento"
              accessibilityLabel="Buscar movimiento"
              placeholderTextColor={c.gris}
              style={{ ...t(16), flex: 1, minHeight: 50 }}
            />
            {!!busqueda && icono('Limpiar búsqueda', X, () => buscar(''), 18)}
          </View>
          <View style={{ ...fila, gap: 6 }}>
            {['', 'ingreso', 'gasto'].map((v, i) => (
              <Pressable
                key={v}
                accessibilityRole="button"
                accessibilityState={{ selected: tipoLista === v }}
                onPress={() => verTipo(v)}
                style={{
                  ...centro,
                  flex: 1,
                  minHeight: 44,
                  backgroundColor: tipoLista === v ? c.verde : c.hoja,
                  borderRadius: 22,
                }}
              >
                <Text style={t(15, 600, tipoLista === v ? c.hoja : c.verde)}>
                  {['Todos', 'Ingresos', 'Gastos'][i]}
                </Text>
              </Pressable>
            ))}
          </View>
          <LinearGradient
            colors={['#087557', '#004232']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{ padding: 16, borderRadius: 20, gap: 6 }}
          >
            <View style={{ ...fila, justifyContent: 'space-between' }}>
              <Text style={t(16, 600, 'white')}>
                {visibles.length} {visibles.length === 1 ? 'movimiento' : 'movimientos'}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={oculto ? 'Mostrar montos' : 'Ocultar montos'}
                onPress={() => ocultar(!oculto)}
                style={{ ...centro, width: 44, height: 44 }}
              >
                {oculto ? <EyeOff color="white" /> : <Eye color="white" />}
              </Pressable>
            </View>
            <View style={fila}>
              {(
                [
                  ['Ingresos', resumenVisible.ingresos, '#89F2C5'],
                  ['Gastos', resumenVisible.gastos, '#FFC2B7'],
                ] as const
              ).map(([k, v, color], i) => (
                <View
                  key={k}
                  style={{
                    flex: 1,
                    gap: 4,
                    borderLeftWidth: i,
                    borderColor: '#FFFFFF60',
                    paddingLeft: i ? 15 : 0,
                  }}
                >
                  <Text style={t(14, 600, color)}>{k}</Text>
                  <Text numberOfLines={1} adjustsFontSizeToFit style={t(22, 700, 'white')}>
                    {dinero(v)}
                  </Text>
                </View>
              ))}
            </View>
          </LinearGradient>
          {historial(visibles)}
        </>
      )}
      {['Inicio', 'Planificar', 'Recordatorios'].includes(pagina) && proximo}
      {esInicio && (
        <>
          <View style={{ ...fila, justifyContent: 'space-between', marginBottom: -8 }}>
            <Text style={t(19, 700)}>Movimientos recientes</Text>
            <Pressable accessibilityRole="button" onPress={verTodos} style={{ ...fila, minHeight: 44 }}>
              <Text style={t(14, 700, c.verde)}>Ver todos</Text>
              <ChevronRight size={16} color={c.verde} />
            </Pressable>
          </View>
          {historial(lista.slice(0, 3))}
        </>
      )}
      {['Análisis', 'Categorías'].includes(pagina) && (
        <Informes
          key={pagina + mes}
          datos={lista}
          mes={mes}
          c={c}
          oculto={oculto}
          privacidad={() => ocultar(!oculto)}
          historial={historial}
          categorias={pagina === 'Categorías'}
        />
      )}
      {pagina === 'Planificar' && (
        <>
          <Plan
            key={mes}
            c={c}
            lista={lista}
            plan={plan}
            guardar={(v) => ajustar((prev) => ({ ...prev, [mes]: v }))}
            oculto={oculto}
            privacidad={() => ocultar(!oculto)}
          />
          <View style={{ ...caja, padding: 18, gap: 14 }}>
            <Text style={t(19, 700)}>Balance del mes</Text>
            {(
              [
                ['Saldo anterior', inicial],
                ['Ingresos', ingresos],
                ['Gastos', -gastos],
                ['Saldo total', saldo],
                ['Pagos pendientes', -pendientes],
                ['Ahorro reservado', -reserva],
                ['Disponible', disponible],
              ] as const
            ).map(([k, v]) => (
              <View key={k} style={{ ...fila, justifyContent: 'space-between' }}>
                <Text style={t(16)}>{k}</Text>
                <Text style={t(17, 700)}>{dinero(v)}</Text>
              </View>
            ))}
          </View>
        </>
      )}
    </>
  )
  const altoFila = Math.min(53, Math.max(45, (height - 231) / 13))
  const premium = (compacto: boolean) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Obtener Premium"
      onPress={() => navegar('Obtener Premium')}
      style={{ justifyContent: 'center', minHeight: 44, marginBottom: compacto ? 0 : 10 }}
    >
      <View
        style={{
          ...fila,
          justifyContent: 'center',
          borderRadius: compacto ? 18 : 15,
          borderColor: dark ? '#675B36' : '#E7DCBF',
          backgroundColor: dark ? '#342F20' : '#FFFBF0',
          borderWidth: 1,
          paddingHorizontal: compacto ? 10 : 14,
          gap: 6,
          minHeight: compacto ? 32 : 44,
        }}
      >
        <Crown color={dark ? '#E7CA81' : '#906823'} size={compacto ? 16 : 19} strokeWidth={1.6} />
        <Text style={t(compacto ? 13 : 15, 500, dark ? '#F4DC9D' : '#76551E')}>
          {compacto ? 'Premium' : 'Obtener Premium'}
        </Text>
      </View>
    </Pressable>
  )
  const drawer = (
    <Modal visible={menu} transparent animationType="fade" onRequestClose={() => mostrarMenu(false)}>
      <View style={{ flex: 1, backgroundColor: 'rgba(9,27,25,.48)', flexDirection: 'row' }}>
        <SafeAreaView
          style={{
            width: '86%',
            maxWidth: 415,
            backgroundColor: c.hoja,
            borderTopRightRadius: 24,
            borderBottomRightRadius: 24,
          }}
        >
          <ScrollView
            contentContainerStyle={{ paddingHorizontal: u(14), paddingTop: 20, paddingBottom: 12 }}
          >
            <View style={{ ...fila, paddingLeft: u(9), gap: u(13), marginBottom: u(13) }}>
              {marca(46)}
              <Text style={{ ...t(20, 700), flex: 1 }}>{'Finanzas\ndel Hogar'}</Text>
              {icono('Cerrar menú', X, () => mostrarMenu(false), 25)}
            </View>
            {premium(false)}
            {grupos.map(([titulo, filas], i) => (
              <View
                key={titulo}
                style={{
                  borderTopWidth: i ? 1 : 0,
                  borderColor: c.borde,
                  paddingTop: i ? 10 : 0,
                  paddingBottom: i === 2 ? 0 : 10,
                }}
              >
                {!!titulo && (
                  <Text style={{ ...t(18, 700), paddingVertical: 8, paddingLeft: 10 }}>{titulo}</Text>
                )}
                {filas
                  .flatMap((item) =>
                    item[0] === 'Configuración' && config ? [item, ...ajustes] : [item],
                  )
                  .map(([label, Icon]) => (
                    <Pressable
                      accessibilityRole="button"
                      key={label}
                      onPress={() => navegar(label)}
                      style={({ pressed }) => ({
                        ...fila,
                        minHeight: altoFila,
                        paddingHorizontal: u(12),
                        marginLeft: ajustes.some(([k]) => k === label) ? u(22) : 0,
                        paddingVertical: 6,
                        gap: u(14),
                        backgroundColor:
                          pressed || (rutas[label] ?? label) === pagina ? c.menta : 'transparent',
                        borderRadius: u(15),
                      })}
                    >
                      <Icon size={u(22)} color={c.verde} strokeWidth={1.55} />
                      <Text
                        style={{ ...t(16, (rutas[label] ?? label) === pagina ? 700 : 500), flex: 1 }}
                      >
                        {label}
                      </Text>
                      {label === 'Configuración' && (
                        <ChevronDown
                          color={c.verde}
                          style={{ transform: [{ rotate: config ? '180deg' : '0deg' }] }}
                        />
                      )}
                      {label === 'Apariencia' && <Text style={t(14, 400, c.gris)}>{modo}</Text>}
                    </Pressable>
                  ))}
              </View>
            ))}
          </ScrollView>
        </SafeAreaView>
        <Pressable accessibilityLabel="Volver" style={{ flex: 1 }} onPress={() => mostrarMenu(false)} />
      </View>
    </Modal>
  )
  const cerrarModal = () => abrir('')
  function guardar(valores: Omit<Movimiento, 'id'>) {
    const editando = modal === 'Editar movimiento'
    if (editando && !detalle) return
    const registro = { ...valores, id: editando ? detalle!.id : 'local-' + id.current++ }
    cambiar((datos) => guardarMovimiento(datos, registro))
    elegir(registro.mes)
    elegirDia(registro.dia)
    buscar('')
    verTipo('')
    filtrar('')
    cerrarModal()
    seleccionar(undefined)
    if (!editando) ir('Calendario')
  }
  const sheet = (
    <Modal visible={!!modal} animationType="fade" transparent onRequestClose={cerrarModal}>
      <View
        style={{
          flex: 1,
          backgroundColor: 'rgba(9,27,25,.5)',
          justifyContent: 'center',
          paddingHorizontal: 14,
        }}
      >
        <SafeAreaView
          style={{
            backgroundColor: c.hoja,
            borderRadius: 26,
            maxHeight: '93%',
            width: '100%',
            maxWidth: 460,
            alignSelf: 'center',
          }}
          edges={[]}
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
            contentContainerStyle={{ padding: 22, gap: 16 }}
          >
            <View style={fila}>
              <Text style={{ ...t(21, 700), flex: 1 }}>{modal}</Text>
              {icono('Cerrar', X, cerrarModal)}
            </View>
            {modal === 'Obtener Premium' && (
              <>
                <LinearGradient
                  colors={['#086A51', '#003D32']}
                  style={{ padding: 20, borderRadius: 20, gap: 8 }}
                >
                  <Crown size={32} color="#FFD469" />
                  <Text style={t(25, 800, 'white')}>Finanzas Premium</Text>
                  <Text style={t(16, 400, '#D4F7EB')}>
                    Beneficios previstos para el plan individual
                  </Text>
                </LinearGradient>
                {(
                  [
                    [Sparkles, 'Más lecturas de boletas con IA'],
                    [ChartPie, 'Informes y comparaciones avanzadas'],
                    [Wallet, 'Presupuestos y metas ilimitados'],
                  ] as const
                ).map(([Icon, label]) => (
                  <View key={label} style={{ ...fila, gap: 12 }}>
                    <Icon color={c.verde} />
                    <Text style={{ ...t(16, 500), flex: 1 }}>{label}</Text>
                  </View>
                ))}
                <Text style={t(15, 400, c.gris)}>
                  Vista previa. El plan aún no está a la venta. No se realizará ningún cobro.
                </Text>
                {accion('Seguir con el plan gratis', cerrarModal)}
              </>
            )}
            {!!info[modal] && <Text style={{ ...t(16), lineHeight: 24 }}>{info[modal]}</Text>}
            {modal === 'Apariencia' &&
              opciones.map((op) => (
                <Pressable
                  key={op}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: modo === op }}
                  style={{
                    ...fila,
                    padding: 14,
                    backgroundColor: modo === op ? c.menta : c.fondo,
                    borderRadius: 12,
                  }}
                  onPress={() => {
                    tema(op)
                    cerrarModal()
                  }}
                >
                  <Text style={{ ...t(17), flex: 1 }}>{op}</Text>
                  {modo === op && <Check color={c.verde} />}
                </Pressable>
              ))}
            {modal === 'Próximo pago' && <Text style={t(26, 700, c.verde)}>{dinero(pendientes)}</Text>}
            {modal === 'Seguridad y privacidad' &&
              accion(oculto ? 'Mostrar montos' : 'Ocultar montos', () => {
                ocultar(!oculto)
                cerrarModal()
              })}
            {modal === 'Cerrar sesión' &&
              accion('Cerrar demostración', () => {
                cerrarModal()
                cerrar(true)
                cambiar(demo)
                elegirDia(18)
                filtrar('')
                buscar('')
                verTipo('')
                verConfig(false)
                desplegar(false)
                seleccionar(undefined)
                ir('Inicio')
                elegir(1)
                ocultar(false)
              })}
            {detalle && (modal === 'Detalle del movimiento' || modal === 'Eliminar movimiento') && (
              <>
                <View
                  style={{
                    backgroundColor: c.fondo,
                    borderRadius: 20,
                    padding: 18,
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <Text style={{ ...t(19, 700), textAlign: 'center' }}>{detalle.nombre}</Text>
                  <Text style={t(15, 500, c.gris)}>
                    {detalle.tipo === 'gasto' ? 'Gasto' : 'Ingreso'} ·{' '}
                    {fechaTexto(detalle.mes, detalle.dia)}
                  </Text>
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    style={t(
                      31,
                      800,
                      detalle.tipo === 'gasto' ? (dark ? '#FFA1AD' : '#AF3043') : c.verde,
                    )}
                  >
                    {oculto ? '' : detalle.tipo === 'gasto' ? '−' : '+'}
                    {dinero(detalle.monto)}
                  </Text>
                </View>
                {modal === 'Detalle del movimiento' ? (
                  <>
                    {detalle.deudaId ? (
                      <Text style={t(14, 500, c.gris)}>
                        Abono vinculado. Al eliminarlo se restaura el importe pendiente.
                      </Text>
                    ) : oculto ? (
                      accion('Mostrar montos para editar', () => ocultar(false))
                    ) : (
                      <Pressable
                        accessibilityRole="button"
                        style={{
                          ...fila,
                          ...centro,
                          minHeight: 50,
                          gap: 10,
                          borderRadius: 15,
                          backgroundColor: c.verde,
                        }}
                        onPress={() => abrir('Editar movimiento')}
                      >
                        <Pencil color={c.hoja} size={19} />
                        <Text style={t(16, 700, c.hoja)}>Editar movimiento</Text>
                      </Pressable>
                    )}
                    <Pressable
                      accessibilityRole="button"
                      style={{ ...fila, ...centro, minHeight: 46, gap: 9 }}
                      onPress={() => abrir('Eliminar movimiento')}
                    >
                      <Trash2 size={18} color={dark ? '#FFABB4' : '#AE273E'} />
                      <Text style={t(16, 600, dark ? '#FFABB4' : '#AE273E')}>Eliminar movimiento</Text>
                    </Pressable>
                  </>
                ) : (
                  <>
                    <Text style={t(16)}>
                      ¿Quieres eliminar este movimiento? Los saldos se actualizarán en todas las
                      pantallas.
                    </Text>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => {
                        cambiar((datos) => eliminarMovimiento(datos, detalle.id))
                        seleccionar(undefined)
                        cerrarModal()
                      }}
                      style={{ ...centro, backgroundColor: '#AE273E', borderRadius: 15, minHeight: 50 }}
                    >
                      <Text style={t(16, 700, 'white')}>Sí, eliminar</Text>
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => abrir('Detalle del movimiento')}
                      style={{ ...centro, minHeight: 46 }}
                    >
                      <Text style={t(16, 700, c.verde)}>Cancelar</Text>
                    </Pressable>
                  </>
                )}
              </>
            )}
            {(modal === 'Registrar movimiento' || modal === 'Editar movimiento') && (
              <Editor
                key={modal}
                actual={modal === 'Editar movimiento' ? detalle : undefined}
                mes={mes}
                dia={dia}
                oscuro={dark}
                guardar={guardar}
                abrir={navegar}
              />
            )}
          </ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  )
  if (cerrada)
    return (
      <SafeAreaView style={{ flex: 1, ...centro, backgroundColor: c.fondo, gap: 24 }}>
        {marca(80)}
        <Text style={t(24, 700)}>Finanzas del Hogar</Text>
        {accion('Abrir demostración', () => cerrar(false))}
      </SafeAreaView>
    )
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.fondo }}>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <View style={{ width: '100%', maxWidth: 505, flex: 1, alignSelf: 'center' }}>
        <View
          style={{
            ...fila,
            paddingHorizontal: u(6),
            minHeight: u(72),
            justifyContent: 'space-between',
          }}
        >
          {icono('Abrir menú', Menu, () => mostrarMenu(true), 26)}
          <View style={{ ...fila, flex: 1, gap: u(8) }}>
            {(esInicio || enCal) && width >= 340 && marca(36)}
            <Text style={{ ...t(17, 700), flex: 1 }}>{esInicio ? 'Finanzas\ndel Hogar' : pagina}</Text>
          </View>
          {premium(true)}
          {icono('Recordatorios', Bell, () => ir('Recordatorios'))}
        </View>
        <ScrollView
          key={pagina}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: u(12),
            gap: u(13),
            paddingBottom: u(14),
            paddingTop: 2,
          }}
        >
          {pantalla}
        </ScrollView>
        <Saludo
          key={apertura}
          visible={esInicio && !menu && !modal}
          reducido={reducido}
          oscuro={dark}
        />
        <View
          style={{
            ...fila,
            paddingVertical: 9,
            paddingHorizontal: 6,
            backgroundColor: c.hoja,
            borderRadius: 22,
            boxShadow: '0px -3px 12px rgba(10,51,32,.06)',
          }}
        >
          {tabs.map(([label, Icon], i) => (
            <Pressable
              key={label}
              accessibilityRole="button"
              accessibilityLabel={label}
              accessibilityState={{ selected: pagina === label }}
              onPress={() => {
                if (i === 2) {
                  seleccionar(undefined)
                  abrir('Registrar movimiento')
                } else ir(label)
              }}
              style={{
                ...centro,
                flex: i === 1 ? 1.4 : i === 2 ? 0.83 : 1,
                minHeight: u(52),
                gap: 3,
                borderRadius: 16,
                backgroundColor: pagina === label ? c.menta : 'transparent',
              }}
            >
              {i === 2 ? (
                <LinearGradient
                  colors={['#FFDC53', '#F2AD05']}
                  style={{
                    ...centro,
                    width: u(48),
                    height: u(48),
                    borderRadius: 40,
                    boxShadow: '0px 4px 7px rgba(81,59,0,.17)',
                  }}
                >
                  <Plus color="#08241A" size={u(30)} strokeWidth={2} />
                </LinearGradient>
              ) : (
                <>
                  <Icon
                    color={pagina === label ? c.verde : c.gris}
                    size={u(24)}
                    strokeWidth={pagina === label ? 1.9 : 1.55}
                  />
                  <Text
                    adjustsFontSizeToFit
                    numberOfLines={1}
                    style={t(
                      fontScale > 1.15 ? 10 : 12.3,
                      pagina === label ? 700 : 500,
                      pagina === label ? c.verde : c.gris,
                    )}
                  >
                    {label}
                  </Text>
                </>
              )}
            </Pressable>
          ))}
        </View>
      </View>
      {drawer}
      {sheet}
    </SafeAreaView>
  )
}

export default function App() {
  const [ready, error] = useFonts({
    Roboto_400Regular,
    Roboto_500Medium,
    Roboto_600SemiBold,
    Roboto_700Bold,
    Roboto_800ExtraBold,
  })
  if (!ready && !error) return null
  return (
    <SafeAreaProvider>
      <Hogar />
    </SafeAreaProvider>
  )
}
