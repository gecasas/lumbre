import type { Ambiente, Tiempo } from '../escena'
import { ESTACIONES, type Estacion } from '../estacion'
import { dorado, type Momento } from '../luz'
import { hex, mezclar, type Rgb } from '../rejilla'

interface Material {
  dia: Rgb
  /** 0 cerca, 1 fundido con el horizonte. */
  lejania: number
  /** Color encendido y altura del sol por debajo de la cual se enciende. */
  luz?: { color: Rgb; bajo: number; apaga?: readonly [number, number] }
}

const m = (dia: string, lejania = 0): Material => ({ dia: hex(dia), lejania })
const luz = (dia: string, color: string, bajo: number, apaga?: readonly [number, number]): Material => ({
  dia: hex(dia),
  lejania: 0,
  luz: apaga ? { color: hex(color), bajo, apaga } : { color: hex(color), bajo },
})

/** Todos los colores de la ciudad, a mediodía. El resto de horas salen de aquí. */
const MATERIALES = {
  sierraLejos: m('#6f8fa0', 0.55),
  sierra: m('#5f7f78', 0.32),
  sierraSombra: m('#4d6d6a', 0.28),
  pinar: m('#4c7a45'),
  pinarSombra: m('#355f3f'),
  pinarLuz: m('#6f9a4c'),
  tierra: m('#b08a58'),
  piedra: m('#dcbd8c'),
  piedraSombra: m('#b38d62'),
  piedraHonda: m('#7d5d46'),
  piedraLuz: m('#f2dcb0'),
  ladrillo: m('#c98a5b'),
  ladrilloSombra: m('#9a5f41'),
  ladrilloLuz: m('#e8b981'),
  muroAlto: m('#b58a68', 0.14),
  muroAltoSombra: m('#8d6a56', 0.14),
  muroAltoLuz: m('#cda683', 0.14),
  teja: m('#b9583c'),
  tejaSombra: m('#8f3f33'),
  cal: m('#f3eee0'),
  calSombra: m('#c3c6cc'),
  ocre: m('#e2b25e'),
  salmon: m('#dd8f74'),
  crema: m('#ead6ac'),
  azulejo: m('#6d9fb0'),
  lejosClaro: m('#d8cfc0', 0.35),
  lejosOscuro: m('#a99f9c', 0.35),
  naranja: m('#e88a34'),
  buganvilla: m('#c9507a'),
  copa: m('#5f8f4a'),
  copaSombra: m('#3f6e44'),
  copaLuz: m('#8bb058'),
  // Los árboles de hoja caduca, por estaciones.
  oro: m('#d99a34'),
  oroSombra: m('#a8622c'),
  oroLuz: m('#f0c04e'),
  cobre: m('#c0562e'),
  jacaranda: m('#8f74c8'),
  jacarandaSombra: m('#6a559c'),
  jacarandaLuz: m('#b69be4'),
  brote: m('#9cc255'),
  florBlanca: m('#fbf3e6'),
  florRosa: m('#ee8fae'),
  paseo: m('#d9c7a4'),
  paseoSombra: m('#b8a383'),
  puerta: m('#74503c'),
  roca: m('#8f8a86'),
  rocaSombra: m('#625f66'),
  rocaLuz: m('#b9b2a6'),
  muelle: m('#a49a8c'),
  muelleSombra: m('#6b6562'),
  hierro: m('#3e4a59'),
  grua: m('#c4553d'),
  casco: m('#31495f'),
  vela: m('#faf3df'),
  tronco: m('#7c5b41'),
  ventanaPronto: luz('#5c6d7c', '#ffd071', -1),
  ventanaTarde: luz('#5c6d7c', '#ffb454', -7, [1, 7]),
  ventanaNunca: m('#5c6d7c'),
  cruz: luz('#3e4a59', '#ffe6a8', -3),
  baliza: luz('#4f8f6a', '#7dffb0', 0),
  farola: luz('#8fb7bf', '#fff2b0', 0),
  foco: luz('#8c6a4c', '#ffc873', -4),
} satisfies Record<string, Material>

/** Color a pleno sol, para lo que se ilumina con focos de noche. */
export const aPlenoSol = (indice: number): Rgb => MATERIALES[NOMBRES[indice - 1]!].dia

export type NombreMaterial = keyof typeof MATERIALES
const NOMBRES = Object.keys(MATERIALES) as NombreMaterial[]
/** Índice de cada material en la rejilla. El 0 queda para lo transparente. */
export const M = Object.fromEntries(NOMBRES.map((n, i) => [n, i + 1])) as Record<NombreMaterial, number>

type Cinco = readonly [Rgb, Rgb, Rgb, Rgb, Rgb]
const cinco = (...c: [string, string, string, string, string]): Cinco => c.map(hex) as unknown as Cinco

interface Tono {
  /** De lo alto al horizonte. */
  cielo: Cinco
  /** Del horizonte a la orilla, y el brillo. */
  mar: Cinco
  /** Luz, medio y sombra. */
  nube: readonly [Rgb, Rgb, Rgb]
  filtro: Rgb
  astro: Rgb
}

const nube = (a: string, b: string, c: string) => [hex(a), hex(b), hex(c)] as const

const TONOS: Record<Momento, Tono> = {
  noche: {
    cielo: cinco('#0c1030', '#111a43', '#18275a', '#22386d', '#33507f'),
    mar: cinco('#27426f', '#1c3260', '#14254f', '#0f1b40', '#5f86ad'),
    nube: nube('#3a4c7c', '#2b3b69', '#202e58'),
    filtro: [0.34, 0.4, 0.68],
    astro: hex('#f4eed2'),
  },
  alba: {
    cielo: cinco('#4a62a6', '#9a7fbd', '#ea9bb2', '#ffb48d', '#ffe3a0'),
    mar: cinco('#f7b795', '#c993a6', '#8078a6', '#515f96', '#ffe9bb'),
    nube: nube('#c795bd', '#f3a7ae', '#ffd2a0'),
    filtro: [0.96, 0.8, 0.8],
    astro: hex('#fff0b8'),
  },
  dia: {
    cielo: cinco('#2d7dc2', '#4a99d5', '#6db4e2', '#97ceea', '#c9e6ec'),
    mar: cinco('#6fb9cf', '#3f9bbd', '#2a80ab', '#1f6795', '#d9f3f0'),
    nube: nube('#fdfbf0', '#dfe8ec', '#b4cbdb'),
    filtro: [1, 1, 1],
    astro: hex('#fff3a6'),
  },
  atardecer: {
    cielo: cinco('#384a8a', '#93589a', '#e4687f', '#ff8f55', '#ffcc62'),
    mar: cinco('#ff9f62', '#cc707c', '#7d588c', '#474875', '#ffdf95'),
    nube: nube('#a8609a', '#ee7f80', '#ffc073'),
    filtro: [1, 0.78, 0.66],
    astro: hex('#ffe07a'),
  },
  crepusculo: {
    cielo: cinco('#141a48', '#2b2c68', '#543d7e', '#96527f', '#d87e6b'),
    mar: cinco('#955a7f', '#553f78', '#322f63', '#20244f', '#e79a86'),
    nube: nube('#a7628a', '#6b4781', '#3e346b'),
    filtro: [0.56, 0.5, 0.74],
    astro: hex('#f4eed2'),
  },
}

const GRIS: Rgb = [0.93, 1, 1.08]
interface Clima {
  /** Un techo de nubes: ni sol, ni luna, ni estrellas. */
  tapado: boolean
  /** Cuánto se apagan los colores, de 0 a 1. */
  cielo: number
  tierra: number
  /** Cuánta luz queda. */
  brillo: { cielo: number; mar: number; nube: number; tierra: number }
  /** Grados de sol que se adelantan las luces de la ciudad. */
  luces: number
  /** Cuánto se funde la ciudad con el horizonte. */
  velo?: number
  nevado?: true
  ventoso?: true
  cae?: 'agua' | 'nieve'
}

/** Todo lo que distingue un tiempo de otro. */
export const CLIMA: Record<Tiempo, Clima> = {
  despejado: { tapado: false, cielo: 0, tierra: 0, brillo: { cielo: 1, mar: 1, nube: 1, tierra: 1 }, luces: 0 },
  nuboso: { tapado: false, cielo: 0.15, tierra: 0.1, brillo: { cielo: 0.98, mar: 0.98, nube: 0.97, tierra: 0.96 }, luces: 0 },
  cubierto: { tapado: true, cielo: 0.66, tierra: 0.32, brillo: { cielo: 0.98, mar: 0.97, nube: 0.88, tierra: 0.92 }, luces: 4 },
  viento: { tapado: false, cielo: 0.1, tierra: 0.06, brillo: { cielo: 0.99, mar: 0.96, nube: 0.98, tierra: 0.98 }, luces: 0, ventoso: true },
  niebla: { tapado: true, cielo: 0.8, tierra: 0.45, brillo: { cielo: 1.03, mar: 1.03, nube: 0.98, tierra: 1 }, luces: 12, velo: 0.42 },
  lluvia: { tapado: true, cielo: 0.82, tierra: 0.5, brillo: { cielo: 0.86, mar: 0.9, nube: 0.72, tierra: 0.82 }, luces: 12, cae: 'agua' },
  tormenta: { tapado: true, cielo: 0.88, tierra: 0.6, brillo: { cielo: 0.6, mar: 0.68, nube: 0.5, tierra: 0.64 }, luces: 25, cae: 'agua' },
  nieve: { tapado: true, cielo: 0.78, tierra: 0.36, brillo: { cielo: 1, mar: 0.98, nube: 0.95, tierra: 0.98 }, luces: 10, nevado: true, cae: 'nieve' },
}

/** Cuánta nieve cuaja en cada cosa. */
const NIEVE: Partial<Record<NombreMaterial, number>> = {
  teja: 0.8, tejaSombra: 0.35, copaLuz: 0.75, copa: 0.25, pinarLuz: 0.8, pinar: 0.3, sierraLejos: 0.5, sierra: 0.45, rocaLuz: 0.8, roca: 0.2, muroAltoLuz: 0.7, ladrilloLuz: 0.6, piedraLuz: 0.35, paseo: 0.45,
}
const BLANCO: Rgb = [246, 250, 255]

/** Apaga el color sin cambiar cuánta luz hay. */
function nublar(c: Rgb, cuanto: number, brillo: number): Rgb {
  const gris = (c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15) * brillo
  return mezclar(c, [gris * GRIS[0], gris * GRIS[1], gris * GRIS[2]], cuanto)
}

/** La luz de cada estación, apenas un matiz: dorada en otoño, fría en invierno. */
const LUZ: Record<Estacion, Rgb> = { primavera: [1, 1, 1], verano: [1.03, 1, 0.95], otono: [1.05, 0.98, 0.86], invierno: [0.95, 0.99, 1.06] }
const deEpoca = (f: Rgb, a: Ambiente): Rgb => {
  const matiz = (i: 0 | 1 | 2) => ESTACIONES.reduce((n, e) => n + LUZ[e][i] * a.epoca.pesos[e], 0)
  return [f[0] * matiz(0), f[1] * matiz(1), f[2] * matiz(2)]
}
/** Aleja el color del gris. */
function avivar(c: Rgb, cuanto: number): Rgb {
  const gris = (c[0] + c[1] + c[2]) / 3
  const k = 1 + 0.35 * cuanto
  const canal = (v: number) => Math.max(0, Math.min(255, gris + (v - gris) * k))
  return [canal(c[0]), canal(c[1]), canal(c[2])]
}

export interface Colores {
  cielo: Cinco
  mar: Cinco
  nube: readonly [Rgb, Rgb, Rgb]
  astro: Rgb
  lluvia: Rgb
  /** Por cuánto se multiplica un color de día para que encaje con la hora. */
  filtro: Rgb
  /** Color de cada índice de la rejilla. */
  materiales: readonly (Rgb | null)[]
}

export function calcularColores(a: Ambiente): Colores {
  const desde = TONOS[a.luz.desde]
  const hasta = TONOS[a.luz.hasta]
  const t = a.luz.mezcla
  const clima = CLIMA[a.tiempo]
  // En verano el sol se pone con más color.
  const fuego = a.epoca.pesos.verano * dorado(a.luz)
  const paso = <T extends readonly Rgb[]>(x: T, y: T, brillo: number): T =>
    x.map((c, i) => {
      const color = mezclar(c, y[i]!, t)
      return clima.cielo ? nublar(color, clima.cielo, brillo) : fuego ? avivar(color, fuego) : color
    }) as unknown as T
  const cielo = paso(desde.cielo, hasta.cielo, clima.brillo.cielo)
  const filtro = deEpoca(mezclar(desde.filtro, hasta.filtro, t), a)

  const materiales = NOMBRES.map((nombre): Rgb => {
    const mat: Material = MATERIALES[nombre]
    if (mat.luz && a.alturaSol < mat.luz.bajo + clima.luces) {
      const apaga = mat.luz.apaga
      if (!apaga || a.hora < apaga[0] || a.hora >= apaga[1]) return mat.luz.color
    }
    let c: Rgb = [mat.dia[0] * filtro[0], mat.dia[1] * filtro[1], mat.dia[2] * filtro[2]]
    const nieve = clima.nevado && NIEVE[nombre]
    if (nieve) c = mezclar(c, [BLANCO[0] * filtro[0], BLANCO[1] * filtro[1], BLANCO[2] * filtro[2]], nieve)
    if (clima.tierra) c = nublar(c, clima.tierra, clima.brillo.tierra)
    return mezclar(c, cielo[3], clima.velo ? Math.max(clima.velo, Math.min(0.9, mat.lejania * 2)) : mat.lejania)
  })
  return {
    cielo,
    mar: paso(desde.mar, hasta.mar, clima.brillo.mar),
    nube: paso(desde.nube, hasta.nube, clima.brillo.nube),
    astro: mezclar(desde.astro, hasta.astro, t),
    lluvia: mezclar(cielo[4], [235, 245, 255], 0.45),
    filtro,
    materiales: [null, ...materiales],
  }
}
