import type { Moneda } from './finanzas'

// El acceso nativo requiere el identificador y las huellas de Android.
export interface Acceso {
  iniciar(perfil: 'A' | 'B'): Promise<string>
  leer(uid: string): Promise<Moneda | null>
  guardar(uid: string, moneda: Moneda): Promise<void>
  observar(cambio: (uid: string | null) => void): () => void
  salir(): Promise<void>
}
export const acceso: Acceso | null = null
