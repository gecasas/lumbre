/** Los dos ajustes de aspecto. Uno es solo color y el otro solo forma: cualquiera va con cualquiera. */
export interface Tema { id: string }

/** Cada uno es un bloque de `estilos/colores.css`. El primero es el de siempre. Los nombres están en `src/idioma`. */
export const COLORES = [
  { id: 'brasa' },
  { id: 'vino' },
  { id: 'biznaga' },
  { id: 'carbon' },
  { id: 'fosforo' },
  { id: 'cal' },
  { id: 'azulejo' },
  { id: 'albero' },
  { id: 'gazpacho' },
] as const satisfies readonly Tema[]

/** Cada uno es un archivo `estilos/estilo-<id>.css`. */
export const ESTILOS = [
  { id: 'pixel' },
  { id: 'limpio' },
  { id: 'editorial' },
  { id: 'tactil' },
] as const satisfies readonly Tema[]

export const CLAVE_COLORES = 'colores'
export const CLAVE_ESTILO = 'estilo'

/** Lo que diga el ajuste si existe; si no, el de siempre. Una copia de otra versión puede traer uno que aquí no está. */
const elegir = (temas: readonly Tema[], id: string | undefined): string => (temas.some((t) => t.id === id) ? id! : temas[0]!.id)
export const temaDe = (ajustes: ReadonlyMap<string, string>): { colores: string; estilo: string } => ({
  colores: elegir(COLORES, ajustes.get(CLAVE_COLORES)), estilo: elegir(ESTILOS, ajustes.get(CLAVE_ESTILO)),
})
