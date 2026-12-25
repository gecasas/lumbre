/** Una punta de playa en primer término, abajo a la derecha. Vacía casi todo el año; en verano, llena. */
import { colorear, conBorde, crearTinte, dibujo, type Pincel } from '../dibujos'
import type { Ambiente } from '../escena'
import { Capa, crearCapa, empaquetar, hex, mezclar, suerte, umbral, type Rgb } from '../rejilla'
import { ALTO } from './ciudad'
import { CLIMA, type Colores } from './paleta'

export const PLAYA = 632
/** Fila donde empieza la arena en cada columna del mundo. */
export const orillaPlaya = (x: number): number => ALTO - 10 * Math.min(1, Math.max(0, (x - PLAYA) / 34)) ** 0.7 - 1.4 * Math.sin(x / 13) * Math.min(1, Math.max(0, (x - PLAYA) / 60))

const SOMBRILLA = '....r....\n..rrwrr..\n.rrwwwrr.\nrrrwwwrrr\nr.rrwrr.r\n....m....\n....m....\n....m....\n....m....'
const TUMBADO = '.ccbbcccc\nwwwwwwwww'
const SENTADO = '.q.\n.c.\nbbc\nbbcc'
const CHIRINGUITO = dibujo(
  '....kkkkkkkkkkkkkk....\n..kkjkkjkkjkkjkkjkkk..\n.kjkkjkkjkkjkkjkkjkkk.\nkkkkkkkkkkkkkkkkkkkkkk\nj.jj.j.jj.j.jj.j.jj.j.\n..mxxxxxxxxxxxxxxxxm..\n..mxLLxxxxqqxxxxLLxm..\n..mxLLxxxxccxxxxLLxm..\n..mxxxxxxxwwxxxxxxxm..\n..mmmmmmmmmmmmmmmmmm..\n..awwaawwaawwaawwaaw..\n..awwaawwaawwaawwaaw..\n..awwaawwaawwaawwaaw..',
  { k: '#d9b56a', j: '#a87f42', m: '#7c5b41', q: '#3b2a26', c: '#c98d66', w: '#fbf3e6', a: '#4f9fb8', L: '#ffd071', x: '#6b4a3c' })
/** Una barca vieja llena de arena, con sardinas al fuego. */
const ESPETO = dibujo('...s..s..s...\n...s..s..s...\nw..m.Fm.Fm..w\nwwwyFyyFyywww\n.aaaaaaaaaaa.\n..rrrrrrrrr..', { s: '#b9c6d6', m: '#a87f42', F: '#ff9a3c', y: '#e3c88f', w: '#fbf3e6', a: '#4f9fb8', r: '#c4553d' })
const VARADA = dibujo('....rrrrrrrr....\n..wwwwwwwwwwww..\n.aaaaaaaaaaaaaa.', { r: '#c4553d', w: '#fbf3e6', a: '#3f7f9a' })

const QUITASOLES: readonly (readonly [x: number, color: string])[] = [[647, '#d8483f'], [676, '#3f8fb0'], [738, '#e2a23e'], [762, '#d8483f'], [790, '#4f9f6a']]
const [X_ESPETO, X_CHIRINGUITO, X_VARADA] = [659, 696, 812]
const PIELES = ['#e8b48c', '#c98d66', '#8a5a3e', '#f0c8a4']
const BANADORES = ['#d8483f', '#3f6f9a', '#e2a23e', '#5f8f6a', '#8a6aa8']

export function crearPlaya(ancho: number, origen: number) {
  let arena: Capa | null = null
  let cosas: { capa: Capa; x: number; y: number }[] = []
  let nadan: { capa: Capa; x: number; y: number; fase: number }[] = []
  let espuma = 0
  let humo = 0
  let humea = false
  const seVe = origen + ancho > PLAYA
  return {
    preparar(a: Ambiente, c: Colores) {
      if (!seVe) return
      const clima = CLIMA[a.tiempo]
      const tinte = crearTinte(c.filtro, 0.12)
      const gris = (v: Rgb): Rgb => {
        const t = tinte(v)
        const g = (t[0] + t[1] + t[2]) / 3
        return mezclar(t, [g * 0.95, g, g * 1.05], clima.tierra * 0.8)
      }
      const [seca, clara, mojada, piedra] = [hex('#e6cc96'), hex('#f2dcae'), hex('#c2a470'), hex('#a08a6a')].map(gris) as [Rgb, Rgb, Rgb, Rgb]
      arena = crearCapa(ancho, 14, (x, y) => {
        const mundo = x + origen
        const hondo = y + ALTO - 14 - orillaPlaya(mundo)
        if (mundo < PLAYA || hondo < 0) return null
        if (hondo < 1.5 || (hondo < 2.5 && umbral(x, y) < 0.5)) return mojada
        const n = suerte(mundo, y)
        return n < 0.012 ? piedra : n < 0.1 ? clara : seca
      })
      espuma = empaquetar(mezclar(c.mar[4], c.nube[0], 0.5))
      humo = empaquetar(mezclar(c.nube[0], c.cielo[3], 0.4))
      const poner = (d: ReturnType<typeof dibujo>, x: number, pie: number, alReves = false) => ({ capa: colorear(conBorde(d, '#3a3040'), (v) => gris(v), alReves), x: x - origen - 1, y: Math.round(pie) - d.alto })
      const deDia = a.alturaSol > -3
      const verano = a.epoca.pesos.verano
      const apetece = deDia && !clima.cae && a.tiempo !== 'niebla'
      cosas = [poner(VARADA, X_VARADA, orillaPlaya(X_VARADA) + 7)]
      nadan = []
      humea = verano > 0.5 && !clima.cae && a.hora >= 12
      if (verano > 0.5) cosas.push(poner(CHIRINGUITO, X_CHIRINGUITO, 131))
      if (humea) cosas.push(poner(ESPETO, X_ESPETO, 131))
      if (!apetece) return
      const cuantas = Math.round(QUITASOLES.length * verano)
      for (const [i, [x, color]] of QUITASOLES.slice(0, cuantas).entries()) {
        cosas.push(poner(dibujo(SOMBRILLA, { r: color, w: '#fbf3e6', m: '#a0785a' }), x, 130))
        const persona = { c: PIELES[i % 4]!, b: BANADORES[i % 5]!, w: BANADORES[(i + 2) % 5]!, q: '#3b2a26' }
        cosas.push(i % 2 ? poner(dibujo(TUMBADO, persona), x + 7, 131) : poner(dibujo(SENTADO, persona), x + 8, 131, i % 4 === 2))
      }
      // Con el sol alto y calor hay más gente en el agua.
      const bano = Math.round((a.hora >= 11 && a.hora < 20 ? 6 : 2) * verano)
      nadan = Array.from({ length: bano }, (_, i) => ({
        capa: colorear(dibujo(i % 3 ? '.qq.\n.cc.\nc..c' : 'c..c\n.qq.\n.cc.', { q: ['#3b2a26', '#6b4630', '#c9a35a'][i % 3]!, c: PIELES[(i + 1) % 4]! }), gris),
        x: 640 + i * 24 + Math.round(suerte(i, 4) * 12) - origen, y: 111 + Math.round(suerte(i, 9) * 5), fase: i * 17,
      }))
    },
    pintar(p: Pincel, cuadro: Capa, tic: number) {
      if (!arena) return
      for (const n of nadan) {
        const y = n.y + (Math.sin((tic + n.fase) * 0.13) > 0.2 ? 1 : 0)
        p.poner(n.capa, n.x + Math.sin((tic + n.fase) * 0.02) * 3, y)
        // Las ondas que deja alrededor.
        cuadro.raya(n.x - 1 + Math.round(Math.sin((tic + n.fase) * 0.02) * 3), n.y + 3, 6, espuma)
      }
      cuadro.poner(arena, 0, ALTO - 14)
      // La ola sube, moja la arena y se va, cada seis segundos.
      const sube = Math.sin(tic * 0.087)
      for (let x = Math.max(0, PLAYA - origen); x < ancho; x++) {
        const y = Math.round(orillaPlaya(x + origen) - 0.5 + sube * 1.1 + Math.sin(x * 0.21 + tic * 0.03) * 0.8)
        if (suerte(x, Math.floor(tic / 24)) < 0.86) cuadro.raya(x, y, 1, espuma)
      }
      for (const c of cosas) cuadro.poner(c.capa, c.x, c.y)
      if (humea)
        for (let k = 0; k < 4; k++) {
          const s = (Math.floor(tic / 4) + k * 5) % 20
          p.punto(X_ESPETO - origen + 6 + k + Math.sin(s * 0.5 + k) * 1.6, 122 - s, humo)
        }
    },
  }
}
