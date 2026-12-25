/** Los dos ajustes de aspecto. Uno es solo color y el otro solo forma: cualquiera va con cualquiera. */
export interface Tema { id: string; nombre: string; nota: string }

/** Cada uno es un bloque de `estilos/colores.css`. El primero es el de siempre. */
export const COLORES = [
  { id: 'brasa', nombre: 'Brasa', nota: 'Noche azul y fuego' },
  { id: 'vino', nombre: 'Vino dulce', nota: 'Moscatel sobre granate' },
  { id: 'biznaga', nombre: 'Biznaga', nota: 'Jazmín en la noche verde' },
  { id: 'carbon', nombre: 'Carbón', nota: 'Casi negro y una brasa' },
  { id: 'fosforo', nombre: 'Fósforo', nota: 'Pantalla de las antiguas' },
  { id: 'cal', nombre: 'Cal', nota: 'Pared blanca y tejas' },
  { id: 'azulejo', nombre: 'Azulejo', nota: 'Cobalto sobre esmalte' },
  { id: 'albero', nombre: 'Albero', nota: 'Arena de plaza' },
  { id: 'gazpacho', nombre: 'Gazpacho', nota: 'Tomate y pepino' },
] as const satisfies readonly Tema[]

/** Cada uno es un archivo `estilos/estilo-<id>.css`. */
export const ESTILOS = [
  { id: 'pixel', nombre: 'Píxel', nota: 'Esquinas mordidas' },
  { id: 'cuaderno', nombre: 'Cuaderno', nota: 'Cuadrícula y lápiz' },
  { id: 'ventanas', nombre: 'Ventanas', nota: 'Escritorio de los noventa' },
  { id: 'cartel', nombre: 'Cartel', nota: 'Feria, toldo y lunares' },
  { id: 'mosaico', nombre: 'Mosaico', nota: 'Cenefa y rombos' },
  { id: 'terminal', nombre: 'Terminal', nota: 'Corchetes y sin cajas' },
] as const satisfies readonly Tema[]

export const CLAVE_COLORES = 'colores'
export const CLAVE_ESTILO = 'estilo'

/** Lo que diga el ajuste si existe; si no, el de siempre. Una copia de otra versión puede traer uno que aquí no está. */
const elegir = (temas: readonly Tema[], id: string | undefined): string => (temas.some((t) => t.id === id) ? id! : temas[0]!.id)
export const temaDe = (ajustes: ReadonlyMap<string, string>): { colores: string; estilo: string } => ({
  colores: elegir(COLORES, ajustes.get(CLAVE_COLORES)), estilo: elegir(ESTILOS, ajustes.get(CLAVE_ESTILO)),
})
