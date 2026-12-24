import type { Moneda } from './finanzas'

// Plataformas sin adaptador propio conservan la vista de prueba.
export interface Acceso {
  modo: 'google' | 'emulador'
  iniciar(perfil?: 'A' | 'B'): Promise<string>
  leer(uid: string): Promise<Moneda | null>
  guardar(uid: string, moneda: Moneda): Promise<void>
  observar(cambio: (uid: string | null) => void): () => void
  salir(): Promise<void>
}
export const acceso: Acceso | null = null
