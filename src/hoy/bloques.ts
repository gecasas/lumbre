/** Los bloques de Hoy, en su orden. Dos seguidos pueden ir uno al lado del otro si caben. */
export const BLOQUES = [
  ['habitos', 'Hábitos'],
  ['animo', 'Ánimo y energía'],
  ['tarjetas', 'Tarjetas de seguimiento'],
  ['delante', 'Por delante'],
  ['dinero', 'Dinero'],
  ['pendientes', 'Cuando pueda'],
  ['objetivos', 'Objetivos'],
  ['rueda', 'Rueda de hábitos'],
  ['ano', 'Año'],
] as const
export type IdBloque = (typeof BLOQUES)[number][0]

type Ajustes = ReadonlyMap<string, string>
/** Lo que se oculta se guarda como «no»; lo visible no deja rastro. */
export const claveBloque = (id: IdBloque): string => `bloque.${id}`
/** Solo para los ejes que no son hábitos. */
export const claveEje = (id: string): string => `eje.${id}`
export const visible = (ajustes: Ajustes, clave: string): boolean => ajustes.get(clave) !== 'no'
