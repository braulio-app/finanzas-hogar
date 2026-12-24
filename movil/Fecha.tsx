import { useState } from 'react'
import { View, Text, Pressable } from 'react-native'
import { ChevronLeft, ChevronRight } from 'lucide-react-native'
import { periodo, fechaTexto } from './finanzas'
import type { Paleta } from './tema'

export function Fecha({
  c,
  inicio,
  valor,
  elegir,
}: {
  c: Paleta
  inicio: number
  valor: string
  elegir: (s: string) => void
}) {
  const [mes, cambiar] = useState(inicio)
  const { desfase, titulo, dias } = periodo(mes)
  const celda = { alignItems: 'center', justifyContent: 'center', minHeight: 44 } as const
  const fuerte = { color: c.tinta, fontFamily: 'Roboto_700Bold' }
  return (
    <View style={{ backgroundColor: c.fondo, padding: 6, borderRadius: 18 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Retroceder un mes"
          disabled={mes <= (1000 - 2026) * 12}
          style={{ ...celda, width: 44 }}
          onPress={() => cambiar(mes - 1)}
        >
          <ChevronLeft color={c.verde} size={21} />
        </Pressable>
        <Text style={{ ...fuerte, flex: 1, textAlign: 'center' }}>{titulo}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Avanzar un mes"
          disabled={mes >= (9999 - 2026) * 12 + 11}
          style={{ ...celda, width: 44 }}
          onPress={() => cambiar(mes + 1)}
        >
          <ChevronRight color={c.verde} size={21} />
        </Pressable>
      </View>
      <View style={{ flexDirection: 'row' }}>
        {['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'].map((k) => (
          <Text key={k} style={{ textAlign: 'center', flex: 1, color: c.gris, fontSize: 13 }}>
            {k}
          </Text>
        ))}
      </View>
      {Array.from({ length: Math.ceil((dias + desfase) / 7) }, (_, i) => (
        <View key={i} style={{ flexDirection: 'row' }}>
          {Array.from({ length: 7 }, (_, j) => {
            const d = i * 7 + j + 1 - desfase
            if (d < 1 || d > dias) return <View style={{ flex: 1 }} key={j} />
            const fecha = fechaTexto(mes, d),
              activo = fecha === valor
            return (
              <Pressable
                key={j}
                accessibilityRole="button"
                accessibilityLabel={fecha}
                accessibilityState={{ selected: activo }}
                onPress={() => elegir(fecha)}
                style={{
                  ...celda,
                  flex: 1,
                  backgroundColor: activo ? c.verde : undefined,
                  borderRadius: 14,
                }}
              >
                <Text style={{ ...fuerte, color: activo ? c.hoja : c.tinta }}>{d}</Text>
              </Pressable>
            )
          })}
        </View>
      ))}
    </View>
  )
}
