/** Lo que siempre pasa y apenas se nota: gente, ventanas y gaviotas. Todo sale del reloj de la escena, sin guardar nada. */
import { colorear, crearTinte, dibujo, type Pincel } from '../dibujos'
import type { Ambiente } from '../escena'
import { azar, empaquetar, hex, mezclar, suerte, type Capa, type Rejilla } from '../rejilla'
import { PASEO } from './ciudad'
import { CLIMA, M, type Colores } from './paleta'

const PIELES = ['#e8b48c', '#c98d66', '#8a5a3e', '#f0c8a4']
const PELOS = ['#3b2a26', '#6b4630', '#c9a35a', '#d8d4cc', '#a34a2e']
const ROPAS = ['#c4553d', '#3f6f9a', '#e2b25e', '#5f8f6a', '#8a6aa8', '#efe6d2', '#33415c', '#d98aa0']
const PANTALONES = ['#33415c', '#4a4038', '#6b6f78', '#2c3440']

const PASOS = ['.p.\n.c.\nttt\nttt\nbbb\nb.b', '.p.\n.c.\nttt\nttt\n.bb\n.b.']
/** Con gorro, bufanda y abrigo largo; y con sombrero, manga corta y piernas al aire. */
const ABRIGADO = ['.g.\n.c.\nfft\nttt\nttt\nb.b', '.g.\n.c.\nfft\nttt\nttt\n.b.']
const FRESCO = ['ggg\n.c.\nttt\nctc\n.bb\nc.c', 'ggg\n.c.\nttt\nctc\n.bb\n.c.']
const ABRIGOS = ['#5a4038', '#33415c', '#6b3a3a', '#3f5248', '#7a6a58', '#4a3a5a']
const GORROS = ['#c4403c', '#efe6d2', '#3f8f7a', '#e2a23e']
const GOLONDRINA = ['n...n\n.nwn.\n..n..', '.n.n.\n.nwn.\n..n..']
const PARAGUAS = '.uuu.\nuuuuu\n..m..'
const PERRO = ['f...ff\n.ffff.\n.f.f..', 'f...ff\n.ffff.\n..f.f.']
const GAVIOTA = ['gg...gg\n..ggg..', '..g.g..\n.gg.gg.', '...g...\ngggdggg']

/** Cuánta gente hay en todo el paseo a cada hora. */
const AFORO = [1, 1, 0, 0, 0, 1, 2, 4, 6, 6, 8, 9, 10, 9, 6, 5, 7, 9, 11, 11, 9, 7, 5, 3]
/** Donde acaba el muelle: el paseo se recorre de punta a punta. */
const LARGO = 738
const MAXIMO = Math.max(...AFORO)
const BANDADA = 12 * 80
const REVUELO = 12 * 70

interface Persona {
  pasos: Capa[]
  conParaguas: Capa
  perro: Capa[] | null
  x: number
  velocidad: number
}

export function crearVida(ancho: number, origen: number, ciudad: Rejilla) {
  const rnd = azar(2026)
  const uno = <T>(lista: readonly T[]): T => lista[Math.floor(rnd() * lista.length)]!
  const vecinos = Array.from({ length: MAXIMO }, (_, i) => ({
    colores: { p: uno(PELOS), c: uno(PIELES), t: uno(ROPAS), b: uno(PANTALONES), u: uno(ROPAS), m: '#3e4a59', f: uno(PELOS) },
    /** Quién se abriga antes: los demás esperan a que la estación entre del todo. */
    friolero: ((i * 0.37) % 1),
    abrigo: { t: ABRIGOS[i % ABRIGOS.length]!, g: GORROS[i % GORROS.length]!, f: GORROS[(i + 1) % GORROS.length]! },
    paja: ['#e6cc96', '#fbf3e6', '#d9b56a'][i % 3]!,
    perro: rnd() < 0.22,
    // Repartidos con un salto que no se repite: nunca van todos juntos.
    x: ((i * 0.618 + rnd() * 0.08) % 1) * LARGO,
    velocidad: (0.13 + rnd() * 0.16) * (rnd() < 0.5 ? -1 : 1),
  }))
  // Ventanas de verdad, de 2×3, y no los puntos de las casas lejanas.
  const cristales = new Set<number>([M.ventanaPronto, M.ventanaTarde, M.ventanaNunca])
  const ventanas: { celdas: [number, number][]; cada: number; fase: number }[] = []
  for (let y = 60; y < 94; y++)
    for (let x = origen; x < origen + ancho; x++) {
      const c = ciudad.leer(x, y)
      if (!cristales.has(c) || ciudad.leer(x - 1, y) === c || ciudad.leer(x, y - 1) === c || ciudad.leer(x + 1, y + 2) !== c || rnd() > 0.4) continue
      const celdas = Array.from({ length: 6 }, (_, k): [number, number] => [x + (k % 2), y + Math.floor(k / 2)]).filter(([i, j]) => ciudad.leer(i, j) === c)
      ventanas.push({ celdas, cada: 300 + Math.floor(rnd() * 900), fase: Math.floor(rnd() * 900) })
    }

  let gente: Persona[] = []
  let gaviotas: Capa[] = []
  let golondrinas: Capa[] = []
  let pajaros = 0
  let mojado = false
  let vuelan = false
  let brillan = 0
  let encendida = 0
  let apagada = 0

  /** Dónde va la bandada, o nada si ahora no pasa ninguna. */
  const bandada = (tic: number) => {
    if (!vuelan) return null
    const vez = Math.floor(tic / BANDADA)
    const x = (tic % BANDADA) * 0.9 - 30
    if (x > ancho + 30) return null
    const vuelta = suerte(vez, 3) < 0.5
    return { x: vuelta ? ancho - x : x, y: 16 + suerte(vez, 1) * 38, cuantas: 1 + Math.floor(suerte(vez, 2) * 3), sentido: vuelta ? -1 : 1 }
  }

  /** Las golondrinas salen un rato, dan vueltas y se van. */
  const revuelo = (tic: number): number | null => {
    const t = tic % REVUELO
    return pajaros && t < REVUELO * 0.35 ? t : null
  }

  return {
    preparar(a: Ambiente, c: Colores) {
      const { cae, tapado, luces } = CLIMA[a.tiempo]
      const tinte = crearTinte(c.filtro)
      mojado = cae !== undefined
      const cuantos = Math.round(AFORO[a.hora]! * (a.tiempo === 'tormenta' ? 0.2 : cae ? 0.5 : tapado ? 0.8 : 1))
      gente = vecinos.slice(0, cuantos).map((v): Persona => {
        const alReves = v.velocidad < 0
        const capas = (artes: string[]) => artes.map((arte) => colorear(dibujo(arte, v.colores), tinte, alReves))
        const { invierno, verano } = a.epoca.pesos
        const pasos = v.friolero < invierno
          ? ABRIGADO.map((arte) => colorear(dibujo(arte, { ...v.colores, ...v.abrigo }), tinte, alReves))
          : v.friolero < verano ? FRESCO.map((arte) => colorear(dibujo(arte, { ...v.colores, g: v.friolero < 0.5 ? v.paja : v.colores.p }), tinte, alReves)) : capas(PASOS)
        return { pasos, conParaguas: capas([PARAGUAS])[0]!, perro: v.perro && !cae ? capas(PERRO) : null, x: v.x, velocidad: v.velocidad }
      })
      vuelan = a.alturaSol > -1 && !cae && a.tiempo !== 'niebla'
      pajaros = vuelan ? Math.round(a.epoca.pesos.primavera * 5 + a.epoca.pesos.verano * 2) : 0
      golondrinas = GOLONDRINA.map((arte) => colorear(dibujo(arte, { n: '#2c3448', w: '#efe6d2' }), tinte))
      gaviotas = GAVIOTA.map((arte) => colorear(dibujo(arte, { g: '#fbf7ea', d: '#5c6d7c' }), tinte))
      brillan = a.alturaSol >= -1 + luces ? 0 : a.hora >= 17 ? 0.62 : a.hora < 1 ? 0.35 : a.hora < 6 ? 0.07 : 0.45
      encendida = empaquetar(mezclar(hex('#ffc862'), c.cielo[3], CLIMA[a.tiempo].velo ? 0.3 : 0))
      apagada = empaquetar(c.materiales[M.ventanaNunca]!)
    },
    /** En el fondo guardado: cambian de tarde en tarde. */
    ventanas(fondo: Capa, tic: number) {
      if (!brillan) return
      for (const [i, v] of ventanas.entries()) {
        const color = suerte(i, Math.floor((tic + v.fase) / v.cada)) < brillan ? encendida : apagada
        for (const [x, y] of v.celdas) fondo.raya(x - origen, y, 1, color)
      }
    },
    /** La fila más alta que toca ahora. */
    arriba: (tic: number): number => {
      const b = bandada(tic)
      return Math.min(b ? Math.floor(b.y) - 10 : Infinity, revuelo(tic) === null ? Infinity : 20)
    },
    pintar(p: Pincel, tic: number) {
      for (const [i, g] of gente.entries()) {
        const mundo = (((g.x + tic * g.velocidad) % LARGO) + LARGO) % LARGO
        const x = Math.round(mundo) - origen
        if (x < -10 || x > ancho + 10) continue
        const presencia = Math.min(1, mundo / 10, (LARGO - mundo) / 10)
        const paso = Math.floor(tic / 4 + i) % 2
        p.poner(g.pasos[paso]!, x, PASEO - 4, { presencia })
        if (mojado) p.poner(g.conParaguas, x - 1, PASEO - 7, { presencia })
        if (g.perro) p.poner(g.perro[paso]!, x + (g.velocidad < 0 ? -9 : 6), PASEO - 1, { presencia })
      }
      const v = revuelo(tic)
      if (v !== null) {
        const centro = ancho * (0.35 + 0.5 * suerte(Math.floor(tic / REVUELO), 6))
        const fuera = Math.max(0, 40 - v, v - REVUELO * 0.35 + 40) * 4
        for (let i = 0; i < pajaros; i++) {
          const giro = tic * 0.055 + i * 1.3
          p.poner(golondrinas[Math.floor(tic / 2 + i) % 2]!, centro + fuera + Math.cos(giro) * (34 + i * 5), 40 + Math.sin(giro * 1.4 + i) * 14)
        }
      }
      const b = bandada(tic)
      if (!b) return
      for (let i = 0; i < b.cuantas; i++) {
        const planea = Math.sin(tic * 0.05 + i * 2) > 0.2
        const cuadro = planea ? 2 : Math.floor(tic / 3 + i) % 2
        p.poner(gaviotas[cuadro]!, b.x - b.sentido * i * 13, b.y + (i % 2) * 6 + Math.sin(tic * 0.07 + i) * 3)
      }
    },
  }
}
