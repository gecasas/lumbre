import { describe, expect, it } from 'vitest'
import { CATALOGO } from '../catalogo'
import { cimaEn } from '../malaga'
import { dibujarCiudad, LINTERNA, origenVisible } from '../malaga/ciudad'
import { azar } from '../rejilla'
import { pintarFigura } from './figura'
import { recorrido, vigia, type Cuadro, type Terreno } from './trayecto'

const ciudad = dibujarCiudad()
const ventana = (ancho: number): Terreno => ({ desde: origenVisible(ancho), hasta: origenVisible(ancho) + ancho - 1, cima: (x) => cimaEn(ciudad, x) })
const ANCHOS = [427, 640, 853]
const SEMILLAS = Array.from({ length: 40 }, (_, i) => Math.floor(azar(i + 1)() * 2 ** 31))
const todos = (f: (cuadros: Cuadro[], t: Terreno, semilla: number) => void) => {
  for (const ancho of ANCHOS)
    for (const s of SEMILLAS) {
      const t = ventana(ancho)
      f(recorrido(t, s), t, s)
      f(vigia(t, s, LINTERNA.x), t, s)
    }
}
/** Cada vez que el anzuelo está clavado, sin cortes. */
const colgadas = (cuadros: Cuadro[]) => {
  const tramos: Cuadro[][] = []
  cuadros.forEach((c, i) => {
    if (!c.sedal?.firme) return
    if (cuadros[i - 1]?.sedal?.firme && cuadros[i - 1]!.sedal!.x === c.sedal.x) tramos.at(-1)!.push(c)
    else tramos.push([c])
  })
  return tramos
}

describe('El Boquerón', () => {
  it('cruza la ciudad entera, de un lado al otro, y no se eterniza', () => {
    for (const ancho of ANCHOS)
      for (const s of SEMILLAS) {
        const t = ventana(ancho)
        const c = recorrido(t, s)
        const [a, b] = [c[0]!.x, c.at(-1)!.x]
        expect(Math.min(a, b)).toBeLessThan(t.desde)
        expect(Math.max(a, b)).toBeGreaterThan(t.hasta)
        expect(c.length).toBeLessThan(12 * 70)
        expect(colgadas(c).length).toBeGreaterThanOrEqual(2)
      }
  })

  it('el sedal clavado acaba siempre en un punto del dibujo que aguanta', () => {
    todos((c, t) => {
      for (const { sedal } of c) if (sedal?.firme) expect(t.cima(sedal.x)).toEqual({ y: sedal.y, gancho: true })
    })
  })

  it('se mueve con peso: baja acelerando, frena al subir y se suelta arriba', () => {
    let [abajo, arriba, n] = [0, 0, 0]
    todos((c) => {
      for (const tramo of colgadas(c)) {
        if (tramo.length < 10) continue
        const v = tramo.slice(1).map((q, i) => Math.hypot(q.x - tramo[i]!.x, q.y - tramo[i]!.y))
        const hondo = tramo.reduce((m, q, i) => (q.y > tramo[m]!.y ? i : m), 0)
        if (hondo < 2 || hondo > v.length - 3) continue
        abajo += v[hondo]!
        arriba += v.at(-1)!
        n++
      }
    })
    expect(n).toBeGreaterThan(200)
    expect(abajo / n).toBeGreaterThan((arriba / n) * 1.25)
  })

  it('no da saltos ni atraviesa el paseo', () => {
    todos((c) => {
      c.forEach((q, i) => {
        expect(q.y).toBeLessThanOrEqual(93)
        if (i) expect(Math.hypot(q.x - c[i - 1]!.x, q.y - c[i - 1]!.y)).toBeLessThan(13)
      })
    })
  })

  it('no repite: cada semilla da otro recorrido y otras pausas, y la misma da el mismo', () => {
    const t = ventana(640)
    for (const f of [recorrido, (u: Terreno, s: number) => vigia(u, s, LINTERNA.x)]) {
      expect(new Set(SEMILLAS.map((s) => JSON.stringify(f(t, s).map((q) => Math.round(q.x))))).size).toBe(SEMILLAS.length)
      expect(f(t, 7)).toEqual(f(t, 7))
    }
  })

  it('el vigía pasa un rato en lo alto de la Farola: mira a los dos lados, se agacha y pesca', () => {
    for (const s of SEMILLAS) {
      const c = vigia(ventana(427), s, LINTERNA.x)
      const quieto = c.filter((q) => q.x === LINTERNA.x)
      expect(quieto.length).toBeGreaterThan(12 * 8)
      expect(new Set(quieto.map((q) => q.mira)).size).toBe(2)
      expect(quieto.some((q) => q.piernas === 'cuclillas')).toBe(true)
      expect(quieto.some((q) => q.piernas === 'sentado' && q.sedal)).toBe(true)
      expect(colgadas(c).length).toBeGreaterThan(0)
    }
  })

  it('mide lo que la gente del paseo: seis píxeles y la aleta', () => {
    const filas: number[] = []
    const quieto: Cuadro = { x: 50, y: 50, mira: 1, inclina: 0, piernas: 'pie', capa: [45, 52], cana: [52, 50], sedal: null }
    pintarFigura((_, y) => filas.push(Math.round(y)), quieto)
    expect(Math.max(...filas) - Math.min(...filas) + 1).toBe(7)
  })

  it('el sedal sale de la punta de la caña', () => {
    todos((c) => {
      const con = c.find((q) => q.sedal?.firme)!
      const puntos: string[] = []
      pintarFigura((x, y, tono) => tono === '#ffffff' && puntos.push(`${Math.round(x)},${Math.round(y)}`), con)
      expect(puntos[0]).toBe(`${Math.round(con.cana[0])},${Math.round(con.cana[1]) + (con.piernas === 'cuclillas' ? 1 : 0)}`)
      expect(puntos.at(-1)).toBe(`${con.sedal!.x},${con.sedal!.y}`)
    })
  })

  it('tiene dos formas, y sigue acudiendo al foco', () => {
    const b = CATALOGO.find((s) => s.id === 'enmascarado')!
    expect(b.formas).toEqual(['recorrido', 'vigía'])
    expect(b.trasDe).toBe('foco')
  })
})
