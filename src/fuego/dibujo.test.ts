import { expect, it } from 'vitest'
import { CUADROS, dibujarFuego } from './dibujo'

/** Una huella de todos los fotogramas, en los tres modos: los fuegos gustan como están. */
it('el dibujo de los fuegos no cambia', () => {
  let n = 7
  for (let nivel = 0; nivel <= 7; nivel++)
    for (const modo of ['encendido', 'apagado', 'pausa'] as const)
      for (let c = 0; c < CUADROS; c++) {
        const { rejilla, paleta } = dibujarFuego(nivel, modo, c)
        for (const celda of rejilla.celdas) for (const parte of paleta[celda] ?? [1]) n = (n * 31 + Math.round(parte)) % 1000003
      }
  expect(n).toMatchInlineSnapshot(`926728`)
})
