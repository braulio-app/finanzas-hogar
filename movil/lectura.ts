export type Lectura = { comercio: string; fecha: string; total: number | null; categoria: string }
export type Fuente = 'camara' | 'galeria'
export type Captura = {
  tipo: Fuente
  resultado: (r: Lectura) => void
  fallo: (s: string) => void
  cancelar: () => void
}
export const muestra: Lectura = {
  comercio: 'Supermercado',
  fecha: '2026-02-18',
  total: 13500,
  categoria: 'Alimentación',
}
