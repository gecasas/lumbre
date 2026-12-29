/**
 * Los trofeos conseguidos que aún no se han enseñado, en orden. Están en un ajuste: si la app se cierra antes de que
 * salga el aviso, sale al volver. Funciones puras.
 */
import { FICHA } from './fichas'

export const CLAVE_AVISAR = 'trofeos.avisar'
export const porAvisar = (ajustes: ReadonlyMap<string, string>): string[] => (ajustes.get(CLAVE_AVISAR) ?? '').split(',').filter((id) => FICHA.has(id))
const escribir = (ids: readonly string[]): string | null => ids.join() || null
/** Lo que hay que guardar para añadir uno al final o para quitar el que ya se ha enseñado. */
export const conAviso = (ajustes: ReadonlyMap<string, string>, id: string): string | null => escribir([...new Set([...porAvisar(ajustes), id])])
export const sinAviso = (ajustes: ReadonlyMap<string, string>, id: string): string | null => escribir(porAvisar(ajustes).filter((x) => x !== id))
