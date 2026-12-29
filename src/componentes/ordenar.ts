/** Las cuentas de reordenar arrastrando. Ni página ni React: medidas que entran y sitios que salen. */

export interface Sitio { x: number; y: number; ancho: number; alto: number }

/** En una sola columna o en rejilla: lo dice si hay alguno al lado del primero. */
export const enColumna = (sitios: readonly Sitio[]): boolean => sitios.every((s) => Math.abs(s.x - sitios[0]!.x) < 2)

/** Lo que hay que acercarse a otro sitio para dejar el de ahora. Evita ir y venir con el pulso. */
const AGARRE = 10

/**
 * En qué puesto cae lo que se lleva. `sitios` son los de todos en su orden, con el hueco en el puesto `hueco`, y `x` e
 * `y` la esquina de lo que va en la mano.
 */
export function puestoPara(sitios: readonly Sitio[], hueco: number, x: number, y: number): number {
  const mio = sitios[hueco]!
  if (enColumna(sitios)) {
    // Pasa a otro al cubrirle la mitad. Vale igual al ir y al volver, aunque midan distinto.
    let puesto = hueco
    while (puesto < sitios.length - 1 && y + mio.alto > sitios[puesto + 1]!.y + sitios[puesto + 1]!.alto / 2) puesto++
    while (puesto > 0 && puesto <= hueco && y < sitios[puesto - 1]!.y + sitios[puesto - 1]!.alto / 2) puesto--
    return puesto
  }
  const lejos = (s: Sitio) => Math.hypot(s.x - x, s.y - y)
  let puesto = hueco
  let menor = lejos(mio) - AGARRE
  sitios.forEach((s, i) => {
    const d = lejos(s)
    if (d < menor) [puesto, menor] = [i, d]
  })
  return puesto
}

/** El mismo orden con uno llevado delante de otro, o al final si no hay otro. */
export function llevarAntes(ids: readonly number[], id: number, antesDe: number | null): number[] {
  const nuevo = ids.filter((x) => x !== id)
  const i = antesDe === null ? -1 : nuevo.indexOf(antesDe)
  nuevo.splice(i < 0 ? nuevo.length : i, 0, id)
  return nuevo
}

/** Lo que salta el foco con cada flecha: arriba y abajo cambian de fila. `null` si ahí ya no hay sitio. */
export function puestoConFlecha(tecla: string, puesto: number, cuantos: number, columnas: number): number | null {
  const salto = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columnas, ArrowDown: columnas }[tecla]
  if (!salto) return null
  const hasta = puesto + salto
  return hasta < 0 || hasta >= cuantos ? null : hasta
}

const BORDE = 90
const DEPRISA = 1500
/** Píxeles por segundo que corre la página al llevar algo cerca de un borde: más cuanto más cerca. */
export function correr(y: number, desde: number, hasta: number): number {
  const borde = Math.min(BORDE, (hasta - desde) / 4)
  const dentro = y < desde + borde ? y - desde - borde : y > hasta - borde ? y - hasta + borde : 0
  const fuerza = Math.max(-1, Math.min(1, dentro / borde))
  return Math.round(DEPRISA * fuerza * Math.abs(fuerza))
}
