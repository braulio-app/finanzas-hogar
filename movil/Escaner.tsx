import { useEffect, useRef, useState } from 'react'
import { Pressable, Text, View, ActivityIndicator, Keyboard } from 'react-native'
import { Camera, Image as Foto, ScanLine, ChevronRight } from 'lucide-react-native'
import type { Paleta } from './tema'
import { capturar, fotosDisponibles } from './capturar'
import { muestra, type Lectura, type Fuente } from './lectura'

export function Escaner({
  c,
  aplicar,
  bloquear,
}: {
  c: Paleta
  aplicar: (r: Lectura) => void
  bloquear: (v: boolean) => void
}) {
  const [abierto, abrir] = useState(false)
  const [leyendo, leer] = useState(false)
  const [mensaje, avisar] = useState('')
  const detener = useRef<() => void>(() => {})
  useEffect(
    () => () => {
      detener.current()
      bloquear(false)
    },
    [bloquear],
  )
  function finalizar() {
    detener.current()
    leer(false)
    bloquear(false)
  }
  function foto(tipo: Fuente) {
    if (leyendo) return
    avisar('')
    leer(true)
    bloquear(true)
    detener.current = capturar({
      tipo,
      cancelar: finalizar,
      fallo: (m) => {
        finalizar()
        avisar(m)
      },
      resultado: (r) => {
        finalizar()
        aplicar(r)
        abrir(false)
      },
    })
  }
  const fila = { flexDirection: 'row', alignItems: 'center', gap: 10 } as const
  const texto = { color: c.verde, fontFamily: 'Roboto_600SemiBold', fontSize: 15 }
  if (!abierto)
    return (
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          Keyboard.dismiss()
          abrir(true)
        }}
        style={{
          ...fila,
          minHeight: 56,
          borderRadius: 16,
          paddingHorizontal: 14,
          backgroundColor: c.menta,
        }}
      >
        <ScanLine color={c.verde} size={25} strokeWidth={1.7} />
        <Text style={{ ...texto, flex: 1 }}>Escáner inteligente</Text>
        <ChevronRight color={c.verde} size={18} />
      </Pressable>
    )
  return (
    <View style={{ padding: 14, borderRadius: 17, backgroundColor: c.fondo, gap: 9 }}>
      <View style={fila}>
        <ScanLine color={c.verde} />
        <Text style={{ ...texto, flex: 1 }}>Escáner inteligente</Text>
      </View>
      {leyendo ? (
        <View style={fila}>
          <ActivityIndicator color={c.verde} />
          <Text style={{ color: c.tinta, flex: 1 }}>Esperando la foto o leyendo…</Text>
        </View>
      ) : (
        <>
          <Text style={{ color: c.gris, lineHeight: 19 }}>
            {fotosDisponibles
              ? 'Lectura local. Usa una boleta de prueba.'
              : 'Captura nativa en preparación. Prueba el ejemplo.'}
          </Text>
          {fotosDisponibles && (
            <View style={fila}>
              {(['camara', 'galeria'] as const).map((k, i) => {
                const I = i ? Foto : Camera
                return (
                  <Pressable
                    accessibilityRole="button"
                    key={k}
                    onPress={() => foto(k)}
                    style={{
                      flex: 1,
                      minHeight: 66,
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 5,
                      borderRadius: 14,
                      backgroundColor: c.menta,
                    }}
                  >
                    <I size={22} color={c.verde} />
                    <Text style={texto}>{i ? 'Galería' : 'Cámara'}</Text>
                  </Pressable>
                )
              })}
            </View>
          )}
          {!!mensaje && (
            <Text accessibilityRole="alert" style={{ color: c.tinta }}>
              {mensaje}
            </Text>
          )}
          <Pressable
            accessibilityRole="button"
            style={{ minHeight: 44, alignItems: 'center', justifyContent: 'center' }}
            onPress={() => {
              aplicar(muestra)
              abrir(false)
            }}
          >
            <Text style={texto}>Usar boleta de ejemplo</Text>
          </Pressable>
        </>
      )}
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          finalizar()
          avisar('')
          abrir(false)
        }}
        style={{ alignItems: 'center', justifyContent: 'center', minHeight: 44 }}
      >
        <Text style={{ color: c.gris }}>{leyendo ? 'Cancelar lectura' : 'Registro manual'}</Text>
      </Pressable>
    </View>
  )
}
