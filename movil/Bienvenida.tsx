import { useState, useEffect } from 'react'
import {
  View,
  Pressable,
  Text,
  Image,
  ScrollView,
  useWindowDimensions,
  ActivityIndicator,
  StyleSheet,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { StatusBar } from 'expo-status-bar'
import { paleta } from './tema'
import { Selector } from './Monedas'
import { ChevronRight, ShieldCheck, ArrowRight, ChevronDown } from 'lucide-react-native'
import Svg, { Defs, Path, Rect, RadialGradient, Stop } from 'react-native-svg'
import { Casa } from './Portada'
import type { Moneda } from './finanzas'
import { acceso } from './acceso'

function Google() {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      <Path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.56c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <Path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.76c-.99.66-2.25 1.06-3.72 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"
      />
      <Path fill="#FBBC05" d="M5.84 14.11a6.6 6.6 0 0 1 0-4.22V7.05H2.18a11 11 0 0 0 0 9.9z" />
      <Path
        fill="#EA4335"
        d="M12 5.36c1.62 0 3.06.56 4.2 1.64l3.15-3.15A10.55 10.55 0 0 0 12 1a11 11 0 0 0-9.82 6.05l3.66 2.84C6.71 7.29 9.14 5.36 12 5.36z"
      />
    </Svg>
  )
}

const fondo = '#0A1719'
const tinta = '#F9FCFB'
const menta = '#ADF48B'
const gris = '#B4C8C6'
const fila = { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' } as const
const fuerte = { fontFamily: 'Roboto_700Bold', textAlign: 'center' } as const
const texto = {
  fontFamily: 'Roboto_400Regular',
  textAlign: 'center',
  fontSize: 16,
  lineHeight: 23,
  color: gris,
} as const
function Aurora() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" viewBox="0 0 400 400" preserveAspectRatio="none">
        <Defs>
          <RadialGradient id="norte" cx="12%" cy="0%" rx="85%" ry="85%">
            <Stop offset="0" stopColor="#185E61" />
            <Stop offset="1" stopColor={fondo} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="este" cx="92%" cy="16%" rx="71%" ry="71%">
            <Stop offset="0" stopColor="#286B3C" stopOpacity={0.84} />
            <Stop offset="1" stopColor={fondo} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width={400} height={400} fill="url(#norte)" />
        <Rect width={400} height={400} fill="url(#este)" />
      </Svg>
    </View>
  )
}
type Sesion = { inicial: Moneda; ejemplo: boolean; uid?: string }
export type Entrada = Sesion & { salir: () => void }
export function Bienvenida({ children }: { children: (sesion: Entrada) => React.ReactNode }) {
  const real = acceso?.modo === 'google'
  const { height, width } = useWindowDimensions()
  const compacto = height < 730 || width < 350
  const c = { ...paleta('Verde', true), verde: menta, menta: '#1E3836', gris, borde: '#385151', tinta }
  const [privado, informar] = useState(false)
  const [moneda, elegir] = useState<Moneda>('CLP')
  const [sesion, entrar] = useState<Sesion>()
  const [uid, identificar] = useState<string>()
  const [ocupado, esperar] = useState(false)
  const [error, avisar] = useState('')
  function limpiar() {
    informar(false)
    entrar(undefined)
    identificar(undefined)
    elegir('CLP')
    avisar('')
  }
  useEffect(() => {
    if (!uid || !acceso) return
    return acceso.observar((actual) => {
      if (actual !== uid) limpiar()
    })
  }, [uid])
  async function salir() {
    limpiar()
    if (!uid || !acceso) return
    esperar(true)
    try {
      await acceso.salir()
    } catch {
      avisar('No pudimos confirmar el cierre. Cierra la pestaña.')
    } finally {
      esperar(false)
    }
  }
  async function google(perfil?: 'A' | 'B') {
    if (!acceso || ocupado) return
    esperar(true)
    avisar('')
    try {
      const id = await acceso.iniciar(perfil)
      const inicial = await acceso.leer(id)
      identificar(id)
      if (inicial) entrar({ uid: id, inicial, ejemplo: false })
    } catch (e) {
      await acceso.salir().catch(() => {})
      const codigo = (e as { code?: string })?.code
      if (!real) avisar('No se pudo abrir el perfil. Revisa los emuladores.')
      else if (codigo === 'auth/popup-blocked')
        avisar('Permite ventanas emergentes y vuelve a intentarlo.')
      else if (codigo === 'auth/unauthorized-domain')
        avisar('Autoriza este dominio en Firebase Authentication.')
      else if (codigo !== 'auth/popup-closed-by-user' && codigo !== 'auth/cancelled-popup-request')
        avisar('No se pudo iniciar sesión con Google. Revisa la conexión y vuelve a intentarlo.')
    } finally {
      esperar(false)
    }
  }
  async function empezar() {
    if (ocupado) return
    esperar(true)
    avisar('')
    try {
      if (uid && acceso) await acceso.guardar(uid, moneda)
      entrar({ inicial: moneda, ejemplo: false, uid })
    } catch {
      avisar('No se guardó la moneda. Vuelve a intentarlo.')
    } finally {
      esperar(false)
    }
  }
  if (sesion) return children({ ...sesion, salir })

  const accesoInicial = !!acceso && !uid
  const anchoCasa = Math.min(width * 0.61, compacto ? 166 : 230, height * 0.29)
  const demo = () => entrar({ inicial: 'CLP', ejemplo: true })
  function accion(label: string, fn: () => void, tipo: 'google' | 'principal' | 'secundaria') {
    const blanco = tipo === 'google',
      sec = tipo === 'secundaria'
    const color = sec ? tinta : '#132523'
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: ocupado, busy: ocupado }}
        disabled={ocupado}
        onPress={fn}
        style={({ pressed }) => ({
          ...fila,
          gap: 12,
          paddingVertical: 14,
          paddingHorizontal: 18,
          minHeight: 56,
          borderRadius: 18,
          borderWidth: 1,
          borderColor: sec ? '#395252' : 'transparent',
          backgroundColor: blanco ? '#fff' : sec ? '#182C2D' : menta,
          opacity: ocupado ? 0.65 : pressed ? 0.8 : 1,
        })}
      >
        {blanco && <Google />}
        <Text style={{ ...fuerte, color, fontSize: 17, flexShrink: 1 }}>{label}</Text>
        {!blanco &&
          (sec ? <ChevronRight size={19} color={menta} /> : <ArrowRight size={20} color={color} />)}
      </Pressable>
    )
  }
  return (
    <View style={{ flex: 1, backgroundColor: fondo }}>
      <Aurora />
      <SafeAreaView style={{ flex: 1 }}>
        <StatusBar style="light" />
        <ScrollView
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          contentContainerStyle={{
            flexGrow: 1,
            paddingHorizontal: compacto ? 20 : 26,
            paddingVertical: compacto ? 18 : 30,
          }}
        >
          <View
            style={{
              width: '100%',
              maxWidth: 400,
              alignSelf: 'center',
              flexGrow: 1,
              justifyContent: 'center',
            }}
          >
            <View style={{ ...fila, gap: 11, marginTop: compacto ? 0 : 8 }}>
              <Image
                style={{ height: 43, width: 43, borderRadius: 12 }}
                source={require('./assets/logo.png')}
              />
              <Text
                style={{
                  ...fuerte,
                  fontSize: compacto ? 21 : 24,
                  letterSpacing: -0.65,
                  flexShrink: 1,
                  color: tinta,
                }}
              >
                Finanzas del Hogar
              </Text>
            </View>
            <View
              style={{
                flexGrow: 2,
                justifyContent: 'center',
                alignItems: 'center',
                paddingVertical: compacto ? 2 : 6,
              }}
            >
              <View
                accessible={false}
                pointerEvents="none"
                style={{ width: anchoCasa * 1.1, aspectRatio: 1 }}
              >
                <Casa azul={false} completa />
              </View>
            </View>
            <View style={{ gap: 10, alignItems: 'center' }}>
              <Text
                accessibilityRole="header"
                style={{
                  ...fuerte,
                  fontFamily: 'Roboto_800ExtraBold',
                  color: tinta,
                  fontSize: compacto ? 27 : 32,
                  letterSpacing: -0.8,
                }}
              >
                {accesoInicial
                  ? real
                    ? '¡Vamos a empezar!'
                    : 'Acceso de prueba'
                  : '¿Qué moneda utilizas?'}
              </Text>
              <Text style={{ ...texto, maxWidth: 320 }}>
                {accesoInicial
                  ? real
                    ? 'Organiza tus gastos y sigue tus metas de ahorro en un solo lugar.'
                    : 'Usa una cuenta ficticia del emulador.'
                  : 'Elige tu moneda principal. Podrás cambiarla en Ajustes.'}
              </Text>
            </View>
            <View style={{ gap: 13, marginTop: compacto ? 22 : 32 }}>
              {accesoInicial ? (
                real ? (
                  accion('Continuar con Google', () => google(), 'google')
                ) : (
                  <>
                    {accion('Cuenta de prueba A', () => google('A'), 'principal')}
                    {accion('Cuenta de prueba B', () => google('B'), 'secundaria')}
                  </>
                )
              ) : (
                <>
                  <Selector c={c} valor={moneda} cambiar={elegir} />
                  {accion('Empezar en cero · ' + moneda, empezar, 'principal')}
                </>
              )}
              {!!error && (
                <Text accessibilityRole="alert" style={{ ...texto, color: '#FFBDB3' }}>
                  {error}
                </Text>
              )}
              {ocupado && (
                <View style={{ ...fila, gap: 10 }}>
                  <ActivityIndicator color={menta} />
                  <Text accessibilityLiveRegion="polite" style={texto}>
                    Espera un momento…
                  </Text>
                </View>
              )}
              {uid
                ? accion('Cerrar sesión', salir, 'secundaria')
                : accion('Abrir demostración', demo, 'secundaria')}
            </View>
            <View style={{ flexGrow: 1, minHeight: compacto ? 22 : 38 }} />
            <Text
              style={{ ...texto, fontSize: 13, lineHeight: 19, maxWidth: 315, alignSelf: 'center' }}
            >
              Usa datos de prueba. Los movimientos se borran al salir o recargar.
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: privado }}
              onPress={() => informar(!privado)}
              style={{ ...fila, minHeight: 48, gap: 7, marginTop: 4 }}
            >
              <ShieldCheck size={17} color={menta} />
              <Text style={{ ...fuerte, fontSize: 14, color: menta, flexShrink: 1 }}>
                Privacidad y datos
              </Text>
              <ChevronDown
                size={16}
                color={menta}
                style={{ transform: [{ rotate: privado ? '180deg' : '0deg' }] }}
              />
            </Pressable>
            {privado && (
              <Text style={{ ...texto, fontSize: 14, lineHeight: 21 }}>
                {real
                  ? 'Google y Firebase verifican tu identidad. Solo recordamos tu moneda en este dispositivo. La demostración se abre sin cuenta.'
                  : acceso
                    ? 'El emulador solo guarda la moneda de cada cuenta de prueba.'
                    : 'Esta demostración funciona sin cuenta.'}{' '}
                Los movimientos quedan en memoria y no se sincronizan.
              </Text>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  )
}
