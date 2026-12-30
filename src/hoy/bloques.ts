/** Los bloques de Hoy, en su orden. Dos seguidos pueden ir uno al lado del otro si caben. */
export const BLOQUES = ['habitos', 'animo', 'tarjetas', 'delante', 'dinero', 'pendientes', 'objetivos', 'rueda', 'ano'] as const
export type IdBloque = (typeof BLOQUES)[number]

type Ajustes = ReadonlyMap<string, string>
/** Lo que se oculta se guarda como «no»; lo visible no deja rastro. */
export const claveBloque = (id: IdBloque): string => `bloque.${id}`
/** Solo para los ejes que no son hábitos. */
export const claveEje = (id: string): string => `eje.${id}`
export const visible = (ajustes: Ajustes, clave: string): boolean => ajustes.get(clave) !== 'no'
