import { createContext, useContext } from 'react'
import { editable, leerAhorro, mostrarAhorro, unidad, type Moneda } from './finanzas'

export const Divisa = createContext<Moneda>('CLP')
export function formato(moneda: Moneda) {
  const decimal = unidad(moneda) === 100
  return {
    moneda,
    decimal,
    importe: (n: number) => mostrarAhorro(n, moneda),
    editar: (n: number) => editable(n, moneda),
    leer: (s: string) => leerAhorro(s, moneda) || null,
    ayuda: decimal
      ? 'Usa hasta dos decimales, sin separar miles.'
      : 'Usa importes enteros de hasta 8 cifras.',
  }
}
export const useDinero = () => formato(useContext(Divisa))
