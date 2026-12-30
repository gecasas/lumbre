import type { Tienda } from '../estado/tienda'
import { delSistema, leerIdioma, tocaElegirIdioma, type Arranque } from './elegir'
import { idioma } from './index'

/** Copia para lo que se ve antes de leer los datos, o si no se pueden leer. El ajuste de verdad está en la base. */
const CLAVE_ARRANQUE = 'lumbre.idioma'

export function leerArranque(): Arranque {
  const sistema = delSistema(navigator.languages[0] ?? navigator.language)
  try {
    return { elegido: leerIdioma(localStorage.getItem(CLAVE_ARRANQUE)), sistema, deAntes: localStorage.getItem('lumbre.tema') !== null }
  } catch {
    return { elegido: null, sistema, deAntes: false }
  }
}

/** El idioma de la página, para lectores de pantalla y correctores, y la copia del arranque. */
export function seguirIdioma(tienda: Tienda): void {
  const poner = () => {
    document.documentElement.lang = idioma
    const estado = tienda.leer()
    if (estado.clase !== 'lista' || tocaElegirIdioma(estado)) return
    try {
      if (localStorage.getItem(CLAVE_ARRANQUE) !== idioma) localStorage.setItem(CLAVE_ARRANQUE, idioma)
    } catch {
      // Sin almacén, el primer instante sale en el del sistema. No se pierde nada.
    }
  }
  tienda.suscribir(poner)
  poner()
}
