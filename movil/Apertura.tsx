import { useState, useEffect, useRef } from 'react'
import { Animated, AccessibilityInfo, AppState, Text, Platform } from 'react-native'
import { Moon, Sun, Sunset } from 'lucide-react-native'
import { contador, pesos, saludoDelDia } from './finanzas'

export function useApertura() {
  const [reducido, reducir] = useState<boolean | null>(null)
  const [apertura, nueva] = useState(0)
  useEffect(() => {
    let vivo = true
    if (Platform.OS === 'web') {
      const media = window.matchMedia('(prefers-reduced-motion: reduce)')
      const preferencia = () => reducir(media.matches)
      const volver = () => {
        if (!document.hidden) nueva((n) => n + 1)
      }
      preferencia()
      media.addEventListener('change', preferencia)
      document.addEventListener('visibilitychange', volver)
      return () => {
        media.removeEventListener('change', preferencia)
        document.removeEventListener('visibilitychange', volver)
      }
    }
    AccessibilityInfo.isReduceMotionEnabled()
      .then((v) => {
        if (vivo) reducir(v)
      })
      .catch(() => {
        if (vivo) reducir(true)
      })
    const cambio = AccessibilityInfo.addEventListener('reduceMotionChanged', reducir)
    let fondo = false
    const estado = AppState.addEventListener('change', (s) => {
      if (s === 'background') fondo = true
      if (s === 'active' && fondo) {
        fondo = false
        nueva((n) => n + 1)
      }
    })
    return () => {
      vivo = false
      cambio.remove()
      estado.remove()
    }
  }, [])
  return { reducido, apertura }
}

export function Dinero({
  valor,
  oculto,
  reducido,
}: {
  valor: number
  oculto: boolean
  reducido: boolean | null
}) {
  const [avance, set] = useState(0)
  useEffect(() => {
    if (oculto || reducido !== false) return
    let inicio: number | undefined, id: number
    function paso(t: number) {
      inicio ??= t
      set(t - inicio)
      if (t - inicio < 650) id = requestAnimationFrame(paso)
    }
    id = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(id)
  }, [oculto, reducido])
  if (oculto) return <>••••••</>
  return (
    <Text accessibilityLabel={pesos(valor)}>{pesos(reducido ? valor : contador(valor, avance))}</Text>
  )
}

export function Saludo({
  reducido,
  oscuro,
  visible,
  azul,
}: {
  reducido: boolean | null
  oscuro: boolean
  visible: boolean
  azul: boolean
}) {
  const [hora] = useState(() => new Date().getHours())
  const opacidad = useRef(new Animated.Value(0)).current
  const [fin, terminar] = useState(false)
  useEffect(() => {
    if (reducido === null) return
    const animacion = Animated.sequence([
      Animated.timing(opacidad, { toValue: 1, duration: reducido ? 0 : 400, useNativeDriver: false }),
      Animated.delay(reducido ? 9000 : 8600),
      Animated.timing(opacidad, { toValue: 0, duration: reducido ? 0 : 2200, useNativeDriver: false }),
    ])
    animacion.start(({ finished }) => {
      if (finished) terminar(true)
    })
    return () => animacion.stop()
  }, [reducido, opacidad])
  const Icon = hora < 12 ? Sun : hora < 20 ? Sunset : Moon
  const color = azul ? (oscuro ? '#A1C6EA' : '#30598D') : oscuro ? '#AAE988' : '#306B18'
  if (fin || !visible) return null
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        opacity: opacidad,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        paddingHorizontal: 12,
        overflow: 'hidden',
        height: opacidad.interpolate({ inputRange: [0, 1], outputRange: [0, 36] }),
        backgroundColor: azul ? (oscuro ? '#112035' : '#E0E9F6') : oscuro ? '#263E1D' : '#E4F5DA',
      }}
    >
      <Icon size={16} color={color} strokeWidth={1.6} />
      <Text
        style={{
          fontFamily: 'Roboto_500Medium',
          fontSize: 13,
          color,
          flexShrink: 1,
          textAlign: 'center',
        }}
      >
        {saludoDelDia(hora)}. Bienvenido a Finanzas del Hogar.
      </Text>
    </Animated.View>
  )
}
