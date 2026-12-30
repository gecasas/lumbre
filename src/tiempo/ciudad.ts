/** La ciudad de la que se enseña el tiempo y se calculan el sol y la luna. Funciones puras: ni red ni datos. */
import { idioma, tx } from '../idioma'
import type { Lugar } from '../paisaje/astros'

export interface Ciudad extends Lugar {
  nombre: string
  /** Región y país, para distinguir las que se llaman igual. */
  detalle: string
}

/** La de siempre no la ha escrito nadie: su detalle va en el idioma de ahora. */
export const MALAGA: Ciudad = { nombre: 'Málaga', get detalle() { return tx.ciudad.deMalaga }, latitud: 36.7213, longitud: -4.4214 }
export const CLAVE_CIUDAD = 'ciudad'

/** Con dos decimales hay un kilómetro de margen: basta para el tiempo y no dice dónde vive nadie. */
const redondear = (n: number): number => Math.round(n * 100) / 100
const enTierra = (latitud: number, longitud: number): boolean => Math.abs(latitud) <= 90 && Math.abs(longitud) <= 180
const limpio = (t: unknown, largo: number): string => (typeof t === 'string' ? t.replace(/[|\s]+/g, ' ').trim().slice(0, largo) : '')

/** Cabe en un ajuste: así entra en las copias y en el JSON sin tabla propia. */
export const escribirCiudad = (c: Ciudad): string => [redondear(c.latitud), redondear(c.longitud), limpio(c.nombre, 60), limpio(c.detalle, 110)].join('|')
/** Sin elegir ninguna, o si lo guardado no se entiende, es Málaga. */
export function leerCiudad(texto: string | undefined): Ciudad {
  const [latitud, longitud, nombre, detalle] = (texto ?? '').split('|')
  if (!latitud || !longitud || !nombre || !enTierra(Number(latitud), Number(longitud))) return MALAGA
  return { nombre, detalle: detalle ?? '', latitud: Number(latitud), longitud: Number(longitud) }
}

export const direccionBusqueda = (nombre: string): string =>
  `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(nombre.trim())}&count=10&language=${idioma}&format=json`

interface Encontrada { name?: unknown; latitude?: unknown; longitude?: unknown; admin1?: unknown; admin2?: unknown; country?: unknown }

/** `null` si la respuesta no es la que se espera. Si no hay ninguna, el buscador ni manda la lista. */
export function interpretarBusqueda(respuesta: unknown): Ciudad[] | null {
  if (typeof respuesta !== 'object' || respuesta === null || 'error' in respuesta) return null
  const lista = (respuesta as { results?: unknown }).results ?? []
  if (!Array.isArray(lista)) return null
  const sitios = (lista as Encontrada[]).flatMap((r) => {
    const nombre = limpio(r.name, 60)
    if (!nombre || typeof r.latitude !== 'number' || typeof r.longitude !== 'number' || !enTierra(r.latitude, r.longitude)) return []
    const con = (...partes: unknown[]) => [...new Set(partes.map((p) => limpio(p, 50)).filter(Boolean))].join(', ')
    return [{ nombre, latitud: redondear(r.latitude), longitud: redondear(r.longitude), corto: con(r.admin1, r.country), largo: con(r.admin2, r.admin1, r.country) }]
  })
  // La provincia solo hace falta si sin ella hay dos iguales.
  const igual = (a: (typeof sitios)[number]) => sitios.filter((b) => b.nombre === a.nombre && b.corto === a.corto).length > 1
  return sitios.map((s) => ({ nombre: s.nombre, detalle: igual(s) ? s.largo : s.corto, latitud: s.latitud, longitud: s.longitud }))
}
