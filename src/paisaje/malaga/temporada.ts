/** Lo que trae cada estación además de los árboles: puestos, luces, hojas que caen y nieve posada. Todo sale del reloj de la escena. */
import { colorear, conBorde, crearTinte, dibujo, type Pincel } from '../dibujos'
import type { Ambiente } from '../escena'
import type { Estacion } from '../estacion'
import { Capa, empaquetar, hex, mezclar, suerte, type Rejilla } from '../rejilla'
import { type Copa, PASEO } from './ciudad'
import { CLIMA, M, type Colores } from './paleta'

/** Dónde se pone el puesto de la temporada: un hueco del paseo que se ve con cualquier ancho. */
export const PUESTO = 598
/** El abeto, junto a la Farola. */
const ABETO = 660
/** De farola en farola. Coinciden con las luminarias del paseo. */
const [GUIRNALDA_DESDE, GUIRNALDA_HASTA, VANO] = [334, 734, 25] as const

const COMUN = { p: '#e8b48c', q: '#6b4630', m: '#7c5b41', n: '#4a3a34', w: '#fbf3e6', z: '#3e4a59' }
/** Toldo, tendero y mostrador. Las mayúsculas brillan de noche. */
const PUESTOS: Record<Estacion, ReturnType<typeof dibujo>> = {
  // Biznagas: ramilletes redondos de jazmín clavados en su penca.
  primavera: dibujo(
    'gwwggwwggwwggww\ngwwggwwggwwggww\n.g..gg..gg..gg.\n.m...........m.\n.m..qq..w..w.m.\n.m..pp.wwwwwwm.\n.m..kk..w.fw.m.\n.mmmmmmmmmmmmm.\n.fwfgfwgfwfgwf.\n.mmmmmmmmmmmmm.\n.m...........m.',
    { ...COMUN, g: '#5f9a58', k: '#efe6d2', f: '#ee8fae' }),
  verano: dibujo(
    '......vv.......\n.....rrrr......\n.....rccr......\n......cc.......\nswwsswwsswwssww\n.s..ss..ss..ss.\n.m..qq.......m.\n.m..pp..WWWW.m.\n.m..kk..WWWW.m.\n.aaaaaaaaaaaaa.\n.awawaawawaawa.\n.aaaaaaaaaaaaa.\n.a...........a.',
    { ...COMUN, s: '#f08aa8', k: '#fbf3e6', a: '#7fc4cc', v: '#fff3d8', r: '#f0a3b8', c: '#d99a55', W: '#fff2c0' }),
  otono: dibujo(
    'oddoodddoodddoo\nodddoodddoodddo\n.o..oo..oo..oo.\n.m...........m.\n.m..zz.......m.\n.m..pp..bbbb.m.\n.m..kk.zzzzzzm.\n.m..kk.zEzEzzm.\n.mmmmmmzzzzzzm.\n.nnnnnn.z..z.n.\n.n...........n.',
    { ...COMUN, o: '#c96a35', d: '#8a4a30', k: '#6b5a48', b: '#5a3426', E: '#ff9a3c' }),
  invierno: dibujo(
    'rwwrrwwrrwwrrww\nrwwrrwwrrwwrrww\n.r..rr..rr..rr.\n.m...........m.\n.m..rr..zzzz.m.\n.m..pp..zLLz.m.\n.m..kk..zzzz.m.\n.mmmmmmmmmmmmm.\n.nchnchnnchnch.\n.nnnnnnnnnnnnn.\n.n...........n.',
    { ...COMUN, r: '#b8403c', k: '#3f6f9a', c: '#fbf3e6', h: '#5a3426', L: '#ffc862' }),
}
/** Donde humea cada uno, respecto a su esquina. */
/** El fondo del puesto: sin él, entre los postes se vería la pared de detrás o el borde negro. */
const conFondo = (d: ReturnType<typeof dibujo>) => {
  const mostrador = d.filas.findIndex((f) => /mmmmm|aaaaa/.test(f))
  return { ...d, colores: { ...d.colores, x: hex('#8c6a55') }, filas: d.filas.map((f, y) => (y < mostrador && f.startsWith('.m') ? f.slice(0, 2) + f.slice(2, -2).replaceAll('.', 'x') + f.slice(-2) : f)) }
}
const HUMO: Partial<Record<Estacion, readonly [x: number, y: number]>> = { otono: [9, 4], invierno: [9, 3] }

const ABETO_ARTE = dibujo(
  '......Y......\n.....YYY.....\n......v......\n.....vvu.....\n.....vRu.....\n....vvvvu....\n....Yvvvu....\n...vvvvBuu...\n....vRvvu....\n...vvvvvvu...\n..vYvvvBvuu..\n..vvvvRvvvu..\n...vvvvvvu...\n..vRvvvvYvu..\n.vvvvBvvvvuu.\n.vYvvvvvRvvu.\nvvvvvRvvvvBuu\n.....mmm.....\n....aaaaa....\n....arara....\n....aaaaa....',
  { v: '#2f6b45', u: '#234f38', m: '#7c5b41', a: '#b8403c', r: '#f0c04e', Y: '#ffe27a', R: '#ff6a5a', B: '#7fd0ff' })

const BOMBILLAS = ['#ffd35c', '#ff6a5a', '#7fe0a0', '#7fc8ff']
const FAROLILLO = 'r.r\nRWR\nRWR\n.r.'

interface Particula { x: number; y: number; cada: number; fase: number; color: number; vaiven: number }

/** Qué cosas aguantan nieve encima, y cuánta. */
const CUAJA = new Map<number, number>([
  [M.teja, 2], [M.tejaSombra, 1], [M.calSombra, 1], [M.copa, 1], [M.copaLuz, 1], [M.copaSombra, 1], [M.pinar, 1], [M.pinarLuz, 1], [M.pinarSombra, 1], [M.ladrillo, 1], [M.ladrilloLuz, 1],
  [M.muroAlto, 1], [M.muroAltoLuz, 1], [M.piedraLuz, 1], [M.piedra, 1], [M.piedraSombra, 1], [M.paseo, 2], [M.tronco, 1], [M.roca, 1], [M.rocaLuz, 1], [M.hierro, 1], [M.sierraLejos, 3], [M.oro, 1], [M.oroLuz, 1], [M.jacarandaLuz, 1],
])
const MUROS = new Set<number>([M.ladrillo, M.ladrilloLuz, M.muroAlto, M.muroAltoLuz, M.piedra, M.piedraLuz, M.piedraSombra, M.calSombra, M.hierro])
/** Lo que hay detrás de los tejados: la nieve se posa donde se acaba el aire. */
const AIRE = new Set<number>([0, M.sierra, M.sierraLejos, M.sierraSombra, M.lejosClaro, M.lejosOscuro, M.ventanaPronto, M.pinar, M.pinarSombra, M.pinarLuz])

export interface Posada { indice: number; umbral: number; fila: number }
/** Todos los puntos donde puede haber nieve, con el escalón a partir del que aparece cada uno. Los montones crecen hacia los lados. */
export function dondeCuaja(ciudad: Rejilla, ancho: number, origen: number): Posada[] {
  const puntos: Posada[] = []
  for (let i = 0; i < ancho; i++) {
    const x = i + origen
    for (let y = 1; y <= PASEO; y++) {
      const c = ciudad.leer(x, y)
      const hondo = CUAJA.get(c)
      if (!hondo) continue
      const encima = ciudad.leer(x, y - 1)
      // En lo alto de un muro sí, pero no en cada hueco entre sus piedras.
      if (MUROS.has(c) && !AIRE.has(encima)) continue
      const posa = c === M.paseo ? y === PASEO : encima !== c && (AIRE.has(encima) || CUAJA.get(encima) === undefined) && CUAJA.get(encima) !== hondo
      if (!posa || (AIRE.has(c) && c !== M.sierraLejos && !(encima === 0 || encima === M.sierraLejos || encima === M.sierra) && suerte(x, y) < 0.5)) continue
      // A tramos de cuatro en cuatro: la nieve se junta en montones y no en puntos sueltos.
      const tramo = suerte(Math.floor((x + y * 2) / 4), y)
      for (let k = 0; k < hondo; k++) if (ciudad.leer(x, y + k) === c) puntos.push({ indice: (y + k) * ancho + i, umbral: Math.min(0.97, tramo * 0.6 + suerte(x, y) * 0.16 + k * 0.22), fila: k })
    }
  }
  return puntos
}

export function crearTemporada(ancho: number, origen: number) {
  let ambiente: Ambiente
  let puesto: Capa | null = null
  let abeto: Capa | null = null
  let guirnalda: { x: number; y: number; vivo: number; apagado: number }[] = []
  let cable: { x: number; y: number }[] = []
  let colorCable = 0
  let farolillo: Capa | null = null
  let caen: Particula[] = []
  let humo: [number, number] | null = null
  let colorHumo = 0
  let nieve: Posada[] = []
  let blancos: readonly number[] = []
  const dentro = (x: number) => x >= origen - 16 && x < origen + ancho + 16

  return {
    preparar(a: Ambiente, c: Colores, ciudad: Rejilla, copas: readonly Copa[]) {
      ambiente = a
      const { pesos, principal, fiesta } = a.epoca
      const tinte = crearTinte(c.filtro, 0.35)
      const noche = a.alturaSol < CLIMA[a.tiempo].luces
      // De madrugada está recogido.
      const abierto = a.hora >= 9 || a.hora < 1
      puesto = abierto && dentro(PUESTO) ? colorear(conBorde(conFondo(PUESTOS[principal]), '#4a3a3c'), tinte) : null
      const h = HUMO[principal]
      humo = h && abierto ? [PUESTO + h[0] + 1, PASEO - PUESTOS[principal].alto + h[1] - 1] : null
      colorHumo = empaquetar(mezclar(c.nube[0], c.cielo[3], 0.35))
      abeto = fiesta === 'navidad' && dentro(ABETO) ? colorear(ABETO_ARTE, tinte) : null

      guirnalda = []
      cable = []
      colorCable = empaquetar(tinte(hex('#4a4654')))
      farolillo = fiesta === 'feria' ? colorear(dibujo(FAROLILLO, { r: '#c4403c', R: noche ? '#ff8a5a' : '#d8483f', W: noche ? '#ffe9a8' : '#fbf3e6' }), noche ? undefined : tinte) : null
      if (fiesta)
        for (let desde = GUIRNALDA_DESDE; desde < GUIRNALDA_HASTA; desde += VANO)
          for (let k = 0; k < VANO; k++) {
            const x = desde + k
            // Cada vano cuelga un poco por el centro.
            const y = 80 + Math.round(4 * (1 - ((k - VANO / 2) / (VANO / 2)) ** 2))
            if (!dentro(x)) continue
            if (fiesta === 'feria' ? k % 8 === 4 : k % 3 === 1) {
              const color = hex(BOMBILLAS[Math.floor(k / 3) % BOMBILLAS.length]!)
              guirnalda.push({ x: x - origen, y: y + 1, vivo: empaquetar(noche ? color : tinte(color)), apagado: empaquetar(mezclar(color, tinte(hex('#4a4654')), noche ? 0.3 : 0.2)) })
            }
            cable.push({ x: x - origen, y })
          }

      const viento = CLIMA[a.tiempo].ventoso ? 2 : 1
      const hojas = Math.round(pesos.otono * 5 * viento)
      const petalos = Math.round(pesos.primavera * 3 * viento)
      const colores = (lista: string[]) => lista.map((x) => empaquetar(tinte(hex(x))))
      const [otono, primavera] = [colores(['#d99a34', '#c0562e', '#f0c04e', '#a8622c']), colores(['#b69be4', '#8f74c8', '#d9c4f4'])]
      caen = copas.flatMap(({ x, y, radio }, i) =>
        Array.from({ length: hojas + petalos }, (_, k): Particula => {
          const hoja = k < hojas
          const lista = hoja ? otono : primavera
          return {
            x: x - origen + (suerte(i, k) - 0.5) * radio * 2.2, y: Math.max(84, y + radio * 0.6), cada: 90 + Math.floor(suerte(k, i + 7) * (hoja ? 110 : 190)), fase: Math.floor(suerte(i + 3, k) * 400),
            color: lista[k % lista.length]!, vaiven: hoja ? 2.2 : 1.2,
          }
        }))

      nieve = dondeCuaja(ciudad, ancho, origen)
      const clima = CLIMA[a.tiempo]
      const blanco = (r: string) => {
        const [x, y, z] = hex(r)
        const f = c.filtro
        return empaquetar(mezclar([x * f[0] * clima.brillo.tierra, y * f[1] * clima.brillo.tierra, z * f[2] * clima.brillo.tierra], c.cielo[3], Math.max(clima.velo ?? 0.04, a.alturaSol < -4 ? 0.42 : 0)))
      }
      blancos = [blanco('#fbfdff'), blanco('#dfeaf6'), blanco('#c9d9ec')]
    },

    /** En el fondo guardado, detrás de la gente: solo se rehace una vez por segundo. */
    fondo(fondo: Capa, tic: number, nivel: number) {
      if (nivel) for (const n of nieve) if (n.umbral < nivel / 8) fondo.datos[n.indice] = blancos[n.fila]!
      for (const { x, y } of cable) fondo.raya(x, y, 1, colorCable)
      if (abeto) fondo.poner(abeto, ABETO - origen, PASEO - abeto.alto + 1)
      if (puesto) fondo.poner(puesto, PUESTO - origen, PASEO - puesto.alto + 1)
      if (humo)
        for (let k = 0; k < 5; k++) {
          const sube = (Math.floor(tic / 12) + k * 2) % 9
          fondo.raya(humo[0] - origen + Math.round(Math.sin(sube * 0.9 + k) * 1.5), humo[1] - sube, sube > 5 ? 1 : 2, colorHumo)
        }
    },

    /** Quien va por la calle pasa por detrás del puesto y del abeto. */
    tapar(calle: Uint8Array) {
      for (const [capa, donde] of [[puesto, PUESTO], [abeto, ABETO]] as const)
        if (capa) for (let j = 0; j < capa.alto; j++) for (let i = 0; i < capa.ancho; i++) {
          const x = donde - origen + i
          if (capa.datos[j * capa.ancho + i] && x >= 0 && x < ancho) calle[(PASEO - capa.alto + 1 + j) * ancho + x] = 1
        }
    },

    /** La fila más alta que toca cada fotograma. */
    arriba: () => (guirnalda.length ? 79 : Infinity),

    pintar(p: Pincel, tic: number) {
      // Media vuelta por segundo: brilla sin llegar a parpadear.
      const turno = Math.floor(tic / 12) % 2
      for (const [i, g] of guirnalda.entries()) {
        if (farolillo) p.poner(farolillo, g.x - 1, g.y)
        else {
          const color = i % 2 === turno ? g.vivo : g.apagado
          p.punto(g.x, g.y, color)
          p.punto(g.x, g.y + 1, color)
        }
      }
      const viento = CLIMA[ambiente.tiempo].ventoso ? 0.35 : 0.06
      for (const h of caen) {
        const t = (tic + h.fase) % h.cada
        const y = h.y + (t / h.cada) * 24
        // Al llegar al suelo o al agua se queda un momento.
        if (y > PASEO + 6) continue
        p.punto(h.x + Math.sin(t * 0.16 + h.fase) * h.vaiven + t * viento, Math.min(y, PASEO + 1), h.color)
      }
    },
  }
}
