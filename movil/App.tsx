import { useEffect, useRef, useState } from 'react'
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
import Svg, { Path, Circle } from 'react-native-svg'
import {
  Menu,
  HandCoins,
  Search,
  Trash2,
  Pencil,
  Zap,
  Wifi,
  PiggyBank,
  Crown,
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
  ShoppingBasket,
  Bus,
  BriefcaseBusiness,
  House,
  ArrowLeftRight,
  Plus,
  Target,
  Tag,
  Repeat2,
  Coins,
  Settings2,
  UserRound,
  CloudUpload,
  X,
  Database,
  Landmark,
  BookOpen,
  ChartColumn,
  Sun,
  ShieldCheck,
  LogOut,
  Check,
  Wallet,
  type LucideIcon,
} from 'lucide-react-native'
import { Dinero, Saludo, useApertura } from './Apertura'
import { paleta, type Color } from './tema'
import {
  principal,
  normalizar,
  categoria,
  porPagar,
  previstos,
  registrarPago,
  type Traspaso,
} from './finanzas'
import { Cuentas } from './Cuentas'
import { Informes } from './Informes'
import { abonar, planInicial, type Deuda, type Presupuesto } from './finanzas'
import { Deudas } from './Gestion'
import { Plan, Seccion, secciones } from './Secciones'
import { Calendario } from './Calendario'
import { Categorias, Recurrentes, Metas, Monedas, type Meta } from './Organizar'
import { registrarMes } from './finanzas'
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
const grupos: [string, [string, LucideIcon][]][] = [
  [
    '',
    [
      ['Cuenta y acceso', UserRound],
      ['Premium', Crown],
    ],
  ],
  [
    'Organización',
    [
      ['Mis cuentas', Wallet],
      ['Préstamos', HandCoins],
      ['Deudas', Landmark],
      ['Metas de ahorro', Target],
      ['Presupuestos', PiggyBank],
      ['Categorías', Tag],
      ['Movimientos recurrentes', Repeat2],
      ['Mis monedas', Coins],
      ['Recordatorios', Bell],
    ],
  ],
  [
    '',
    [
      ['Ajustes', Settings2],
      ['Ayuda', BookOpen],
    ],
  ],
]
const rutas: Record<string, string> = { Premium: 'Obtener Premium', Ayuda: 'Ayuda y aprendizaje' }
const tabs: [string, LucideIcon][] = [
  ['Inicio', House],
  ['Movimientos', ArrowLeftRight],
  ['Registrar', Plus],
  ['Calendario', CalendarDays],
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
  'Recordatorios',
  'Presupuestos',
  'Análisis',
  'Movimientos',
  'Inicio',
  'Deudas',
  'Préstamos',
  'Cuenta y acceso',
  'Ajustes',
  'Categorías',
  'Mis monedas',
  'Metas de ahorro',
  'Movimientos recurrentes',
]
function Casa({ color }: { color: string }) {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 148 117" fill="none">
      <Circle cx={91} cy={20} r={74} stroke={color} opacity={0.14} />
      <Path
        d="M27 58L78 16L129 58M39 49V95H116V49"
        stroke={color}
        strokeWidth={2.3}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill={color}
        fillOpacity={0.07}
      />
      <Circle cx={78} cy={65} r={16} stroke={color} strokeWidth={2.1} fill={color} fillOpacity={0.12} />
      <Path
        d="M82 59Q72 56 73 62Q73 65 78 65T83 69Q83 74 73 71M78 56V74"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
      />
    </Svg>
  )
}
function Hogar() {
  const { width, height, fontScale } = useWindowDimensions()
  const [modo, tema] = useState<(typeof opciones)[number]>('Sistema')
  const sistema = useColorScheme()
  const dark = modo === 'Sistema' ? sistema === 'dark' : modo === 'Oscuro'
  const [color, cambiarColor] = useState<Color>('Verde')
  const c = paleta(color, dark)
  const { apertura, reducido } = useApertura()
  const [menu, mostrarMenu] = useState(false)
  const [pagina, ir] = useState('Inicio')
  const [cuentas, ponerCuentas] = useState([principal])
  const [traspasos, transferencias] = useState<Traspaso[]>([])
  const [cuenta, fijarCuenta] = useState('')
  const [metas, actualizarMetas] = useState<Meta[]>([])
  const [fondos, actualizarFondos] = useState({ CLP: 0, USD: 0 })
  const [extras, personalizar] = useState<string[]>([])
  const [plantillas, repetir] = useState<Movimiento[]>([])
  const [agenda, programar] = useState(previstos)
  const [previsto, escoger] = useState<Movimiento>()
  const [archivo, archivar] = useState(false)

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
  const pagos = porPagar(agenda, datos, mes)
  const pago = pagos[0]
  const mesTexto = periodo(mes).titulo
  const enCal = pagina === 'Calendario'
  const pendientes = pagos.reduce((s, m) => s + m.monto, 0)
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
    destino = rutas[destino] ?? destino
    mostrarMenu(false)
    if (destino === 'Movimientos') {
      verTipo('')
      buscar('')
      fijarCuenta('')
    }
    if (destino === 'Recordatorios') archivar(false)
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
      colors={c.degradado}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0.18 }}
      style={{
        borderRadius: u(25),
        overflow: 'hidden',
        paddingHorizontal: u(20),
        paddingTop: u(8),
        paddingBottom: u(15),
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
      <View style={{ position: 'absolute', right: 0, top: u(4), width: '36%', height: u(106) }}>
        <Casa color={c.acento} />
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
          ...t(Math.min(44, Math.floor(368 / dinero(disponible).length)), 700, 'white'),
          letterSpacing: -1.4,
          marginTop: -5,
          maxWidth: '74%',
          lineHeight: u(55),
        }}
      >
        <Dinero key={apertura} valor={disponible} reducido={reducido} oculto={oculto} />
      </Text>
      <View style={{ height: 1, backgroundColor: '#C0EFDA59', marginVertical: u(11) }} />
      <View style={{ ...fila, alignItems: 'stretch' }}>
        {(
          [
            ['Ingresos', ingresos, ArrowDown, '#80EFBF'],
            ['Gastos', gastos, ArrowUpRight, '#FFC9B6'],
          ] as const
        ).map(([label, n, Icon, color], i) => (
          <Pressable
            key={label}
            accessibilityRole="button"
            accessibilityLabel={'Ver ' + label.toLowerCase()}
            onPress={() => {
              verTodos()
              verTipo(i ? 'gasto' : 'ingreso')
            }}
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
              <ChevronRight size={14} color="#C9D6CB" />
            </View>
            <Text
              adjustsFontSizeToFit
              numberOfLines={1}
              style={{ ...t(n > 9999999 ? 17 : 22, 700, 'white'), paddingLeft: u(n > 999999 ? 0 : 26) }}
            >
              <Dinero key={apertura} valor={n} reducido={reducido} oculto={oculto} />
            </Text>
          </Pressable>
        ))}
      </View>
    </LinearGradient>
  )
  const proximo = pago && (
    <Pressable
      accessibilityRole="button"
      disabled={!pago}
      onPress={() => navegar('Recordatorios')}
      style={{ ...caja, ...fila, paddingHorizontal: u(18), minHeight: u(69), paddingVertical: 12 }}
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
          {pago.nombre} · {fecha(pago.dia)}
        </Text>
      </View>
      <Text style={t(pago.monto > 9999999 ? 16 : 19, 700)}>{dinero(pago.monto)}</Text>
      <ChevronRight size={16} color={c.gris} />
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
                <Text style={t(14, 400, c.gris)}>
                  {m.mes === mes ? fecha(m.dia) : fechaTexto(m.mes, m.dia)}
                </Text>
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
  function editarPago(m?: Movimiento) {
    escoger(m)
    abrir(m ? 'Editar recordatorio' : 'Agregar recordatorio')
  }
  function registrar() {
    seleccionar(undefined)
    abrir('Registrar movimiento')
  }
  const esAgenda = modal === 'Agregar recordatorio' || modal === 'Editar recordatorio'
  const hechos = lista.filter((x) => x.pagoId)
  const esInicio = pagina === 'Inicio'
  const visibles = lista.filter(
    (m) =>
      (!tipoLista || tipoLista === m.tipo) &&
      (!cuenta || (m.cuenta ?? principal) === cuenta) &&
      normalizar(m.nombre + ' ' + categoria(m)).includes(normalizar(busqueda)),
  )
  const resumenVisible = resumen(visibles, mes)
  const verTodos = () => {
    fijarCuenta('')
    verTipo('')
    buscar('')
    ir('Movimientos')
  }

  const comunes = { c, oculto, privacidad: () => ocultar(!oculto) }
  const pantalla =
    pagina === 'Metas de ahorro' ? (
      <Metas
        {...comunes}
        metas={metas}
        guardar={actualizarMetas}
        nuevoId={() => 'meta-' + id.current++}
      />
    ) : pagina === 'Mis monedas' ? (
      <Monedas
        {...comunes}
        fondos={fondos}
        guardar={(m, n) => actualizarFondos((v) => ({ ...v, [m]: n }))}
      />
    ) : pagina === 'Categorías' ? (
      <Categorias c={c} extras={extras} guardar={personalizar} />
    ) : pagina === 'Cuenta y acceso' ? (
      <>
        <View style={{ ...caja, padding: 20, gap: 10 }}>
          <UserRound color={c.verde} size={32} strokeWidth={1.5} />
          <Text style={t(21, 700)}>Mi perfil</Text>
          <Text style={t(16, 500, c.gris)}>Demo sin cuenta conectada</Text>
          <Text style={t(14, 400, c.gris)}>
            Solo datos ficticios. Tus cambios se pierden al recargar.
          </Text>
        </View>
        {accion('Seguridad y privacidad', () => navegar('Seguridad y privacidad'))}
        <Pressable
          accessibilityRole="button"
          onPress={() => abrir('Cerrar demo')}
          style={{ ...fila, ...centro, gap: 9, minHeight: 48 }}
        >
          <LogOut color={dark ? '#FFB3AD' : '#AC2939'} size={20} />
          <Text style={t(16, 600, dark ? '#FFB3AD' : '#AC2939')}>Cerrar demo</Text>
        </Pressable>
      </>
    ) : pagina === 'Ajustes' ? (
      <View style={{ ...caja, paddingHorizontal: 16 }}>
        {(
          [
            ['Apariencia', Sun],
            ['Seguridad y privacidad', ShieldCheck],
            ['Copias de seguridad', CloudUpload],
          ] as const
        ).map(([k, I], i) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={k}
            key={k}
            onPress={() => navegar(k)}
            style={{ ...fila, minHeight: 68, gap: 12, borderTopWidth: i ? 1 : 0, borderColor: c.borde }}
          >
            <I size={22} strokeWidth={1.65} color={c.verde} />
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={t(16, 600)}>{k}</Text>
              {!i && (
                <Text style={t(14, 400, c.gris)}>
                  {color} · {modo}
                </Text>
              )}
            </View>
            <ChevronRight size={17} color={c.gris} />
          </Pressable>
        ))}
      </View>
    ) : pagina === 'Deudas' || pagina === 'Préstamos' ? (
      <Deudas
        key={pagina}
        prestamo={pagina === 'Préstamos'}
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
          cambiar((prev) => (prev.some((x) => x.id === clave) ? prev : abonar(prev, d, n, f, clave)))
        }}
      />
    ) : secciones.includes(pagina) ? (
      <Seccion key={pagina} pagina={pagina} c={c} oculto={oculto} privacidad={() => ocultar(!oculto)} />
    ) : enCal ? (
      <Calendario
        c={c}
        pagos={pagos}
        recordar={() => editarPago()}
        verPagos={() => navegar('Recordatorios')}
        registrar={registrar}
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
        {pagina === 'Movimientos recurrentes' && (
          <Recurrentes
            key={mes}
            {...comunes}
            datos={datos}
            plantillas={plantillas}
            mes={mes}
            nuevo={() => abrir('Nuevo recurrente')}
            registrar={(p) => cambiar((v) => registrarMes(v, p, mes))}
            quitar={(p) => repetir((v) => eliminarMovimiento(v, p.id))}
          />
        )}
        {esInicio && balance}

        {esInicio && (
          <View style={{ ...fila, gap: 9 }}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: desglose }}
              onPress={() => desplegar(!desglose)}
              style={{
                ...fila,
                ...centro,
                ...caja,
                flex: 1,
                minHeight: 49,
                gap: u(6),
                borderRadius: 15,
              }}
            >
              <Wallet color={c.verde} size={19} />
              <Text style={t(14, 600, c.verde)}>{desglose ? 'Ocultar desglose' : 'Ver desglose'}</Text>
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
        {esInicio && desglose && (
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
          </View>
        )}
        {pagina === 'Mis cuentas' && (
          <Cuentas
            key={mes}
            c={c}
            oculto={oculto}
            privacidad={() => ocultar(!oculto)}
            cuentas={cuentas}
            agregar={(n) => ponerCuentas([...cuentas, n])}
            datos={datos}
            mes={mes}
            dia={dia}
            saldo={saldo}
            traspasos={traspasos}
            guardar={transferencias}
            nuevoId={() => 't-' + id.current++}
            ver={(k) => {
              verTodos()
              fijarCuenta(k)
            }}
          />
        )}
        {pagina === 'Recordatorios' && (
          <>
            <View style={{ ...fila, gap: 6 }}>
              {['Pendientes', 'Historial'].map((k, i) => (
                <Pressable
                  accessibilityRole="button"
                  key={k}
                  accessibilityState={{ selected: archivo === !!i }}
                  style={{
                    ...centro,
                    flex: 1,
                    backgroundColor: archivo === !!i ? c.verde : c.hoja,
                    borderRadius: 16,
                    minHeight: 46,
                  }}
                  onPress={() => archivar(!!i)}
                >
                  <Text style={t(15, 600, archivo === !!i ? c.hoja : c.verde)}>{k}</Text>
                </Pressable>
              ))}
              {icono(oculto ? 'Mostrar montos' : 'Ocultar montos', oculto ? EyeOff : Eye, () =>
                ocultar(!oculto),
              )}
            </View>
            {archivo ? (
              hechos.length ? (
                historial(hechos)
              ) : (
                <Text style={t(16, 400, c.gris)}>Sin pagos completados este mes.</Text>
              )
            ) : (
              <>
                <View style={{ ...caja, padding: 16, gap: 6 }}>
                  <Text style={t(15, 500, c.gris)}>Por pagar este mes</Text>
                  <Text style={t(29, 700)}>{dinero(pendientes)}</Text>
                  {pagos.map((m) => (
                    <Pressable
                      key={m.id}
                      accessibilityRole="button"
                      onPress={() => {
                        escoger(m)
                        abrir('Pago pendiente')
                      }}
                      style={{
                        ...fila,
                        gap: 10,
                        minHeight: 64,
                        borderTopWidth: 1,
                        borderColor: c.borde,
                      }}
                    >
                      <View style={{ backgroundColor: '#FFE9C8', borderRadius: 12, padding: 10 }}>
                        <Bell size={19} color="#843C0A" />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={t(16, 600)}>{m.nombre}</Text>
                        <Text style={t(14, 400, c.gris)}>
                          {m.mes === mes ? fecha(m.dia) : fechaTexto(m.mes, m.dia)}
                        </Text>
                      </View>
                      <Text style={t(16, 700)}>{dinero(m.monto)}</Text>
                      <ChevronRight color={c.gris} size={17} />
                    </Pressable>
                  ))}
                </View>
                {accion('Agregar recordatorio', () => editarPago())}
                <Text style={t(14, 400, c.gris)}>
                  Avisos dentro de la demo. Sin notificaciones al teléfono.
                </Text>
              </>
            )}
          </>
        )}
        {cuenta && pagina === 'Movimientos' && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Quitar filtro de cuenta"
            onPress={() => fijarCuenta('')}
            style={{ ...fila, gap: 12, borderRadius: 16, padding: 14, backgroundColor: c.menta }}
          >
            <Wallet color={c.verde} size={19} />
            <Text style={{ ...t(16, 600, c.verde), flex: 1 }}>{cuenta}</Text>
            <X color={c.verde} size={18} />
          </Pressable>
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
              colors={c.degradado}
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
        {['Inicio', 'Presupuestos'].includes(pagina) && proximo}
        {esInicio && (
          <>
            <View style={{ ...fila, justifyContent: 'space-between', marginBottom: -8 }}>
              <Text style={t(19, 700)}>Movimientos recientes</Text>
              <Pressable
                accessibilityRole="button"
                onPress={verTodos}
                style={{ ...fila, minHeight: 44 }}
              >
                <Text style={t(14, 700, c.verde)}>Ver todos</Text>
                <ChevronRight size={16} color={c.verde} />
              </Pressable>
            </View>
            {historial(lista.slice(0, 3))}
          </>
        )}
        {pagina === 'Análisis' && (
          <Informes
            key={pagina + mes}
            datos={datos}
            mes={mes}
            c={c}
            oculto={oculto}
            privacidad={() => ocultar(!oculto)}
            historial={historial}
          />
        )}
        {pagina === 'Presupuestos' && (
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
  const altoFila = Math.min(53, Math.max(46, (height - 231) / 13))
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
            overflow: 'hidden',
            backgroundColor: c.hoja,
            borderTopRightRadius: 24,
            borderBottomRightRadius: 24,
          }}
        >
          <ScrollView contentContainerStyle={{ paddingBottom: 14 }}>
            <LinearGradient
              colors={c.degradado}
              start={{ x: 0, y: 0.7 }}
              end={{ x: 1, y: 0 }}
              style={{
                ...fila,
                paddingVertical: 18,
                paddingLeft: 18,
                paddingRight: 8,
                gap: 11,
                marginBottom: 6,
              }}
            >
              <View
                pointerEvents="none"
                style={{
                  position: 'absolute',
                  width: 170,
                  height: 170,
                  right: -35,
                  top: -44,
                  borderWidth: 1,
                  borderColor: '#FFFFFF21',
                  borderRadius: 100,
                }}
              />
              <Pressable
                onPress={() => navegar('Cuenta y acceso')}
                accessibilityRole="button"
                accessibilityLabel="Mi perfil"
                style={{ ...fila, gap: 12, flex: 1 }}
              >
                <View
                  style={{
                    ...centro,
                    width: u(51),
                    height: u(51),
                    borderRadius: 40,
                    backgroundColor: c.acento,
                  }}
                >
                  <UserRound size={u(29)} color="#13220F" strokeWidth={1.7} />
                </View>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={t(21, 700, 'white')}>Mi perfil</Text>
                  <Text style={t(14, 500, '#E7F0E6')}>Finanzas del Hogar</Text>
                </View>
              </Pressable>
              <Pressable
                style={{ ...centro, width: 46, height: 46 }}
                accessibilityRole="button"
                accessibilityLabel="Cerrar menú"
                onPress={() => mostrarMenu(false)}
              >
                <X size={24} color="white" />
              </Pressable>
            </LinearGradient>
            {grupos.map(([titulo, filas], i) => (
              <View
                key={i}
                style={{
                  marginHorizontal: u(13),
                  borderTopWidth: i ? 1 : 0,
                  borderColor: c.borde,
                  paddingTop: i ? 5 : 0,
                  paddingBottom: i === 2 ? 0 : 10,
                }}
              >
                {!!titulo && (
                  <Text style={{ ...t(16, 700, c.verde), paddingVertical: 7, paddingLeft: 10 }}>
                    {titulo}
                  </Text>
                )}
                {filas.map(([label, Icon]) => (
                  <Pressable
                    accessibilityRole="button"
                    key={label}
                    onPress={() => navegar(label)}
                    style={({ pressed }) => ({
                      ...fila,
                      minHeight: Math.max(46, altoFila - 2),
                      paddingHorizontal: u(12),

                      paddingVertical: 6,
                      gap: u(12),
                      backgroundColor:
                        pressed || (rutas[label] ?? label) === pagina ? c.menta : 'transparent',
                      borderRadius: u(15),
                    })}
                  >
                    <Icon
                      size={u(22)}
                      color={label === 'Premium' ? (dark ? '#EDC577' : '#90590C') : c.verde}
                      strokeWidth={1.65}
                    />
                    <Text
                      style={{
                        ...t(
                          16,
                          (rutas[label] ?? label) === pagina ? 700 : 500,
                          label === 'Premium' ? (dark ? '#EDC577' : '#855511') : c.tinta,
                        ),
                        flex: 1,
                      }}
                    >
                      {label}
                    </Text>
                    <ChevronRight size={16} strokeWidth={1.7} color={c.gris} />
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
    if (modal === 'Nuevo recurrente') {
      const p = { ...valores, id: 'plantilla-' + id.current++ }
      repetir((v) => guardarMovimiento(v, p))
      cambiarMes(p.mes)
      cerrarModal()
      return
    }
    if (esAgenda) {
      const m = { ...valores, id: previsto?.id ?? 'pr-' + id.current++ }
      programar((prev) => guardarMovimiento(prev, m))
      cambiarMes(m.mes)
      elegirDia(m.dia)
      archivar(false)
      cerrarModal()
      return
    }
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
            {modal === 'Copias de seguridad' && (
              <Text style={t(16, 400, c.gris)}>
                Esta demo no guarda copias ni sincroniza datos. Los cambios se pierden al recargar.
              </Text>
            )}
            {modal === 'Obtener Premium' && (
              <>
                <LinearGradient colors={c.degradado} style={{ padding: 20, borderRadius: 20, gap: 8 }}>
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
                <Text style={t(15, 400, c.gris)}>Vista previa · Sin cobros</Text>
                {accion('Seguir con el plan gratis', cerrarModal)}
              </>
            )}
            {modal === 'Apariencia' && (
              <>
                <Text style={t(15, 600, c.gris)}>Color de la app</Text>
                <View style={{ ...fila, gap: 10 }}>
                  {(['Verde', 'Azul'] as const).map((k) => (
                    <Pressable
                      accessibilityRole="radio"
                      accessibilityState={{ checked: k === color }}
                      key={k}
                      onPress={() => cambiarColor(k)}
                      style={{ flex: 1, gap: 9 }}
                    >
                      <LinearGradient
                        colors={paleta(k, dark).degradado}
                        style={{ padding: 12, borderRadius: 16, minHeight: 86 }}
                      >
                        <Text style={t(13, 500, 'white')}>Saldo disponible</Text>
                        <View
                          style={{
                            backgroundColor: paleta(k, dark).acento,
                            height: 8,
                            width: '64%',
                            borderRadius: 6,
                            marginTop: 11,
                          }}
                        />
                      </LinearGradient>
                      <View style={{ ...fila, ...centro, gap: 6 }}>
                        <Text style={t(16, 600)}>{k}</Text>
                        {k === color && <Check color={c.verde} size={18} />}
                      </View>
                    </Pressable>
                  ))}
                </View>
                <Text style={t(15, 600, c.gris)}>Modo</Text>
              </>
            )}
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
            {previsto &&
              ['Pago pendiente', 'Eliminar recordatorio', 'Confirmar pago'].includes(modal) && (
                <>
                  <Text style={t(19, 600)}>
                    {previsto.nombre} · {fechaTexto(previsto.mes, previsto.dia)}
                  </Text>
                  <Text style={t(26, 700, c.verde)}>{dinero(previsto.monto)}</Text>
                  {modal === 'Pago pendiente' ? (
                    oculto ? (
                      accion('Mostrar montos', () => ocultar(false))
                    ) : (
                      <>
                        <Text style={t(15, 400, c.gris)}>Ya está descontado del disponible.</Text>
                        {accion('Marcar como pagado', () => abrir('Confirmar pago'))}
                        {accion('Editar o posponer', () => editarPago(previsto))}
                        <Pressable
                          accessibilityRole="button"
                          onPress={() => abrir('Eliminar recordatorio')}
                          style={{ ...centro, minHeight: 48 }}
                        >
                          <Text style={t(16, 600, dark ? '#FFACAC' : '#AA2532')}>
                            Eliminar recordatorio
                          </Text>
                        </Pressable>
                      </>
                    )
                  ) : modal === 'Confirmar pago' ? (
                    <>
                      <Text style={t(16)}>
                        Se registrará un gasto en {previsto.cuenta ?? principal} con la fecha indicada.
                      </Text>
                      {accion('Confirmar pago', () => {
                        cambiar((prev) => registrarPago(prev, previsto))
                        cerrarModal()
                        archivar(true)
                      })}
                    </>
                  ) : (
                    <>
                      <Text style={t(16)}>¿Quitar este pago del calendario y del saldo reservado?</Text>
                      {accion('Sí, eliminar', () => {
                        programar((prev) => eliminarMovimiento(prev, previsto.id))
                        cerrarModal()
                      })}
                    </>
                  )}
                </>
              )}
            {modal === 'Cerrar demo' && (
              <Text style={t(16)}>Se borrarán todos los cambios de prueba.</Text>
            )}
            {modal === 'Cerrar demo' &&
              accion('Cerrar demostración', () => {
                cerrarModal()
                cerrar(true)
                cambiar(demo)
                elegirDia(18)
                filtrar('')
                buscar('')
                verTipo('')
                ajustar({})
                actualizar([])
                ponerCuentas([principal])
                transferencias([])
                actualizarMetas([])
                actualizarFondos({ CLP: 0, USD: 0 })
                personalizar([])
                repetir([])
                programar(previstos)
                escoger(undefined)
                fijarCuenta('')
                archivar(false)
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
                    {categoria(detalle)} · {detalle.cuenta ?? principal} ·{' '}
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
                    {detalle.pagoId ? (
                      <Text style={t(15, 400, c.gris)}>
                        Al eliminar el gasto, el pago volverá a pendientes.
                      </Text>
                    ) : detalle.id.startsWith('mensual-') ? (
                      <Text style={t(14, 500, c.gris)}>
                        Movimiento mensual. Para corregirlo, elimínalo y vuelve a registrarlo.
                      </Text>
                    ) : detalle.deudaId ? (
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
                    <Text style={t(16)}>¿Eliminar este movimiento y actualizar los saldos?</Text>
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
            {(esAgenda ||
              modal === 'Nuevo recurrente' ||
              modal === 'Registrar movimiento' ||
              modal === 'Editar movimiento') && (
              <Editor
                key={modal}
                actual={esAgenda ? previsto : modal === 'Editar movimiento' ? detalle : undefined}
                mes={mes}
                dia={dia}
                oscuro={dark}
                guardar={guardar}
                programado={esAgenda}
                plantilla={modal === 'Nuevo recurrente'}
                extras={extras}
                cuentas={cuentas}
                c={c}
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
            minHeight: Math.max(56, u(64)),
            justifyContent: 'space-between',
          }}
        >
          {icono('Abrir menú', Menu, () => mostrarMenu(true), 26)}
          <View style={{ ...fila, flex: 1, gap: u(8) }}>
            {(esInicio || enCal) && width >= 340 && marca(36)}
            <Text style={{ ...t(17, 700), flex: 1 }}>{esInicio ? 'Finanzas\ndel Hogar' : pagina}</Text>
          </View>
          {(esInicio || width >= 360) && premium(true)}
          {icono('Recordatorios', Bell, () => navegar('Recordatorios'))}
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
          azul={c.azul}
          reducido={reducido}
          oscuro={dark}
        />
        <View
          style={{
            ...fila,
            paddingVertical: 6,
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
                } else navegar(label)
              }}
              style={{
                ...centro,
                flex: i === 1 ? 1.4 : i === 2 ? 0.83 : 1,
                minHeight: Math.max(48, u(52)),
                gap: 3,
                borderRadius: 16,
                backgroundColor: pagina === label ? c.menta : 'transparent',
              }}
            >
              {i === 2 ? (
                <LinearGradient
                  colors={c.azul ? ['#B5E4FE', '#87B5E7'] : ['#95EF5B', '#5DD62C']}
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
