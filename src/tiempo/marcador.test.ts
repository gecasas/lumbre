import { expect, it } from 'vitest'
import { TIEMPOS } from '../paisaje/escena'
import { anchoMarcador, iconoTiempo, seMueve } from './marcador'
import { TRAMOS_MALAGA as tramos } from './tramos'

it('cada tiempo tiene su icono, distinto de día y de noche, y del mismo tamaño', () => {
  const vistos = new Set<string>()
  for (const t of TIEMPOS)
    for (const noche of [false, true]) {
      const d = iconoTiempo(t, noche)
      expect([d.ancho, d.alto], t).toEqual([11, 9])
      for (const f of d.filas) for (const c of f) expect(c === '.' || d.colores[c], `${t}: «${c}»`).toBeTruthy()
      vistos.add(d.filas.join())
    }
  expect(vistos.size).toBe(TIEMPOS.length * 2)
})

it('solo se mueve con mucho frío o mucho calor, y el ancho sigue a las cifras', () => {
  const m = (grados: number | null) => ({ tiempo: 'despejado', noche: false, grados, tramos }) as const
  expect([null, -2, 8, 9, 20, 32, 33].map((g) => seMueve(m(g)))).toEqual([false, true, true, false, false, false, true])
  expect(anchoMarcador(m(null))).toBeLessThan(anchoMarcador(m(5)))
  expect(anchoMarcador(m(5))).toBeLessThan(anchoMarcador(m(-15)))
})
