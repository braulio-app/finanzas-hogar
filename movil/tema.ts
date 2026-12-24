export type Color = 'Verde' | 'Azul'
export function paleta(color: Color, dark: boolean) {
  const azul = color === 'Azul'
  return {
    azul,
    dark,
    fondo: azul ? (dark ? '#04080F' : '#F2F6FB') : dark ? '#0F0F0F' : '#F8F8F8',
    hoja: dark ? (azul ? '#112035' : '#202020') : '#FFFFFF',
    tinta: dark ? '#F8F8F8' : azul ? '#04080F' : '#0F0F0F',
    verde: azul ? (dark ? '#A1C6EA' : '#30598D') : dark ? '#91EA66' : '#306B18',
    gris: dark ? (azul ? '#B8C9DD' : '#BFC5BD') : azul ? '#506075' : '#545B52',
    borde: azul ? (dark ? '#243850' : '#DDE5EE') : dark ? '#333833' : '#E5E9E3',
    menta: azul ? (dark ? '#1D3655' : '#E0E9F6') : dark ? '#263E1D' : '#E4F5DA',
    acento: azul ? '#A1C6EA' : '#5DD62C',
    degradado: azul
      ? (['#04080F', '#102342', '#3E68A3'] as const)
      : (['#0F0F0F', '#152411', '#337418'] as const),
  }
}
export type Paleta = ReturnType<typeof paleta>
export const pasteles = [
  '#86E1E0',
  '#F7ABC7',
  '#FDE780',
  '#B494C5',
  '#C5EA8B',
  '#AAD4F4',
  '#FBBAA4',
  '#D2B5D4',
  '#FED4A7',
  '#B8DEDE',
  '#EE9392',
  '#BAAFD7',
]
