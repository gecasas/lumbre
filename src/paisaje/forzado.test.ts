import { expect, it } from 'vitest'
import { forzar, hayForzado, horaDelDibujo, lanzar, leerForzado, volverALaRealidad } from './forzado'

it('la hora forzada no toca la de la app, y volver a la realidad lo quita todo', () => {
  const ahora = new Date(2026, 11, 24, 14, 30)
  forzar({ minutos: 22 * 60, tiempo: 'nieve' })
  lanzar('gato')
  const primera = leerForzado().sorpresa
  lanzar('gato')
  // La misma otra vez es otro lanzamiento.
  expect(leerForzado().sorpresa).not.toEqual(primera)
  expect(horaDelDibujo(ahora, leerForzado())).toEqual(new Date(2026, 11, 24, 22, 0))
  expect(ahora).toEqual(new Date(2026, 11, 24, 14, 30))
  volverALaRealidad()
  expect([hayForzado(leerForzado()), horaDelDibujo(ahora, leerForzado())]).toEqual([false, ahora])
})
