import { useState, useEffect } from 'react'
import { View, Pressable, Text, Image, ScrollView, useColorScheme } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { StatusBar } from 'expo-status-bar'
import { paleta } from './tema'
import { Selector } from './Monedas'
import { controles } from './Gestion'
import type { Moneda } from './finanzas'
import { acceso } from './acceso'

type Sesion = { inicial: Moneda; ejemplo: boolean; uid?: string }
export type Entrada = Sesion & { salir: () => void }
export function Bienvenida({ children }: { children: (sesion: Entrada) => React.ReactNode }) {
  const real = acceso?.modo === 'google'
  const oscuro = useColorScheme() === 'dark'
  const c = paleta('Verde', oscuro)
  const { boton } = controles(c)
  const [moneda, elegir] = useState<Moneda>('CLP')
  const [sesion, entrar] = useState<Sesion>()
  const [uid, identificar] = useState<string>()
  const [ocupado, esperar] = useState(false)
  const [error, avisar] = useState('')
  function limpiar() {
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
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.fondo }}>
      <StatusBar style={oscuro ? 'light' : 'dark'} />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 20, flexGrow: 1, justifyContent: 'center' }}
      >
        <View style={{ width: '100%', maxWidth: 440, alignSelf: 'center', gap: 16 }}>
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center', marginBottom: 12 }}>
            <Image
              style={{ height: 52, width: 52, borderRadius: 14 }}
              source={require('./assets/logo.png')}
            />
            <Text style={{ color: c.tinta, fontSize: 20, fontFamily: 'Roboto_700Bold', flex: 1 }}>
              Finanzas del Hogar
            </Text>
          </View>
          <View
            style={{
              backgroundColor: c.hoja,
              padding: 20,
              borderRadius: 24,
              gap: 15,
              borderWidth: 1,
              borderColor: c.borde,
            }}
          >
            <Text style={{ color: c.tinta, fontFamily: 'Roboto_700Bold', fontSize: 26 }}>
              {acceso && !uid ? (real ? 'Inicia sesión' : 'Acceso de prueba') : '¿Qué moneda utilizas?'}
            </Text>
            {real && !uid ? (
              <>
                <Text style={{ fontSize: 16, color: c.gris, lineHeight: 22 }}>
                  Tu moneda se recordará en este dispositivo. Los movimientos siguen en modo de prueba.
                </Text>
                {boton('Continuar con Google', () => google(), !ocupado)}
              </>
            ) : acceso && !uid ? (
              <>
                <Text style={{ fontSize: 16, color: c.gris, lineHeight: 22 }}>
                  Usa una cuenta ficticia del emulador. Solo se guarda tu moneda.
                </Text>
                {boton('Cuenta de prueba A', () => google('A'), !ocupado)}
                {boton('Cuenta de prueba B', () => google('B'), !ocupado, true)}
              </>
            ) : (
              <>
                <Text style={{ fontSize: 16, color: c.gris, lineHeight: 22 }}>
                  Elige tu moneda principal. Podrás cambiarla en Ajustes.
                </Text>
                <Selector c={c} valor={moneda} cambiar={elegir} />
                {boton('Empezar en cero · ' + moneda, empezar, !ocupado)}
              </>
            )}
            {!!error && (
              <Text accessibilityRole="alert" style={{ color: c.tinta }}>
                {error}
              </Text>
            )}
            {ocupado && <Text style={{ color: c.gris }}>Espera un momento…</Text>}
          </View>
          {uid ? (
            boton('Cerrar sesión', salir, !ocupado, true)
          ) : (
            <Pressable
              accessibilityRole="button"
              disabled={ocupado}
              onPress={() => entrar({ inicial: 'CLP', ejemplo: true })}
              style={{ minHeight: 48, justifyContent: 'center' }}
            >
              <Text
                style={{
                  fontFamily: 'Roboto_700Bold',
                  textAlign: 'center',
                  fontSize: 16,
                  color: c.verde,
                }}
              >
                Abrir demostración
              </Text>
            </Pressable>
          )}
          <Text style={{ color: c.gris, lineHeight: 20, textAlign: 'center' }}>
            Prueba con datos ficticios. Los movimientos se borran al salir o recargar.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}
