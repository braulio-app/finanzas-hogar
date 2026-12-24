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
import { Saldo, ResumenInicio } from './Portada'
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
  HeartPulse,
  GraduationCap,
  Tickets,
  SlidersHorizontal,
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
import { Entrada, Saludo, useApertura } from './Apertura'
import { paleta, type Color } from './tema'
import {
  principal,
  normalizar,
  categoria,
  apuntes,
  libroDe,
  posicion,
  comprobarFondos,
  hoyDemo,
  vencido,
  type Libro,
  type Libros,
  type Moneda,
  type Cambio,
  registrarPago,
} from './finanzas'
import { Cuentas } from './Cuentas'
import { Informes } from './Informes'
import { abonar, planInicial } from './finanzas'
import { Deudas } from './Gestion'
import { Plan, Seccion, secciones } from './Secciones'
import { Calendario } from './Calendario'
import { Categorias, Recurrentes, Metas, type Meta } from './Organizar'
import { Monedas } from './Monedas'
import { Divisa, formato } from './Divisa'
import { registrarMes } from './finanzas'
import { Editor } from './Editor'
import {
  guardarMovimiento,
  eliminarMovimiento,
  fechaTexto,
  periodo,
  meses,
  resumen,
  type Movimiento,
} from './finanzas'

const logo = require('./assets/logo.png')
const grupos: [string, [string, LucideIcon][]][] = [
  [
    'Finanzas',
    [
      ['Mis cuentas', Wallet],
      ['Mis monedas', Coins],
      ['Deudas', Landmark],
      ['Préstamos', HandCoins],
    ],
  ],
  [
    'Planificación',
    [
      ['Presupuestos', PiggyBank],
      ['Metas de ahorro', Target],
      ['Recordatorios', Bell],
      ['Movimientos recurrentes', Repeat2],
    ],
  ],
  [
    'Configuración',
    [
      ['Categorías', Tag],
      ['Ajustes', Settings2],
      ['Ayuda', BookOpen],
      ['Premium', Crown],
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
  Alimentación: [ShoppingBasket, '#FFF1CA', '#815A0C'],
  Vivienda: [House, '#E0E9F6', '#30598D'],
  Servicios: [Zap, '#F1E6FF', '#5E4295'],
  Salud: [HeartPulse, '#FBE4EA', '#96354C'],
  Educación: [GraduationCap, '#D9F1FD', '#1A5366'],
  Ocio: [Tickets, '#F1E6FF', '#623990'],
  Otros: [Tag, '#E5EAEF', '#3A5264'],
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
function Hogar() {
  const { width, height, fontScale } = useWindowDimensions()
  const [modo, tema] = useState<(typeof opciones)[number]>('Sistema')
  const sistema = useColorScheme()
  const dark = modo === 'Sistema' ? sistema === 'dark' : modo === 'Oscuro'
  const [color, cambiarColor] = useState<Color>('Verde')
  const c = paleta(color, dark)
  const { apertura, reducido } = useApertura()
  const [contadorTerminado, terminarContador] = useState(-1)
  useEffect(() => {
    const timer = setTimeout(() => terminarContador(apertura), 800)
    return () => clearTimeout(timer)
  }, [apertura])
  const [menu, mostrarMenu] = useState(false)
  const [pagina, ir] = useState('Inicio')
  const [moneda, seleccionarMoneda] = useState<Moneda>('CLP')
  const [preferida, preferir] = useState<Moneda>('CLP')
  const [libros, actualizarLibros] = useState<Libros>({})
  const [cambios, guardarCambios] = useState<Cambio[]>([])
  const [errorSaldo, avisarSaldo] = useState('')
  const libro = libroDe(libros, moneda)
  const { datos, cuentas, traspasos, deudas, planes, plantillas } = libro
  const fx = apuntes(cambios, moneda)
  function campo<K extends keyof Libro>(k: K) {
    return (valor: Libro[K] | ((prev: Libro[K]) => Libro[K])) =>
      actualizarLibros((prev) => {
        const base = libroDe(prev, moneda)
        return {
          ...prev,
          [moneda]: { ...base, [k]: typeof valor === 'function' ? valor(base[k]) : valor },
        }
      })
  }
  const ajustar = campo('planes'),
    actualizar = campo('deudas'),
    programar = campo('agenda'),
    repetir = campo('plantillas'),
    ponerCuentas = campo('cuentas'),
    transferencias = campo('traspasos')
  function cambiar(nuevos: Movimiento[]) {
    try {
      comprobarFondos(cuentas, nuevos, traspasos, fx)
    } catch {
      avisarSaldo('La operación dejaría una transferencia sin fondos. Revisa tus traspasos.')
      return false
    }
    avisarSaldo('')
    campo('datos')(nuevos)
    return true
  }
  const [cuenta, fijarCuenta] = useState('')
  const [metas, actualizarMetas] = useState<Meta[]>([])
  const [fondos, actualizarFondos] = useState<Partial<Record<Moneda, number>>>({})
  const [extras, personalizar] = useState<string[]>([])

  const [previsto, escoger] = useState<Movimiento>()
  const [archivo, archivar] = useState(false)

  const [dia, elegirDia] = useState(18)
  const [filtro, filtrar] = useState('')
  const [rubro, filtrarRubro] = useState('')
  const [anio, verAnio] = useState(2026)
  const [aviso, notificar] = useState<{ id: string; mensaje: string }>()
  useEffect(() => {
    if (!aviso) return
    const timer = setTimeout(() => notificar(undefined), 2100)
    return () => clearTimeout(timer)
  }, [aviso])
  const [busqueda, buscar] = useState('')
  const [tipoLista, verTipo] = useState('')
  const [modal, abrir] = useState('')
  const [oculto, ocultar] = useState(false)
  const [mes, elegir] = useState(1)
  function cambiarMes(n: number) {
    elegir(n)
    filtrarRubro('')
    elegirDia(Math.min(dia, periodo(n).dias))
    filtrar('')
  }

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
  const { importe } = formato(moneda)
  const dinero = (n: number) => (oculto ? '••••••' : importe(n))
  const { lista } = resumen(datos, mes)
  const mesTexto = periodo(mes).titulo
  const enCal = pagina === 'Calendario'
  const plan =
    planes[mes] ??
    (moneda === 'CLP' ? planInicial(mes) : { meta: 0, reserva: 0, limites: new Map<string, number>() })
  const reserva = plan.reserva
  const { saldo, disponible, pendientes, pagos, real, corte, cambioActual, proyeccion } = posicion(
    libro,
    mes,
    reserva,
    fx,
  )
  const { ingresos, gastos, inicial } = real
  const pago = pagos[0]
  const anteriorFX = fx.filter((x) => x.mes < mes).reduce((s, x) => s + x.neto, 0)
  const ajusteFX = cambioActual - anteriorFX
  const tituloSaldo =
    mes > hoyDemo.mes
      ? 'Proyección'
      : mes === hoyDemo.mes
        ? 'Disponible al ' + fechaTexto(corte.mes, corte.dia)
        : 'Disponible al cierre'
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
    avisarSaldo('')
    notificar(undefined)
    if (destino === 'Movimientos') {
      filtrarRubro('')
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
        <Text style={t(16, 700)}>{vencido(pago) ? 'Pago vencido' : 'Próximo pago'}</Text>
        <Text style={t(15, 400, c.gris)}>
          {pago.nombre} · {fechaTexto(pago.mes, pago.dia)}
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
          const clave = m.categoria?.trim() || m.nombre
          const [Icon, bg, stroke] = Object.hasOwn(tipos, clave)
            ? tipos[clave]
            : Object.hasOwn(tipos, categoria(m))
              ? tipos[categoria(m)]
              : [m.categoria ? Tag : Wallet, c.menta, c.verde]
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
                  {categoria(m) !== m.nombre ? ' · ' + categoria(m) : ''}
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
  function verPago(m: Movimiento) {
    escoger(m)
    abrir('Pago pendiente')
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
  const rubros = [...new Set(lista.map(categoria))].sort((a, b) => a.localeCompare(b, 'es'))
  const visibles = lista.filter(
    (m) =>
      (!tipoLista || tipoLista === m.tipo) &&
      (!rubro || categoria(m) === rubro) &&
      (!cuenta || (m.cuenta ?? principal) === cuenta) &&
      normalizar(m.nombre + ' ' + categoria(m)).includes(normalizar(busqueda)),
  )
  const resumenVisible = resumen(visibles, mes)
  const verTodos = () => {
    filtrarRubro('')
    fijarCuenta('')
    verTipo('')
    buscar('')
    ir('Movimientos')
  }

  const abrirPeriodo = () => {
    verAnio(2026 + Math.floor(mes / 12))
    abrir('Elegir mes')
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
        libros={libros}
        cambios={cambios}
        guardarCambios={guardarCambios}
        nuevoId={() => 'cambio-' + id.current++}
        preferida={preferida}
        preferir={preferir}
        usar={(m) => {
          seleccionarMoneda(m)
          fijarCuenta('')
          filtrar('')
          filtrarRubro('')
          verTipo('')
          buscar('')
          desplegar(false)
          archivar(false)
          escoger(undefined)
          seleccionar(undefined)
          navegar('Inicio')
        }}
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
          <Text style={t(16, 500, c.gris)}>Demo 3.1 · Sin cuenta conectada</Text>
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
          return cambiar(abonar(datos, d, n, f, clave))
        }}
      />
    ) : secciones.includes(pagina) ? (
      <Seccion key={pagina} pagina={pagina} c={c} oculto={oculto} privacidad={() => ocultar(!oculto)} />
    ) : enCal ? (
      <Calendario
        c={c}
        pagos={pagos.filter((p) => p.mes === mes)}
        recordar={() => editarPago()}
        verPago={verPago}
        registrar={registrar}
        mes={mes}
        dia={dia}
        lista={lista}
        dark={dark}
        oculto={oculto}
        abrirMes={abrirPeriodo}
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
        <View style={{ ...fila, justifyContent: 'space-between', minHeight: 44 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Elegir mes"
            onPress={abrirPeriodo}
            style={{ ...fila, gap: 7, minHeight: 44, flexShrink: 1 }}
          >
            <Text style={t(21, 700)}>{mesTexto}</Text>
            <ChevronDown color={c.gris} size={17} />
          </Pressable>
          <View
            style={{
              ...fila,
              backgroundColor: c.hoja,
              borderRadius: 22,
              borderColor: c.borde,
              borderWidth: 1,
            }}
          >
            {icono('Mes anterior', ChevronLeft, () => cambiarMes(mes - 1), 20)}
            <View style={{ width: 1, height: 17, backgroundColor: c.borde }} />
            {icono('Mes siguiente', ChevronRight, () => cambiarMes(mes + 1), 20)}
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
            registrar={(p) => cambiar(registrarMes(datos, p, mes))}
            quitar={(p) => repetir((v) => eliminarMovimiento(v, p.id))}
          />
        )}
        {esInicio && (
          <Saldo
            {...comunes}
            mes={mes}
            disponible={disponible}
            ingresos={ingresos}
            gastos={gastos}
            apertura={apertura}
            reducido={contadorTerminado === apertura ? true : reducido}
            desglose={desglose}
            alternar={() => desplegar(!desglose)}
            ver={(tipo) => {
              verTodos()
              verTipo(tipo)
            }}
          />
        )}
        {esInicio && desglose && (
          <View style={{ ...caja, padding: 16, gap: 12 }}>
            {(
              [
                ['Saldo anterior', inicial + anteriorFX, Wallet],
                ['Balance del mes', ingresos - gastos, ArrowLeftRight],
                ['Cambio de moneda', ajusteFX, Coins],
                ['Saldo total', saldo, Database],
                ['Pagos pendientes', -pendientes, CalendarDays],
                ['Ahorro reservado', -reserva, PiggyBank],
                [tituloSaldo, disponible, Check],
                ['Proyección al cierre', proyeccion, CalendarDays],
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
            corte={corte}
            cambios={fx}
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
                  <Text style={t(15, 500, c.gris)}>Por pagar hasta este mes</Text>
                  <Text style={t(29, 700)}>{dinero(pendientes)}</Text>
                  {pagos.map((m) => (
                    <Pressable
                      key={m.id}
                      accessibilityRole="button"
                      onPress={() => verPago(m)}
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
                          {vencido(m) ? 'Vencido · ' : ''}
                          {m.mes === mes ? fecha(m.dia) : fechaTexto(m.mes, m.dia)}
                          {categoria(m) !== m.nombre ? ' · ' + categoria(m) : ''}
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
        {['Movimientos', 'Análisis'].includes(pagina) &&
          lista.some(
            (item) => item.mes > hoyDemo.mes || (item.mes === hoyDemo.mes && item.dia > hoyDemo.dia),
          ) && <Text style={t(14, 500, c.gris)}>Este mes incluye movimientos con fecha futura.</Text>}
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
              {!!rubros.length &&
                icono(
                  'Filtrar por categoría',
                  SlidersHorizontal,
                  () => abrir('Filtrar por categoría'),
                  20,
                )}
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
            {!!rubro && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Quitar filtro de categoría"
                onPress={() => filtrarRubro('')}
                style={{
                  ...fila,
                  alignSelf: 'flex-start',
                  gap: 8,
                  paddingHorizontal: 14,
                  borderRadius: 20,
                  minHeight: 44,
                  backgroundColor: c.menta,
                }}
              >
                <Tag color={c.verde} size={17} />
                <Text style={{ ...t(15, 600, c.verde), flexShrink: 1 }}>{rubro}</Text>
                <X size={17} color={c.verde} />
              </Pressable>
            )}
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
        {esInicio && (
          <ResumenInicio
            c={c}
            oculto={oculto}
            pago={pagos[0]}
            lista={real.lista}
            plan={plan}
            navegar={navegar}
          />
        )}
        {pagina === 'Presupuestos' && proximo}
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
            {historial(real.lista.slice(0, 3))}
          </>
        )}
        {pagina === 'Análisis' && (
          <Informes
            reducido={reducido}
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
              lista={real.lista}
              plan={plan}
              guardar={(v) => ajustar((prev) => ({ ...prev, [mes]: v }))}
              oculto={oculto}
              privacidad={() => ocultar(!oculto)}
            />
            <View style={{ ...caja, padding: 18, gap: 14 }}>
              <Text style={t(19, 700)}>Balance del mes</Text>
              {(
                [
                  ['Saldo anterior', inicial + anteriorFX],
                  ['Ingresos', ingresos],
                  ['Gastos', -gastos],
                  ['Cambio de moneda', ajusteFX],
                  ['Saldo total', saldo],
                  ['Pagos pendientes', -pendientes],
                  ['Ahorro reservado', -reserva],
                  [tituloSaldo, disponible],
                  ['Proyección al cierre', proyeccion],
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
  const premium = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Obtener Premium"
      onPress={() => navegar('Obtener Premium')}
      style={{ ...centro, minWidth: 44, minHeight: 46 }}
    >
      <View
        style={{
          ...fila,
          gap: 5,
          backgroundColor: dark ? '#302A1F' : '#FAF2DE',
          paddingHorizontal: 9,
          paddingVertical: 7,
          borderRadius: 18,
        }}
      >
        <Crown color={dark ? '#F1CD84' : '#865D1D'} size={16} strokeWidth={1.8} />
        {esInicio && width >= 455 && fontScale < 1.15 && (
          <Text style={t(12, 600, dark ? '#F4DC9D' : '#79531B')}>Premium</Text>
        )}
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
                  <Text style={t(14, 500, '#E7F0E6')}>Cuenta y acceso</Text>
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
                  <Text
                    style={{
                      ...t(13, 700, c.gris),
                      textTransform: 'uppercase',
                      letterSpacing: 1.2,
                      paddingVertical: 9,
                      paddingLeft: 10,
                    }}
                  >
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
  const cerrarModal = () => {
    avisarSaldo('')
    abrir('')
  }
  function guardar(valores: Omit<Movimiento, 'id'>) {
    if (modal === 'Nuevo recurrente') {
      const p = { ...valores, id: 'plantilla-' + id.current++ }
      repetir((v) => guardarMovimiento(v, p))
      cambiarMes(p.mes)
      cerrarModal()
      return true
    }
    if (esAgenda) {
      const m = { ...valores, id: previsto?.id ?? 'pr-' + id.current++ }
      programar((prev) => guardarMovimiento(prev, m))
      cambiarMes(m.mes)
      elegirDia(m.dia)
      archivar(false)
      cerrarModal()
      return true
    }
    const editando = modal === 'Editar movimiento'
    if (editando && !detalle) return false
    const registro = { ...valores, id: editando ? detalle!.id : 'local-' + id.current++ }
    if (!cambiar(guardarMovimiento(datos, registro))) return false
    elegir(registro.mes)
    elegirDia(registro.dia)
    buscar('')
    verTipo('')
    filtrar('')
    cerrarModal()
    seleccionar(undefined)
    filtrarRubro('')
    if (cuenta && cuenta !== (registro.cuenta ?? principal)) fijarCuenta('')
    notificar({
      id: registro.id,
      mensaje: editando
        ? 'Cambios guardados'
        : registro.tipo === 'gasto'
          ? 'Gasto guardado'
          : 'Ingreso guardado',
    })
    return true
  }
  const formulario =
    esAgenda || ['Registrar movimiento', 'Editar movimiento', 'Nuevo recurrente'].includes(modal)
  const sheet = (
    <Modal visible={!!modal} animationType="fade" transparent onRequestClose={cerrarModal}>
      <View
        style={{
          flex: 1,
          backgroundColor: 'rgba(9,27,25,.5)',
          justifyContent: formulario ? 'flex-end' : 'center',
          paddingHorizontal: formulario ? 0 : 14,
        }}
      >
        <SafeAreaView
          style={{
            backgroundColor: c.hoja,
            borderRadius: 26,
            maxHeight: '93%',
            borderBottomLeftRadius: formulario ? 0 : 26,
            borderBottomRightRadius: formulario ? 0 : 26,
            width: '100%',
            maxWidth: 460,
            alignSelf: 'center',
          }}
          edges={formulario ? ['bottom'] : []}
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
            contentContainerStyle={{
              paddingHorizontal: 20,
              paddingTop: formulario ? 10 : 18,
              paddingBottom: 20,
              gap: 12,
            }}
          >
            {formulario && (
              <View
                style={{
                  alignSelf: 'center',
                  backgroundColor: c.borde,
                  width: 38,
                  height: 4,
                  borderRadius: 4,
                }}
              />
            )}
            <View style={fila}>
              <Text style={{ ...t(21, 700), flex: 1 }}>{modal}</Text>
              {icono('Cerrar', X, cerrarModal)}
            </View>
            {modal === 'Elegir mes' && (
              <>
                <View style={{ ...fila, justifyContent: 'space-between' }}>
                  {icono('Año anterior', ChevronLeft, () => verAnio(anio - 1), 21, anio <= 1000)}
                  <Text style={t(19, 700)}>{anio}</Text>
                  {icono('Año siguiente', ChevronRight, () => verAnio(anio + 1), 21, anio >= 9999)}
                </View>
                <View style={{ ...fila, flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8 }}>
                  {meses.map((k, i) => {
                    const n = (anio - 2026) * 12 + i
                    return (
                      <Pressable
                        key={k}
                        accessibilityRole="button"
                        accessibilityLabel={k + ' de ' + anio}
                        accessibilityState={{ selected: n === mes }}
                        onPress={() => {
                          cambiarMes(n)
                          cerrarModal()
                        }}
                        style={{
                          ...centro,
                          width: '31%',
                          minHeight: 48,
                          borderRadius: 14,
                          backgroundColor: n === mes ? c.verde : c.fondo,
                        }}
                      >
                        <Text style={t(16, 600, n === mes ? c.hoja : c.tinta)}>{k.slice(0, 3)}</Text>
                      </Pressable>
                    )
                  })}
                </View>
              </>
            )}
            {modal === 'Filtrar por categoría' &&
              ['', ...rubros].map((k) => (
                <Pressable
                  key={k}
                  accessibilityRole="button"
                  accessibilityState={{ selected: k === rubro }}
                  onPress={() => {
                    filtrarRubro(k)
                    cerrarModal()
                  }}
                  style={{
                    ...fila,
                    backgroundColor: rubro === k ? c.menta : c.fondo,
                    borderRadius: 14,
                    minHeight: 48,
                    paddingHorizontal: 14,
                    gap: 10,
                  }}
                >
                  <Tag color={c.verde} size={19} />
                  <Text style={{ ...t(16, 500), flex: 1 }}>{k || 'Todas las categorías'}</Text>
                  {k === rubro && <Check size={17} color={c.verde} />}
                </Pressable>
              ))}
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
                    [Sparkles, 'Escáner de boletas con IA'],
                    [ChartPie, 'Informes y comparaciones avanzadas'],
                    [Wallet, 'Asistente para consultas sobre tus finanzas'],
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
                        {datos.some((x) => x.pagoId === previsto.id) ? (
                          <Text style={t(15, 500, c.verde)}>Pago registrado en un mes posterior.</Text>
                        ) : (
                          <>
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
                        )}
                      </>
                    )
                  ) : modal === 'Confirmar pago' ? (
                    <>
                      <Text style={t(16)}>
                        Se registrará un gasto en {previsto.cuenta ?? principal} el{' '}
                        {fechaTexto(hoyDemo.mes, hoyDemo.dia)} (hoy en la demo).
                      </Text>
                      {accion('Confirmar pago', () => {
                        if (!cambiar(registrarPago(datos, { ...previsto, ...hoyDemo }))) return
                        cambiarMes(hoyDemo.mes)
                        elegirDia(hoyDemo.dia)
                        cerrarModal()
                        archivar(true)
                      })}
                    </>
                  ) : (
                    <>
                      <Text style={t(16)}>¿Eliminar este recordatorio y liberar el monto reservado?</Text>
                      {accion('Sí, eliminar', () => {
                        programar((prev) => eliminarMovimiento(prev, previsto.id))
                        cerrarModal()
                      })}
                      <Pressable
                        accessibilityRole="button"
                        onPress={cerrarModal}
                        style={{ ...centro, minHeight: 48 }}
                      >
                        <Text style={t(16, 600, c.verde)}>Cancelar</Text>
                      </Pressable>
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
                notificar(undefined)
                filtrarRubro('')
                elegirDia(18)
                filtrar('')
                buscar('')
                verTipo('')
                actualizarMetas([])
                actualizarFondos({})
                actualizarLibros({})
                guardarCambios([])
                seleccionarMoneda('CLP')
                preferir('CLP')
                personalizar([])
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
                        if (!cambiar(eliminarMovimiento(datos, detalle.id))) return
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
            {formulario && (
              <Editor
                key={modal}
                actual={esAgenda ? previsto : modal === 'Editar movimiento' ? detalle : undefined}
                mes={mes}
                dia={dia}
                oscuro={dark}
                datos={datos}
                oculto={oculto}
                guardar={guardar}
                programado={esAgenda}
                plantilla={modal === 'Nuevo recurrente'}
                extras={extras}
                cuentas={cuentas}
                c={c}
              />
            )}
          </ScrollView>
          {!!errorSaldo && (
            <Text
              accessibilityRole="alert"
              style={{ ...t(15, 600, dark ? '#FFB1B1' : '#A72E3B'), padding: 16 }}
            >
              {errorSaldo}
            </Text>
          )}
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
    <Divisa.Provider value={moneda}>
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
              {esInicio && marca(34)}
              <Text style={{ ...t(17, 700), flex: 1 }}>{esInicio ? 'Finanzas del Hogar' : pagina}</Text>
            </View>
            {esInicio && width >= 360 && premium}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={'Moneda activa ' + moneda}
              onPress={() => navegar('Mis monedas')}
              style={{ ...centro, minWidth: 46, minHeight: 44 }}
            >
              <Text
                style={{
                  ...t(13, 700, c.verde),
                  backgroundColor: c.menta,
                  paddingHorizontal: 7,
                  paddingVertical: 6,
                  borderRadius: 12,
                }}
              >
                {moneda}
              </Text>
            </Pressable>
            <View>
              {icono('Recordatorios', Bell, () => navegar('Recordatorios'), 23)}
              {!!pagos.length && (
                <View
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    right: 11,
                    top: 10,
                    width: 9,
                    height: 9,
                    borderWidth: 1.5,
                    borderColor: c.fondo,
                    backgroundColor: '#E68634',
                    borderRadius: 8,
                  }}
                />
              )}
            </View>
          </View>
          <ScrollView
            key={pagina + moneda}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              paddingHorizontal: u(15),
              gap: u(13),
              paddingBottom: u(14),
              paddingTop: 2,
            }}
          >
            <Entrada reducido={reducido} espacio={u(13)}>
              {pantalla}
            </Entrada>
          </ScrollView>
          {!!errorSaldo && !modal && (
            <Pressable
              onPress={() => avisarSaldo('')}
              accessibilityRole="button"
              style={{ backgroundColor: c.menta, padding: 12 }}
            >
              <Text style={t(14, 600, c.tinta)}>{errorSaldo} ×</Text>
            </Pressable>
          )}
          {aviso && !menu && !modal && (
            <View
              accessibilityLiveRegion="polite"
              style={{ ...fila, ...centro, backgroundColor: c.menta, gap: 7, minHeight: 38 }}
            >
              <Check size={18} color={c.verde} />
              <Text style={t(14, 600, c.verde)}>{aviso.mensaje}</Text>
            </View>
          )}
          <Saludo
            key={apertura}
            visible={esInicio && !menu && !modal && !aviso}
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
              borderTopLeftRadius: 24,
              borderTopRightRadius: 24,
              boxShadow: '0px -3px 16px rgba(10,51,32,.075)',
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
                  backgroundColor: 'transparent',
                }}
              >
                {i === 2 ? (
                  <LinearGradient
                    colors={c.azul ? ['#B5E4FE', '#87B5E7'] : ['#95EF5B', '#5DD62C']}
                    style={{
                      ...centro,
                      width: Math.max(44, u(51)),
                      height: Math.max(44, u(51)),
                      borderRadius: 40,
                      boxShadow: '0px 4px 7px rgba(81,59,0,.17)',
                    }}
                  >
                    <Plus color="#08241A" size={u(30)} strokeWidth={2} />
                  </LinearGradient>
                ) : (
                  <>
                    <View
                      style={{
                        ...centro,
                        width: u(48),
                        minHeight: 31,
                        borderRadius: 18,
                        backgroundColor: pagina === label ? c.menta : 'transparent',
                      }}
                    >
                      <Icon
                        color={pagina === label ? c.verde : c.gris}
                        size={u(24)}
                        strokeWidth={pagina === label ? 2.1 : 1.65}
                      />
                    </View>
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
    </Divisa.Provider>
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
