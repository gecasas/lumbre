/** La paleta de los hábitos. El valor de cada nombre lo pone el ajuste «Colores», en `colores.css`. */
export const COLORES = ['coral', 'ambar', 'lima', 'menta', 'cielo', 'azul', 'rosa', 'arena'] as const
export const NOMBRES_COLOR: Record<(typeof COLORES)[number], string> = {
  coral: 'Coral', ambar: 'Ámbar', lima: 'Lima', menta: 'Menta', cielo: 'Cielo', azul: 'Azul', rosa: 'Rosa', arena: 'Arena',
}
export const colorCss = (nombre: string): string => `var(--h-${nombre}, var(--acento))`
