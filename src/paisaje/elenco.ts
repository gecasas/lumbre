/** Lo que comparten los eventos: gente a la escala del paseo, colores con la luz de la hora y salpicaduras. */
import { colorear, dibujo, type Pincel } from './dibujos'
import { empaquetar, hex, mezclar, suerte, type Capa } from './rejilla'
import type { Lugar } from './sorpresa'

/** La fila que pisa la gente, y la de las ruedas de quien va por la calle. */
export const SUELO = 96
export const CALZADA = 94
/** Primera columna del mundo con playa delante. */
export const PLAYA = 632

/** Todas miden seis filas de pie, como la gente que pasa. */
const POSES = {
  quieto: '.p.\n.c.\nttt\nttt\nbbb\nb.b',
  anda: '.p.\n.c.\nttt\nttt\nbbb\nb.b',
  anda2: '.p.\n.c.\nttt\nttt\n.bb\n.b.',
  corre: '..p.\n..c.\n.ttc\nctt.\n.bbb\nb...',
  corre2: '..p.\n..c.\n.tt.\n.ttc\n.bb.\n.b..',
  saluda: '.p.c\n.c.t\nttt.\nttt.\nbbb.\nb.b.',
  brazos: 'c.p.c\nt.c.t\n.ttt.\n.ttt.\n.bbb.\n.b.b.',
  senala: '.p...\n.c...\ntttcc\nttt..\nbbb..\nb.b..',
  agachado: '.p..\n.cc.\ntttc\nbbb.',
  sentado: '.p..\n.c..\nttc.\nttbb\n...b',
  culo: '..p.\n..c.\nctt.\n.tbb',
  nino: '.p.\nccc\nttt\nb.b',
  nino2: '.p.\nccc\nttt\n.b.',
  ninoBrazos: 'cpc\n.c.\nttt\nb.b',
} as const
export type Pose = keyof typeof POSES
export type Ropa = Readonly<Record<'p' | 'c' | 't' | 'b', string>>

const PIELES = ['#e8b48c', '#c98d66', '#8a5a3e', '#f0c8a4']
const PELOS = ['#3b2a26', '#6b4630', '#c9a35a', '#a34a2e']
const ROPAS = ['#c4553d', '#3f6f9a', '#e2b25e', '#5f8f6a', '#8a6aa8', '#efe6d2', '#d98aa0', '#2f8f8a']
const ABRIGOS = ['#5a4038', '#33415c', '#6b3a3a', '#3f5248', '#a34a3a', '#4a3a5a']
/** Alguien cualquiera, vestido para la época. */
export function vecino(l: Lugar, n: number): Ropa {
  const uno = (lista: readonly string[], k: number) => lista[Math.floor(suerte(l.semilla % 997 + n * 3.7, k) * lista.length)]!
  return { p: l.estacion === 'invierno' ? uno(ROPAS, 5) : uno(PELOS, 1), c: uno(PIELES, 2), t: uno(l.estacion === 'invierno' ? ABRIGOS : ROPAS, 3), b: uno(['#33415c', '#4a4038', '#6b6f78'], 4) }
}
export type Persona = (pose: Pose, alReves?: boolean) => Capa
/** Sus posturas ya coloreadas. Se guardan: cada una se hace una vez. */
export function persona(l: Lugar, ropa: Ropa): Persona {
  const hechas = new Map<string, Capa>()
  return (pose, alReves = false) => {
    const clave = pose + String(alReves)
    if (!hechas.has(clave)) hechas.set(clave, colorear(dibujo(POSES[pose], ropa), l.tinte, alReves))
    return hechas.get(clave)!
  }
}
/** El paso que toca al andar o correr. */
export const paso = (t: number, corre = false): Pose => (Math.floor(t / (corre ? 2 : 4)) % 2 ? (corre ? 'corre' : 'anda') : corre ? 'corre2' : 'anda2')
/** Con los pies en el paseo. `sube` lo levanta. */
export const pisar = (p: Pincel, capa: Capa, x: number, presencia = 1, sube = 0): void => p.poner(capa, x, SUELO + 1 - capa.alto - sube, { presencia })

/** Colores `#rrggbb` con la luz de la hora. `conserva`, cuánto brillan por sí mismos. */
export function paleta(l: Lugar, conserva = 0): (c: string) => number {
  const hechos = new Map<string, number>()
  return (c) => hechos.get(c) ?? (hechos.set(c, empaquetar(mezclar(l.tinte(hex(c)), hex(c), conserva))), hechos.get(c)!)
}

/** El trozo de mar que no tapan ni el letrero ni la playa. */
export const marLibre = (l: Lugar) => ({ desde: Math.min(l.ancho - 100, 168), hasta: Math.min(l.ancho, Math.max(PLAYA + 14 - l.origen, 250)) })

/** Gotas que saltan y un anillo que se abre. `k`, fotogramas desde que toca el agua. */
export function salpica(p: Pincel, x: number, agua: number, k: number, color: number, fuerza = 1): void {
  if (k < 0 || k > 12) return
  for (let n = -2; n <= 2; n++) {
    const y = Math.sin((k / 9) * Math.PI) * (5 - Math.abs(n)) * fuerza
    if (k < 9) p.punto(x + n * (0.6 + k * 0.22) * fuerza, agua - y, color)
  }
  if (k > 2) for (const lado of [-1, 1]) for (let n = 0; n < 2; n++) p.punto(x + lado * ((k - 1) * 0.7 * fuerza + n), agua + 1, color)
}

/** De 0 a 1 entre dos momentos. */
export const tramo = (t: number, desde: number, hasta: number): number => Math.max(0, Math.min(1, (t - desde) / (hasta - desde)))
/** Arranca y frena. */
export const suave = (k: number): number => k * k * (3 - 2 * k)
