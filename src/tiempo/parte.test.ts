import { expect, it } from 'vitest'
import { MALAGA } from './ciudad'
import { cieloDe, cieloSabido, escribirParte, interpretar, leerParte, MINUTO, sinActualizar, temperatura, tiempoDe, tocaPedir } from './parte'

const AHORA = new Date(2026, 11, 24, 14, 30)
/** Dos días y medio de horas: 20° de día (de 9 a 18) y 8° de noche. */
const inicio = new Date(2026, 11, 23).getTime()
const time = Array.from({ length: 96 }, (_, i) => inicio / 1000 + i * 3600)
const respuesta = { current: { weather_code: 61, wind_speed_10m: 12.4 }, hourly: { time, temperature_2m: time.map((_, i) => (i % 24 >= 9 && i % 24 <= 18 ? 20 : 8)) } }
const parte = interpretar(respuesta, AHORA, MALAGA)!

it('la temperatura es la media de las horas de día y, tras la puesta, la de la noche', () => {
  expect(parte.medias).toEqual([8, 20, 8, 20, 8])
  expect(temperatura(parte, AHORA, MALAGA)).toEqual({ grados: 20, deNoche: false })
  expect(temperatura(parte, new Date(2026, 11, 24, 20), MALAGA)).toEqual({ grados: 8, deNoche: true })
  expect(temperatura(parte, new Date(2026, 11, 24, 3), MALAGA)).toEqual({ grados: 8, deNoche: true })
  // El parte de ayer aún sirve para mañana, pero no para siempre.
  expect(temperatura(parte, new Date(2026, 11, 25, 12), MALAGA)?.grados).toBe(20)
  expect(temperatura(parte, new Date(2026, 11, 28, 12), MALAGA)).toBeNull()
})

it('guardado y leído es igual, cabe en un ajuste, y lo estropeado no se usa', () => {
  const texto = escribirParte({ ...parte, medias: [null, ...parte.medias.slice(1)] })
  expect(texto.length).toBeLessThan(200)
  expect(leerParte(texto)).toEqual({ ...parte, medias: [null, 20, 8, 20, 8] })
  // El que dejó la versión anterior, sin viento, sigue valiendo.
  expect(leerParte(texto.split('|').slice(0, 8).join('|'))).toEqual({ ...parte, medias: [null, 20, 8, 20, 8], viento: null })
  for (const malo of [undefined, '', 'hola', '1|2|3', `${escribirParte(parte)}|9`]) expect(leerParte(malo)).toBeNull()
  for (const mala of [null, {}, { current: {} }, { error: true, reason: 'x' }]) expect(interpretar(mala, AHORA, MALAGA)).toBeNull()
})

it('cada código es uno de los siete tiempos', () => {
  expect([0, 1, 2, 3, 45, 48, 53, 65, 82, 73, 86, 95, 99].map(tiempoDe)).toEqual([
    'despejado', 'despejado', 'nuboso', 'cubierto', 'niebla', 'niebla', 'lluvia', 'lluvia', 'lluvia', 'nieve', 'nieve', 'tormenta', 'tormenta',
  ])
})

it('se pide cada 30 minutos como mucho, avisa si se queda viejo y acaba por no usarse', () => {
  const tras = (min: number) => new Date(AHORA.getTime() + min * MINUTO)
  expect([0, 29, 30].map((m) => tocaPedir(parte, tras(m)))).toEqual([false, false, true])
  expect([tocaPedir(null, AHORA), tocaPedir(parte, tras(-5))]).toEqual([true, true])
  expect([35, 41].map((m) => sinActualizar(parte, tras(m)))).toEqual([false, true])
  expect([60, 13 * 60].map((m) => cieloDe(parte, tras(m)))).toEqual(['lluvia', 'despejado'])
  // El dibujo necesita un cielo; el letrero, si no se sabe, calla.
  expect([cieloSabido(parte, AHORA), cieloSabido(parte, tras(13 * 60)), cieloSabido(null, AHORA)]).toEqual(['lluvia', null, null])
})

it('con viento fuerte se dice «viento», salvo que haya algo peor', () => {
  const con = (codigo: number, viento: number | null) => cieloSabido({ ...parte, codigo, viento }, AHORA)
  expect([con(0, 38), con(0, 39), con(3, 60), con(95, 60), con(73, 60), con(0, null)]).toEqual(['despejado', 'viento', 'viento', 'tormenta', 'nieve', 'despejado'])
})
