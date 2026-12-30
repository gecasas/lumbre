/** La ciudad de la que se enseña el tiempo y se calculan el sol y la luna. Funciones puras: ni red ni datos. */
import { idioma, IDIOMAS, tx, type Idioma } from '../idioma'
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

const SERVICIO = 'https://geocoding-api.open-meteo.com/v1'
export const direccionBusqueda = (nombre: string, en: Idioma = idioma): string =>
  `${SERVICIO}/search?name=${encodeURIComponent(nombre.trim())}&count=${MAXIMO}&language=${en}&format=json`
export const direccionSitio = (id: number, en: Idioma = idioma): string => `${SERVICIO}/get?id=${id}&language=${en}&format=json`

const MAXIMO = 10
/** Más cerca que esto (unos diez kilómetros) y con el mismo nombre, es el mismo sitio apuntado dos veces. */
const CERCA = 0.1

interface Encontrada { id?: unknown; name?: unknown; latitude?: unknown; longitude?: unknown; admin1?: unknown; admin2?: unknown; admin3?: unknown; country?: unknown; population?: unknown }

/** `null` si la respuesta no es la que se espera. Si no hay ninguna, el buscador ni manda la lista. */
function listaDe(respuesta: unknown): Encontrada[] | null {
  if (typeof respuesta !== 'object' || respuesta === null || 'error' in respuesta) return null
  const lista = (respuesta as { results?: unknown }).results ?? []
  return Array.isArray(lista) ? (lista as unknown[]).filter((r): r is Encontrada => typeof r === 'object' && r !== null) : null
}

/** Lo que se enseña: cada sitio una vez, y sin dos renglones que digan lo mismo. */
function ciudadesDe(lista: readonly Encontrada[]): Ciudad[] {
  const sitios = lista.flatMap((r) => {
    const nombre = limpio(r.name, 60)
    if (!nombre || typeof r.latitude !== 'number' || typeof r.longitude !== 'number' || !enTierra(r.latitude, r.longitude)) return []
    const con = (...partes: unknown[]) => [...new Set(partes.map((p) => limpio(p, 50)).filter(Boolean))].join(', ')
    return [{ nombre, latitud: redondear(r.latitude), longitud: redondear(r.longitude), detalles: [con(r.admin1, r.country), con(r.admin2, r.admin1, r.country), con(r.admin3, r.admin2, r.admin1, r.country)] as const }]
  }).filter((s, i, todos) => todos.findIndex((o) => o.nombre === s.nombre && Math.abs(o.latitud - s.latitud) < CERCA && Math.abs(o.longitud - s.longitud) < CERCA) === i)
  // La provincia y el municipio solo hacen falta si sin ellos hay dos iguales.
  const igual = (a: (typeof sitios)[number], n: 0 | 1) => sitios.filter((b) => b.nombre === a.nombre && b.detalles[n] === a.detalles[n]).length > 1
  return sitios
    .map((s) => ({ nombre: s.nombre, detalle: s.detalles[!igual(s, 0) ? 0 : !igual(s, 1) ? 1 : 2], latitud: s.latitud, longitud: s.longitud }))
    .filter((s, i, todos) => todos.findIndex((o) => o.nombre === s.nombre && o.detalle === s.detalle) === i)
}

export function interpretarBusqueda(respuesta: unknown): Ciudad[] | null {
  const lista = listaDe(respuesta)
  return lista && ciudadesDe(lista)
}

const llano = (t: unknown): string => limpio(t, 60).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/**
 * Busca en los dos idiomas, porque el buscador solo entiende «Londres» si se le pregunta en español. Cada sitio sale
 * una vez y con su nombre en el idioma de ahora. `null` si no se ha podido saber.
 */
export async function buscarCiudades(nombre: string, pedir: (direccion: string) => Promise<unknown>): Promise<Ciudad[] | null> {
  const [enEste, ...enOtros] = await Promise.all([idioma, ...IDIOMAS.filter((i) => i !== idioma)].map((i) => pedir(direccionBusqueda(nombre, i)).then(listaDe, () => null)))
  const listas = [enEste, ...enOtros].flatMap((l) => l ?? [])
  // Si falla uno y el otro no encuentra nada, no se puede decir que no exista.
  if (!listas.length) return enEste && enOtros.every(Boolean) ? [] : null
  const buscado = llano(nombre)
  const claveDe = (r: Encontrada) => (typeof r.id === 'number' ? r.id : r)
  const exactas = new Set(listas.filter((r) => llano(r.name) === buscado).map(claveDe))
  const unicas = [...new Map([...listas].reverse().map((r) => [claveDe(r), r])).values()].reverse()
  const gente = (r: Encontrada) => (typeof r.population === 'number' ? r.population : 0)
  const mejores = unicas.sort((a, b) => Number(exactas.has(claveDe(b))) - Number(exactas.has(claveDe(a))) || gente(b) - gente(a)).slice(0, MAXIMO)
  // Lo que solo conoce el otro idioma viene con su nombre: se pide en este, y si no se puede, vale ese.
  const deEste = new Set(enEste ?? [])
  return ciudadesDe(await Promise.all(mejores.map(async (r) => {
    if (deEste.has(r) || typeof r.id !== 'number') return r
    const suyo = await pedir(direccionSitio(r.id)).catch(() => null)
    return listaDe({ results: [suyo] })?.find((x) => x.id === r.id) ?? r
  })))
}
