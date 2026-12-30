/** La paleta de los hábitos. El valor de cada nombre lo pone el ajuste «Colores», en `colores.css`. */
export const COLORES = ['coral', 'ambar', 'lima', 'menta', 'cielo', 'azul', 'rosa', 'arena'] as const
export const colorCss = (nombre: string): string => `var(--h-${nombre}, var(--acento))`
