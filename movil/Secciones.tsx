import React, { useState } from 'react'
import { Text, View, Pressable } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import {
  Camera,
  Image as Foto,
  ScanLine,
  ChevronRight,
  ChevronDown,
  Wallet,
  BookOpen,
  CalendarDays,
  CloudUpload,
  Crown,
  Users,
  ShieldCheck,
  Bell,
  ArrowLeftRight,
  Landmark,
  UserRound,
  LockKeyhole,
  ReceiptText,
  PiggyBank,
  Target,
  type LucideIcon,
} from 'lucide-react-native'
import { Ojo, Limites } from './Gestion'
import { type Presupuesto, categoria, pesos, type Movimiento } from './finanzas'
import type { Paleta } from './Informes'
const fila = { flexDirection: 'row', alignItems: 'center', gap: 11 } as const
const bold = { fontFamily: 'Roboto_700Bold' }
const modulos: Record<string, [LucideIcon, string, string]> = {
  'Escáner inteligente': [
    ScanLine,
    'Escanear boleta',
    'La cámara y la galería están en preparación. Puedes registrar el gasto a mano.',
  ],
  'Mi hogar': [
    Users,
    'Hogar personal',
    'Tus ejemplos son privados. Las invitaciones familiares aún no están activas.',
  ],
  'Mi cuenta': [UserRound, 'Perfil de demostración', 'Plan Gratis · Pesos chilenos (CLP)'],
  'Copias de seguridad': [
    CloudUpload,
    'Sin respaldos',
    'Esta prueba solo conserva cambios en memoria. Se pierden al recargar.',
  ],
  'Ayuda y aprendizaje': [BookOpen, 'Guía rápida', 'Toca un tema para ver los pasos.'],
  'Seguridad y privacidad': [
    ShieldCheck,
    'Privacidad',
    'Solo datos ficticios. No hay sincronización ni cuentas conectadas.',
  ],
  'Deudas y préstamos': [
    Landmark,
    'Deudas y préstamos',
    'Consulta por separado lo que debes y lo que te deben.',
  ],
  Recordatorios: [Bell, 'Próximos pagos', 'Calendario de ejemplo. No se envían avisos al teléfono.'],
  'Transferir dinero': [
    ArrowLeftRight,
    'Transferir dinero',
    'Para transferir se necesitan dos cuentas. La demo solo incluye una.',
  ],
}
export const secciones = Object.keys(modulos)
const ayuda = [
  [
    'Gestionar deudas',
    'Elige Por pagar o Por cobrar. Al confirmar un abono se crea un gasto o ingreso. Si lo eliminas en Movimientos, el monto vuelve a quedar pendiente.',
  ],
  [
    'Planificar el mes',
    'En Planificar toca Editar presupuesto. Puedes fijar límites para las categorías con gastos en el mes. Solo el ahorro reservado reduce el disponible.',
  ],
  [
    'Registrar un movimiento',
    'Pulsa +, elige Gasto o Ingreso, completa el monto, concepto y fecha, y toca Guardar ejemplo.',
  ],
  [
    'Entender el disponible',
    'Al saldo anterior se suman los ingresos y se restan los gastos del mes, los pagos pendientes y el ahorro reservado. Pulsa Ver desglose en Inicio.',
  ],
  [
    'Leer el calendario',
    'Los círculos verdes indican ingresos y los rojos, gastos. Toca una fecha y luego la tarjeta de ingresos o gastos para filtrar.',
  ],
  [
    'Corregir un registro',
    'Toca el movimiento en la lista. Elige Editar movimiento para cambiar importe, fecha o tipo. Eliminar requiere confirmación.',
  ],
  [
    'Consultar los gráficos',
    'En Análisis elige Gastos o Ingresos. Toca una categoría o una barra para ver las operaciones que la componen.',
  ],
  [
    'Ocultar montos',
    'Pulsa el ojo en Inicio. La preferencia se aplica también al calendario y a los informes.',
  ],
]
type Props = {
  pagina: string
  c: Paleta
  oculto: boolean
  navegar: (s: string) => void
  privacidad: () => void
  registrar: () => void
  mes: number
  deudas: React.ReactNode
  pendientes: number
}
export function Seccion({
  pagina,
  c,
  oculto,
  navegar,
  privacidad,
  registrar,
  mes,
  pendientes,
  deudas,
}: Props) {
  const [abierto, elegir] = useState(-1)

  const [Icon, titulo, nota] = modulos[pagina]
  function opcion(I: LucideIcon, texto: string, fn?: () => void, detalle?: string) {
    return (
      <Pressable
        disabled={!fn}
        accessibilityRole={fn ? 'button' : undefined}
        onPress={fn}
        style={{
          ...fila,
          minHeight: 64,
          backgroundColor: c.hoja,
          borderRadius: 17,
          padding: 14,
          borderWidth: 1,
          borderColor: c.borde,
        }}
      >
        <I color={c.verde} size={23} strokeWidth={1.55} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={{ ...bold, fontSize: 16, color: c.tinta }}>{texto}</Text>
          {!!detalle && <Text style={{ color: c.gris, lineHeight: 20 }}>{detalle}</Text>}
        </View>
        {fn && <ChevronRight color={c.gris} size={18} />}
      </Pressable>
    )
  }
  return (
    <>
      <LinearGradient
        colors={['#067759', '#003E32']}
        style={{ padding: 22, borderRadius: 24, gap: 10 }}
      >
        <Icon color="#9FF6D3" strokeWidth={1.45} size={34} />
        <Text style={{ ...bold, fontSize: 23, color: 'white' }}>{titulo}</Text>
        <Text style={{ color: '#DCF8EA', lineHeight: 21, fontSize: 15 }}>{nota}</Text>
      </LinearGradient>
      {pagina === 'Ayuda y aprendizaje' &&
        ayuda.map(([k, v], i) => (
          <Pressable
            accessibilityRole="button"
            key={k}
            accessibilityState={{ expanded: abierto === i }}
            onPress={() => elegir(abierto === i ? -1 : i)}
            style={{ padding: 16, borderRadius: 17, backgroundColor: c.hoja, gap: 10 }}
          >
            <View style={fila}>
              <Text style={{ ...bold, color: c.tinta, fontSize: 16, flex: 1 }}>{k}</Text>
              <ChevronDown
                color={c.verde}
                style={{ transform: [{ rotate: abierto === i ? '180deg' : '0deg' }] }}
              />
            </View>
            {abierto === i && <Text style={{ color: c.gris, lineHeight: 22 }}>{v}</Text>}
          </Pressable>
        ))}
      {pagina === 'Mi cuenta' && (
        <>
          {opcion(Crown, 'Mi plan', () => navegar('Obtener Premium'), 'Gratis')}
          {opcion(Users, 'Mi hogar', () => navegar('Mi hogar'))}
          {opcion(ShieldCheck, 'Seguridad y privacidad', () => navegar('Seguridad y privacidad'))}
        </>
      )}
      {pagina === 'Mi hogar' && (
        <>
          {opcion(LockKeyhole, 'Personal', () => navegar('Mis cuentas'), 'Cuenta principal')}
          {opcion(Users, 'Hogar compartido', undefined, 'Próximamente')}
        </>
      )}
      {pagina === 'Seguridad y privacidad' && (
        <>
          {opcion(ShieldCheck, oculto ? 'Mostrar montos' : 'Ocultar montos', privacidad)}
          {opcion(CloudUpload, 'Copias de seguridad', () => navegar('Copias de seguridad'))}
          {opcion(
            LockKeyhole,
            'Cámara y galería',
            undefined,
            'Esta prueba no solicita permisos ni envía fotos.',
          )}
        </>
      )}
      {pagina === 'Escáner inteligente' && (
        <>
          {opcion(Camera, 'Cámara', undefined, 'Próximamente')}
          {opcion(Foto, 'Galería', undefined, 'Próximamente')}
          {opcion(ReceiptText, 'Registro manual', registrar)}
        </>
      )}
      {pagina === 'Copias de seguridad' &&
        opcion(ShieldCheck, 'Seguridad y privacidad', () => navegar('Seguridad y privacidad'))}
      {pagina === 'Transferir dinero' && opcion(Wallet, 'Mis cuentas', () => navegar('Mis cuentas'))}
      {pagina === 'Recordatorios' && (
        <>
          {pendientes
            ? opcion(
                Bell,
                mes === 1 ? 'Arriendo · 28 feb' : 'Luz · 18 ene',
                () => navegar('Próximo pago'),
                oculto ? '••••' : pesos(pendientes),
              )
            : opcion(CalendarDays, 'Sin pagos previstos')}
          {opcion(CalendarDays, 'Ver calendario', () => navegar('Calendario'))}
        </>
      )}
      {deudas}
    </>
  )
}

export function Plan({
  c,
  lista,
  plan,
  guardar,
  oculto,
  privacidad,
}: {
  c: Paleta
  lista: Movimiento[]
  plan: Presupuesto
  guardar: (v: Presupuesto) => void
  oculto: boolean
  privacidad: () => void
}) {
  const categorias = [
    ...new Set([...plan.limites.keys(), ...lista.filter((x) => x.tipo === 'gasto').map(categoria)]),
  ]
  const metas: [LucideIcon, string, number, number][] = [
    [PiggyBank, 'Ahorro reservado', plan.reserva, plan.meta],
  ]
  for (const [rubro, limite] of plan.limites) {
    metas.push([
      Target,
      rubro,
      lista
        .filter((m) => m.tipo === 'gasto' && categoria(m) === rubro)
        .reduce((s, m) => s + m.monto, 0),
      limite,
    ])
  }
  return (
    <View style={{ padding: 18, gap: 18, backgroundColor: c.hoja, borderRadius: 21 }}>
      <View style={fila}>
        <Text style={{ ...bold, flex: 1, color: c.tinta, fontSize: 18 }}>Metas y presupuestos</Text>
        <Ojo c={c} privacidad={privacidad} oculto={oculto} />
      </View>
      {metas.map(([Icon, k, n, max], i) => (
        <View key={i + ':' + k} style={{ gap: 7 }}>
          <View style={fila}>
            <Icon color={c.verde} strokeWidth={1.5} size={20} />
            <Text style={{ ...bold, flex: 1, color: c.tinta }}>{k}</Text>
            <Text style={{ ...bold, color: c.verde }}>
              {oculto ? '•••' : Math.round((n / max) * 100) + ' %'}
            </Text>
          </View>
          {!oculto && (
            <>
              <View style={{ backgroundColor: c.menta, height: 9, borderRadius: 8 }}>
                <View
                  style={{
                    width: (Math.min(100, (n / max) * 100) + '%') as `${number}%`,
                    height: 9,
                    backgroundColor: i && n > max ? '#CF5B5B' : i === 0 ? '#E7B336' : c.verde,
                    borderRadius: 8,
                  }}
                />
              </View>
              <Text style={{ color: c.gris }}>
                {pesos(n)} de {pesos(max)}
                {i > 0 && n > max ? ' · Exceso ' + pesos(n - max) : ''}
              </Text>
            </>
          )}
        </View>
      ))}
      {!oculto && <Limites c={c} plan={plan} guardar={guardar} categorias={categorias} />}
    </View>
  )
}
