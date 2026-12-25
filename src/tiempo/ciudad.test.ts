import { expect, it } from 'vitest'
import { crearDatosEnMemoria } from '../datos/memoria'
import { crearTienda } from '../estado/tienda'
import { CLAVE_CIUDAD, direccionBusqueda, escribirCiudad, interpretarBusqueda, leerCiudad, MALAGA } from './ciudad'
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
    sitio('Santiago', 'Región Metropolitana', 'Santiago', 'Chile'), sitio('Santiago', 'Galicia', 'A Coruña', 'España'),
    sitio('Villanueva', 'Andalucía', 'Jaén', 'España'), sitio('Villanueva', 'Andalucía', 'Córdoba', 'España'), sitio('Mónaco', undefined, undefined, 'Mónaco'),
  ] })!.map((c) => `${c.nombre}: ${c.detalle}`)).toEqual([
    'Santiago: Región Metropolitana, Chile', 'Santiago: Galicia, España', 'Villanueva: Jaén, Andalucía, España', 'Villanueva: Córdoba, Andalucía, España', 'Mónaco: Mónaco',
  ])
  expect(interpretarBusqueda({ results: [sitio('A', 'B', 'C', 'D')] })![0]).toMatchObject({ latitud: 1.23, longitud: -2.35 })
})

it('sin resultados no es lo mismo que una respuesta rara', () => {
  expect(interpretarBusqueda({ generationtime_ms: 1 })).toEqual([])
  for (const mala of [null, 'x', { error: true, reason: 'y' }, { results: 'z' }]) expect(interpretarBusqueda(mala)).toBeNull()
  expect(interpretarBusqueda({ results: [null, { name: 'x' }, { name: 'y', latitude: 1, longitude: 999 }].filter(Boolean) })).toEqual([])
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
