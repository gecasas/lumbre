import { expect, it } from 'vitest'
import { crearDatosEnMemoria } from '../datos/memoria'
import { crearTienda } from '../estado/tienda'
import { ponerIdioma, type Idioma } from '../idioma'
import { buscarCiudades, CLAVE_CIUDAD, direccionBusqueda, escribirCiudad, interpretarBusqueda, leerCiudad, MALAGA } from './ciudad'
import { direccion, interpretar, temperatura } from './parte'

const sitio = (name: string, admin1: string | undefined, admin2: string | undefined, country: string, latitude = 1.23456, longitude = -2.34567) => ({ name, admin1, admin2, country, latitude, longitude, population: 5 })

it('quien ya usaba la app sigue en Málaga, y lo estropeado también', () => {
  for (const malo of [undefined, '', 'x', '1|2', '|3|Lugo|', '99|3|Lugo|', '1|200|Lugo|', 'a|b|Lugo|']) expect(leerCiudad(malo)).toBe(MALAGA)
})

it('guardada y leída es la misma, con las coordenadas aproximadas y sin pasar de lo que cabe en un ajuste', () => {
  const lugo = { nombre: 'Lugo', detalle: 'Galicia, España', latitud: 43.00992, longitud: -7.55602 }
  expect(leerCiudad(escribirCiudad(lugo))).toEqual({ ...lugo, latitud: 43.01, longitud: -7.56 })
  const larga = escribirCiudad({ nombre: 'Ñ|'.repeat(200), detalle: 'x\n'.repeat(400), latitud: -89.123456, longitud: -179.123456 })
  expect(larga.length).toBeLessThanOrEqual(200)
  expect(larga.split('|')).toHaveLength(4)
})

it('las repetidas se distinguen por región y país, y si no basta, por provincia', () => {
  expect(interpretarBusqueda({ results: [
    sitio('Santiago', 'Región Metropolitana', 'Santiago', 'Chile'), sitio('Santiago', 'Galicia', 'A Coruña', 'España', 42.9),
    sitio('Villanueva', 'Andalucía', 'Jaén', 'España'), sitio('Villanueva', 'Andalucía', 'Córdoba', 'España', 38.3), sitio('Mónaco', undefined, undefined, 'Mónaco'),
  ] })!.map((c) => `${c.nombre}: ${c.detalle}`)).toEqual([
    'Santiago: Región Metropolitana, Chile', 'Santiago: Galicia, España', 'Villanueva: Jaén, Andalucía, España', 'Villanueva: Córdoba, Andalucía, España', 'Mónaco: Mónaco',
  ])
  // El mismo, apuntado dos veces a un paso, sale una.
  expect(interpretarBusqueda({ results: [sitio('Londres', 'I', 'L', 'R', 51.51, -0.13), sitio('Londres', 'I', 'L', 'R', 51.51, -0.09)] })).toHaveLength(1)
  expect(interpretarBusqueda({ results: [sitio('A', 'B', 'C', 'D')] })![0]).toMatchObject({ latitud: 1.23, longitud: -2.35 })
})

it('sin resultados no es lo mismo que una respuesta rara', () => {
  expect(interpretarBusqueda({ generationtime_ms: 1 })).toEqual([])
  for (const mala of [null, 'x', { error: true, reason: 'y' }, { results: 'z' }]) expect(interpretarBusqueda(mala)).toBeNull()
  expect(interpretarBusqueda({ results: [null, { name: 'x' }, { name: 'y', latitude: 1, longitude: 999 }].filter(Boolean) })).toEqual([])
})

/** Como el buscador de verdad: solo encuentra por el nombre del idioma en que se le pregunta. */
const LONDRES = { id: 2643743, latitude: 51.50853, longitude: -0.12574, population: 8961989, es: ['Londres', 'Inglaterra', 'Reino Unido'], en: ['London', 'England', 'United Kingdom'] }
const CITY = { id: 2643741, latitude: 51.51279, longitude: -0.09184, population: 8072, es: ['Londres', 'Inglaterra', 'Reino Unido'], en: ['City of London', 'England', 'United Kingdom'] }
const CATAMARCA = { id: 3846616, latitude: -27.7, longitude: -67.1, population: 3004, es: ['Londres', 'Provincia de Catamarca', 'Argentina'], en: ['Londres', 'Catamarca', 'Argentina'] }
const ONTARIO = { id: 6058560, latitude: 42.98, longitude: -81.23, population: 422324, es: ['London', 'Ontario', 'Canadá'], en: ['London', 'Ontario', 'Canada'] }
const SITIOS = [CATAMARCA, ONTARIO, LONDRES, CITY]
const buscador = (falla: (u: URL) => boolean = () => false) => (direccion: string): Promise<unknown> => {
  const u = new URL(direccion)
  if (falla(u)) return Promise.reject(new Error('sin red'))
  const en = u.searchParams.get('language') as Idioma
  const como = (s: (typeof SITIOS)[number]) => ({ id: s.id, latitude: s.latitude, longitude: s.longitude, population: s.population, name: s[en][0], admin1: s[en][1], country: s[en][2] })
  if (u.pathname.endsWith('/get')) return Promise.resolve(como(SITIOS.find((s) => String(s.id) === u.searchParams.get('id'))!))
  const results = SITIOS.map(como).filter((s) => s.name === u.searchParams.get('name'))
  return Promise.resolve(results.length ? { results } : {})
}
const dichas = (c: { nombre: string; detalle: string }[] | null) => c?.map((x) => `${x.nombre}: ${x.detalle}`)

it.each([
  ['es', 'Londres: Inglaterra, Reino Unido'],
  ['en', 'London: England, United Kingdom'],
] as const)('«Londres» y «London» la encuentran la primera, con la app en %s y sin repetirla', async (en, primera) => {
  ponerIdioma(en)
  try {
    for (const nombre of ['Londres', 'London']) {
      const vistas = dichas(await buscarCiudades(nombre, buscador()))!
      expect(vistas[0]).toBe(primera)
      expect(new Set(vistas).size).toBe(vistas.length)
      expect(vistas.filter((v) => v === primera)).toHaveLength(1)
    }
  } finally {
    ponerIdioma('es')
  }
})

it('si falla uno de los dos idiomas vale el otro, y si no queda nada claro, no dice que no exista', async () => {
  const sinIngles = buscador((u) => u.searchParams.get('language') === 'en')
  expect(dichas(await buscarCiudades('Londres', sinIngles))![0]).toBe('Londres: Inglaterra, Reino Unido')
  expect(await buscarCiudades('Nowhere', sinIngles)).toBeNull()
  expect(await buscarCiudades('Nowhere', buscador())).toEqual([])
  expect(await buscarCiudades('Londres', buscador(() => true))).toBeNull()
  // Sin poder preguntar su nombre en este idioma, sale con el del otro.
  ponerIdioma('en')
  try {
    expect(dichas(await buscarCiudades('Londres', buscador((u) => u.pathname.endsWith('/get'))))![0]).toBe('Londres: Inglaterra, Reino Unido')
  } finally {
    ponerIdioma('es')
  }
})

it('solo sale el nombre buscado o las coordenadas aproximadas', () => {
  expect(new URL(direccionBusqueda(' La Coruña & x=1 ')).searchParams.get('name')).toBe('La Coruña & x=1')
  const p = new URL(direccion({ latitud: 43.00992, longitud: -7.55602 })).searchParams
  expect([...p.keys()]).toEqual(['latitude', 'longitude', 'current', 'hourly', 'timeformat', 'past_days', 'forecast_days'])
  expect([p.get('latitude'), p.get('longitude')]).toEqual(['43.01', '-7.56'])
})

it('la temperatura de una ciudad lejana usa su día y su noche', () => {
  const tokio = { latitud: 35.69, longitud: 139.69 }
  const ahora = new Date(Date.UTC(2026, 11, 25, 3)) // Las 12:00 en Tokio.
  const time = Array.from({ length: 96 }, (_, i) => Date.UTC(2026, 11, 24) / 1000 + i * 3600)
  const grados = time.map((t) => { const h = (new Date(t * 1000).getUTCHours() + 9) % 24; return h >= 7 && h < 17 ? 15 : 5 })
  const parte = interpretar({ current: { weather_code: 0 }, hourly: { time, temperature_2m: grados } }, ahora, tokio)!
  expect(parte.medias).toEqual([5, 15, 5, 15, 5])
  expect(temperatura(parte, ahora, tokio)).toEqual({ grados: 15, deNoche: false })
  expect(temperatura(parte, new Date(Date.UTC(2026, 11, 25, 12)), tokio)).toEqual({ grados: 5, deNoche: true })
})

it('la ciudad es un ajuste: se guarda y sigue tras releer', async () => {
  const tienda = crearTienda(crearDatosEnMemoria())
  await tienda.recargar()
  tienda.ajustar(CLAVE_CIUDAD, escribirCiudad({ nombre: 'Lugo', detalle: 'Galicia, España', latitud: 43.01, longitud: -7.56 }))
  await tienda.recargar()
  const e = tienda.leer()
  expect(e.clase === 'lista' && leerCiudad(e.ajustes.get(CLAVE_CIUDAD)).nombre).toBe('Lugo')
})
