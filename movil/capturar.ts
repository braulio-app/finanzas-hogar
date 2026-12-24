import type { Captura } from './lectura'
export const fotosDisponibles = false
export function capturar({ fallo }: Captura) {
  fallo('La captura nativa está en preparación.')
  return () => {}
}
