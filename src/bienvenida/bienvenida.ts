import type { Contenido } from '../datos/datos'

/** Sin el ajuste no se ha respondido nunca. Se guarda al responder: ni la bienvenida ni el tour vuelven a salir solos. */
export const CLAVE_BIENVENIDA = 'bienvenida'
export const HECHA = 'hecha'

/** Los ajustes no cuentan: la app anota alguno por su cuenta, como el tiempo, sin que nadie haya hecho nada. */
function vacia(c: Contenido): boolean {
  const listas = [c.habitos, c.pausas, c.tarjetas, c.pendientes, c.eventos, c.vacaciones, c.movimientos, c.categorias, c.limites, c.objetivos]
  return listas.every((l) => l.length === 0) && c.animos.size === 0
}

export const tocaBienvenida = (c: Contenido): boolean => !c.ajustes.has(CLAVE_BIENVENIDA) && vacia(c)
