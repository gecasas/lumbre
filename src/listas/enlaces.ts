import { llano } from './campos'

/**
 * La dirección lista para guardar y abrir, o `null` si no es una página de internet. Solo http y https: ni archivos ni
 * programas. Rust lo comprueba otra vez al abrirla.
 */
export function leerEnlace(texto: string): string | null {
  const t = texto.trim()
  if (!t || /\s/.test(t)) return null
  // «ejemplo.es/algo» también vale. «localhost:3000» o «mailto:x» no son un sitio escrito a medias.
  const completo = /^[a-z][a-z\d+.-]*:/i.test(t) ? t : /^[^/?#@]+\.[^/?#@.]{2,}(?:[/?#]|$)/.test(t) ? `https://${t}` : null
  if (!completo) return null
  try {
    const url = new URL(completo)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    // Lo que el navegador deja pasar y a una orden del sistema no se le debe dar.
    const limpio = url.href.replace(/["<>\\^`{|}]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)
    return limpio.length <= 2000 ? limpio : null
  } catch {
    return null
  }
}
/** «filmaffinity.com», para enseñarlo corto. */
export const sitioDe = (enlace: string): string => {
  try { return new URL(enlace).hostname.replace(/^www\./, '') } catch { return enlace }
}
/** El sitio en Google Maps, por su nombre y su ubicación. Solo se abre al pulsar su botón. */
export function enElMapa(nombre: string, ubicacion: string): string {
  const [n, u] = [nombre.trim(), ubicacion.trim()]
  const busca = llano(u).includes(llano(n)) ? u : `${n}, ${u}`
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(busca.replace(/\p{Cs}/gu, '')).replace(/[!'()*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)}`
}
