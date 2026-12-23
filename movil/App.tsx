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
  Crown,
  ScanLine,
  Users,
  Settings,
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
  Tag,
  Sun,
  ShieldCheck,
  CloudUpload,
  GraduationCap,
  UserRound,
  LogOut,
  Check,
  Wallet,
  type LucideIcon,
} from 'lucide-react-native'
import { Calendario } from './Calendario'
import { demo, periodo, pesos, resumen, type Movimiento } from './finanzas'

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
      ['Deudas y préstamos', Database],
      ['Escáner inteligente', ScanLine],
      ['Informes', ChartNoAxesColumn],
    ],
  ],
  [
    'Preferencias',
    [
      ['Mi hogar', Users],
      ['Configuración', Settings],
      ['Ayuda', GraduationCap],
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
  ['Análisis', ChartNoAxesColumn],
]
const tipos: Record<string, [LucideIcon, string, string]> = {
  'Trabajo extra': [BriefcaseBusiness, '#D5F9E9', '#064B39'],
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
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={0.6}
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
  const [menu, mostrarMenu] = useState(false)
  const [pagina, ir] = useState('Calendario')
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
  const [tipo, clasificar] = useState<Movimiento['tipo']>('gasto')
  const [monto, escribir] = useState('')
  const [nombre, nombrar] = useState('')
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
  const reserva = mes === 1 ? 50000 : 0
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
      <Icon size={u(dimension)} strokeWidth={2} color={c.tinta} />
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
    if (programa.includes(destino)) ir(destino)
    else abrir(destino)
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
      colors={['#087355', '#005640', '#003C31']}
      start={{ x: 0, y: 0 }}
      end={{ x: 0.75, y: 1 }}
      style={{ borderRadius: u(19), paddingHorizontal: u(20), paddingTop: u(12), paddingBottom: u(16) }}
    >
      <View style={{ position: 'absolute', right: 0, top: u(27), width: '38%', height: u(104) }}>
        <Casa />
      </View>
      <View style={{ ...fila, minHeight: 44 }}>
        <Text style={t(18, 500, 'white')}>Disponible para gastar</Text>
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
          ...t(Math.abs(disponible) > 9999999 ? 34 : 45, 800, 'white'),
          marginTop: -5,
          maxWidth: '83%',
          lineHeight: u(55),
        }}
      >
        {dinero(disponible)}
      </Text>
      <View style={{ height: 1, backgroundColor: '#9BCCB9', marginVertical: u(14) }} />
      <View style={{ ...fila, alignItems: 'stretch' }}>
        {(
          [
            ['Ingresos', ingresos, ArrowDown, '#80EFBF'],
            ['Gastos', gastos, ArrowUpRight, '#FFC2A8'],
          ] as const
        ).map(([label, n, Icon, color], i) => (
          <View
            key={label}
            style={{ flex: 1, borderLeftWidth: i, borderColor: '#92BFAD', paddingLeft: i ? u(20) : 0 }}
          >
            <View style={{ ...fila, gap: u(7) }}>
              <Icon size={u(23)} color={color} strokeWidth={3} />
              <Text style={t(16, 500, 'white')}>{label}</Text>
            </View>
            <Text
              adjustsFontSizeToFit
              numberOfLines={1}
              style={{ ...t(n > 9999999 ? 17 : 22, 700, 'white'), paddingLeft: u(n > 999999 ? 0 : 26) }}
            >
              {dinero(n)}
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
      <CalendarDays size={u(30)} color={c.verde} strokeWidth={1.8} />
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
                gap: u(12),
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
                  borderRadius: 40,
                }}
              >
                <Icon size={u(23)} strokeWidth={1.9} color={stroke} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={t(16, 600)}>{m.nombre}</Text>
                <Text style={t(14, 400, c.gris)}>{fecha(m.dia)}</Text>
              </View>
              <Text style={t(17, 600, ingreso ? c.verde : c.tinta)}>
                {oculto ? '' : ingreso ? '+' : '−'}
                {dinero(m.monto)}
              </Text>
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
    'Mi hogar':
      'Las finanzas compartidas estarán disponibles con invitación y consentimiento. Esta prueba es individual.',
    'Escáner inteligente':
      'La cámara, la galería y el reconocimiento de boletas se integrarán más adelante. No se envían fotos.',
    'Transferir dinero':
      'Las transferencias entre cuentas propias no alterarán tus ingresos ni gastos. Función en preparación.',
    'Copias de seguridad':
      'Esta demostración utiliza datos ficticios en memoria. La versión móvil todavía no importa ni exporta respaldos.',
    'Ayuda y aprendizaje':
      'Elige una fecha y pulsa + para registrar un ejemplo. Los círculos con signo + y − indican ingresos y gastos. Pulsa sus tarjetas para filtrar. El ojo oculta los montos y las flechas cambian de mes. Los ejemplos se reinician al recargar.',
    'Mi cuenta': 'Perfil de demostración. No hay ninguna cuenta de Google conectada.',
    'Cerrar sesión': 'Se borrarán los cambios temporales y se cerrará la demostración.',
    'Seguridad y privacidad':
      'Los datos de este prototipo son ficticios. No ingreses información personal. Esta versión no guarda ni sincroniza movimientos.',
  }
  const esInicio = pagina === 'Inicio'
  const pantalla = enCal ? (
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
          style={{ ...fila, backgroundColor: c.menta, borderRadius: 30, minHeight: 44, gap: u(14) }}
        >
          {icono('Mes anterior', ChevronLeft, () => cambiarMes(mes - 1), 22)}
          <Text style={t(20, 700)}>{mesTexto}</Text>
          {icono('Mes siguiente', ChevronRight, () => cambiarMes(mes + 1), 22)}
        </View>
      </View>
      {esInicio && balance}
      {(esInicio || pagina === 'Mis cuentas') && (
        <View style={{ ...caja, padding: 16, gap: 10 }}>
          {(
            [
              ['Saldo total', saldo],
              ['Pagos pendientes', -pendientes],
              ['Ahorro reservado', -reserva],
            ] as const
          ).map(([k, v]) => (
            <View key={k} style={{ ...fila, justifyContent: 'space-between' }}>
              <Text style={t(15, 500, c.gris)}>{k}</Text>
              <Text style={t(16, 700)}>{dinero(v)}</Text>
            </View>
          ))}
          {pagina === 'Mis cuentas' ? (
            <>
              {accion('Transferir dinero', () => abrir('Transferir dinero'))}
              <Text style={t(14, 400, c.gris)}>Cuenta principal de demostración</Text>
            </>
          ) : (
            accion('Ver calendario', () => ir('Calendario'))
          )}
        </View>
      )}
      {pagina === 'Movimientos' && (
        <>
          <TextInput
            value={busqueda}
            onChangeText={buscar}
            placeholder="Buscar movimiento"
            accessibilityLabel="Buscar movimiento"
            placeholderTextColor={c.gris}
            style={{ ...t(16), ...caja, padding: 14 }}
          />
          <View style={fila}>
            {['', 'ingreso', 'gasto'].map((v, i) => (
              <Pressable
                accessibilityRole="button"
                key={v}
                onPress={() => verTipo(v)}
                style={{
                  ...centro,
                  flex: 1,
                  minHeight: 44,
                  backgroundColor: tipoLista === v ? c.menta : c.hoja,
                  borderRadius: 16,
                }}
              >
                <Text style={t(15, 600, c.verde)}>{['Todos', 'Ingresos', 'Gastos'][i]}</Text>
              </Pressable>
            ))}
          </View>
        </>
      )}

      {['Inicio', 'Planificar', 'Recordatorios'].includes(pagina) && proximo}
      {esInicio && (
        <Text style={{ ...t(20, 700), marginTop: 2, marginBottom: -5 }}>Movimientos recientes</Text>
      )}
      {['Inicio', 'Movimientos'].includes(pagina) &&
        historial(
          esInicio
            ? lista.slice(0, 3)
            : lista.filter(
                (m) =>
                  (!tipoLista || tipoLista === m.tipo) &&
                  m.nombre.toLowerCase().includes(busqueda.trim().toLowerCase()),
              ),
        )}
      {['Análisis', 'Categorías', 'Planificar'].includes(pagina) && (
        <View style={{ ...caja, padding: 18, gap: 14 }}>
          <Text style={t(19, 700)}>
            {pagina === 'Planificar' ? 'Balance del mes' : 'Gastos por categoría'}
          </Text>
          {pagina === 'Planificar' ? (
            (
              [
                ['Saldo anterior', inicial],
                ['Ingresos', ingresos],
                ['Gastos', gastos],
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
            ))
          ) : !gastos ? (
            <Text style={t(15)}>Sin gastos registrados.</Text>
          ) : (
            Array.from(new Set(lista.filter((m) => m.tipo === 'gasto').map((m) => m.nombre))).map(
              (k) => {
                const n = lista
                  .filter((m) => m.tipo === 'gasto' && m.nombre === k)
                  .reduce((sum, m) => sum + m.monto, 0)
                return (
                  <View key={k} style={{ gap: 8 }}>
                    <View style={fila}>
                      <Text style={{ ...t(16), flex: 1 }}>{k}</Text>
                      <Text style={t(16, 600)}>{dinero(n)}</Text>
                    </View>
                    {!oculto && (
                      <View style={{ height: 9, backgroundColor: c.menta, borderRadius: 6 }}>
                        <View
                          style={{
                            height: 9,
                            backgroundColor: c.verde,
                            borderRadius: 6,
                            width: `${(n / gastos) * 100}%`,
                          }}
                        />
                      </View>
                    )}
                  </View>
                )
              },
            )
          )}
        </View>
      )}
      {pagina === 'Deudas y préstamos' && (
        <Text style={t(16)}>Sin deudas registradas en la demostración.</Text>
      )}
    </>
  )
  const altoFila = Math.min(60, Math.max(48, (height - 276) / 11))
  const premium = (compacto: boolean) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Obtener Premium"
      onPress={() => navegar('Obtener Premium')}
      style={{ justifyContent: 'center', minHeight: 44, marginBottom: compacto ? 0 : 10 }}
    >
      <LinearGradient
        colors={['#FFEBA4', '#FFC949']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          ...fila,
          justifyContent: 'center',
          borderRadius: compacto ? 20 : 15,
          paddingHorizontal: compacto ? u(9) : 15,
          gap: 6,
          minHeight: compacto ? 36 : 48,
        }}
      >
        <Crown color="#543807" size={compacto ? 17 : 22} />
        <Text style={t(compacto ? 13 : 16, 700, '#402D05')}>
          {compacto && (width < 355 || fontScale > 1.1) ? 'Premium' : 'Obtener Premium'}
        </Text>
      </LinearGradient>
    </Pressable>
  )
  const drawer = (
    <Modal visible={menu} transparent animationType="fade" onRequestClose={() => mostrarMenu(false)}>
      <View style={{ flex: 1, backgroundColor: 'rgba(9,27,25,.48)', flexDirection: 'row' }}>
        <SafeAreaView
          style={{
            width: '81%',
            maxWidth: 415,
            backgroundColor: c.hoja,
            borderTopRightRadius: 24,
            borderBottomRightRadius: 24,
          }}
        >
          <ScrollView
            contentContainerStyle={{ paddingHorizontal: u(14), paddingTop: 20, paddingBottom: 12 }}
          >
            <View style={{ ...fila, paddingLeft: u(9), gap: u(13), marginBottom: u(19) }}>
              {marca(56)}
              <Text style={{ ...t(22, 700), flex: 1 }}>{'Finanzas\ndel Hogar'}</Text>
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
                        paddingHorizontal: u(13),
                        paddingVertical: 6,
                        gap: u(18),
                        backgroundColor:
                          pressed || (rutas[label] ?? label) === pagina ? c.menta : 'transparent',
                        borderRadius: u(15),
                      })}
                    >
                      <Icon size={u(25)} color={c.verde} strokeWidth={1.9} />
                      <Text style={{ ...t(16.5, 400), flex: 1 }}>{label}</Text>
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
  const entrada = {
    ...t(17),
    backgroundColor: c.fondo,
    borderWidth: 1,
    borderColor: c.borde,
    padding: 14,
    borderRadius: 12,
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
                nombrar('')
                escribir('')
                seleccionar(undefined)
                ir('Inicio')
                elegir(1)
                ocultar(false)
              })}
            {modal === 'Detalle del movimiento' && detalle && (
              <>
                <Text style={t(18, 600)}>
                  {detalle.nombre} · {fecha(detalle.dia)}
                </Text>
                <Text style={t(26, 700, c.verde)}>
                  {detalle.tipo === 'gasto' ? 'Gasto' : 'Ingreso'} · {dinero(detalle.monto)}
                </Text>
              </>
            )}
            {modal === 'Registrar movimiento' && (
              <>
                <Text style={t(15, 400, c.gris)}>
                  Demostración · {dia} de {mesTexto}. Usa solo datos ficticios.
                </Text>
                <View style={{ ...fila, gap: 10 }}>
                  {(['gasto', 'ingreso'] as const).map((v) => (
                    <Pressable
                      key={v}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: tipo === v }}
                      onPress={() => clasificar(v)}
                      style={{
                        ...centro,
                        flex: 1,
                        borderRadius: 14,
                        backgroundColor: tipo === v ? c.menta : c.fondo,
                        minHeight: 48,
                      }}
                    >
                      <Text style={t(17, 600)}>{v === 'gasto' ? 'Gasto' : 'Ingreso'}</Text>
                    </Pressable>
                  ))}
                </View>
                <TextInput
                  style={entrada}
                  placeholderTextColor={c.gris}
                  accessibilityLabel="Concepto"
                  placeholder="Concepto"
                  value={nombre}
                  onChangeText={nombrar}
                  maxLength={32}
                />
                <TextInput
                  style={entrada}
                  placeholderTextColor={c.gris}
                  accessibilityLabel="Monto"
                  placeholder="Monto en pesos"
                  keyboardType="number-pad"
                  maxLength={8}
                  value={monto}
                  onChangeText={escribir}
                />
                {accion(
                  'Guardar ejemplo',
                  () => {
                    cambiar([
                      {
                        id: String(id.current++),
                        nombre: nombre.trim(),
                        monto: Number(monto),
                        tipo,
                        mes,
                        dia,
                      },
                      ...datos,
                    ])
                    cerrarModal()
                    filtrar('')
                    ir('Calendario')
                  },
                  !!nombre.trim() && /^[1-9]\d{0,7}$/.test(monto),
                )}
                <View style={{ ...fila, justifyContent: 'space-around' }}>
                  {(
                    [
                      ['Escáner inteligente', ScanLine],
                      ['Transferir dinero', ArrowLeftRight],
                    ] as const
                  ).map(([label, Icon]) => (
                    <Pressable
                      key={label}
                      accessibilityRole="button"
                      onPress={() => abrir(label)}
                      style={{ ...centro, minHeight: 50, flex: 1, gap: 4 }}
                    >
                      <Icon color={c.verde} />
                      <Text style={t(13, 600, c.verde)}>{label}</Text>
                    </Pressable>
                  ))}
                </View>
              </>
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
            {(esInicio || enCal) && width >= 380 && marca(34)}
            <Text style={{ ...t(17, 700), flex: 1 }}>{esInicio ? 'Finanzas\ndel Hogar' : pagina}</Text>
          </View>
          {premium(true)}
          {icono('Recordatorios', Bell, () => ir('Recordatorios'))}
        </View>
        <ScrollView
          key={pagina}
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
                  nombrar('')
                  escribir('')
                  clasificar('gasto')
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
                  <Plus color="#08241A" size={u(30)} strokeWidth={2.6} />
                </LinearGradient>
              ) : (
                <>
                  <Icon color={c.verde} size={u(24)} strokeWidth={1.9} />
                  <Text
                    adjustsFontSizeToFit
                    numberOfLines={1}
                    style={t(fontScale > 1.15 ? 10 : 12.3, 500)}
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
