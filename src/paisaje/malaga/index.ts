import type { Ambiente, Escena, EscenaMontada } from '../escena'
import { azar, crearCapa, mezclar, umbral, type Rgb } from '../rejilla'
import { ALTO, dibujarCiudad, FOCO, HORIZONTE, MUNDO, ORILLA } from './ciudad'
import { calcularColores, M, type Colores } from './paleta'

const css = (c: Rgb) => `rgb(${c.map(Math.round).join(' ')})`

/** Miramos al norte desde el mar: sale por el este, a la derecha, y se pone a la izquierda. */
const xAstro = (avance: number) => 0.92 - 0.74 * avance

/** Banda del cielo de cada fila, con tramado solo en la frontera entre dos bandas. */
function banda(colores: readonly Rgb[], posicion: number, x: number, y: number): Rgb {
  const p = Math.min(colores.length - 1.001, Math.max(0, posicion))
  const i = Math.floor(p)
  const resto = (p - i - 0.5) * 2.2 + 0.5
  return colores[resto > umbral(x, y) ? i + 1 : i]!
}

function crearCielo(ancho: number, a: Ambiente, c: Colores): HTMLCanvasElement {
  const bandas = c.cielo
  const sol = a.astro.cual === 'sol'
  const radio = sol ? 8 : 7
  const cx = Math.round(ancho * xAstro(a.astro.avance))
  const arco = sol ? 46 + 32 * (a.cenit / 77) : 74
  const cy = Math.round(HORIZONTE - Math.sin(Math.PI * a.astro.avance) * arco)
  const cubierto = a.tiempo === 'lluvia'
  const terminador = Math.cos(2 * Math.PI * a.faseLunar)
  return crearCapa(ancho, ORILLA, (x, y) => {
    const fondo = banda(bandas, (y / HORIZONTE) * 4, x, y)
    if (cubierto) return fondo
    const dx = x - cx
    const dy = y - cy
    const d = Math.sqrt(dx * dx + dy * dy)
    if (d <= radio + 0.3) {
      if (sol) return d < radio - 2 ? mezclar(c.astro, [255, 255, 255], 0.5) : c.astro
      const borde = Math.sqrt(Math.max(0, (radio + 0.3) ** 2 - dy * dy))
      const encendida = a.faseLunar < 0.5 ? dx > terminador * borde : dx < -terminador * borde
      if (!encendida) return mezclar(fondo, c.astro, 0.14)
      const mancha = (dx + 2) ** 2 + (dy + 1) ** 2 < 5 || (dx - 3) ** 2 + (dy - 3) ** 2 < 3
      return mancha ? mezclar(c.astro, bandas[3], 0.3) : c.astro
    }
    // Halo en dos anillos planos, sin difuminar.
    const alcance = sol ? 10 : 6
    if (d < radio + alcance / 2) return mezclar(fondo, c.astro, sol ? 0.4 : 0.14)
    if (d < radio + alcance) return mezclar(fondo, c.astro, sol ? 0.18 : 0.07)
    return fondo
  })
}

interface Nube {
  x: number
  y: number
  lienzo: HTMLCanvasElement
  velocidad: number
}

function crearNubes(ancho: number, c: Colores, lluvia: boolean): Nube[] {
  const rnd = azar(lluvia ? 77 : 41)
  const vuelta = ancho + 160
  return Array.from({ length: lluvia ? 22 : 7 }, (_, i): Nube => {
    const w = Math.round((lluvia ? 90 : 34) + rnd() * 48)
    const h = Math.round(w * (lluvia ? 0.2 : 0.27))
    const cima = 0.3 + rnd() * 0.4
    const bolas = Array.from({ length: 6 }, (_, k) => {
      const t = (k + 0.5) / 6
      // Copos desiguales con una cima descentrada, para que ninguna nube sea un bloque.
      const r = h * Math.max(0.17, 0.5 - Math.abs(t - cima) * 0.75 - (k % 2) * 0.12 + rnd() * 0.06)
      return { x: w * (0.12 + 0.76 * t), y: h - r * (k % 2 ? 0.9 : 1), r }
    })
    const dentro = (x: number, y: number) =>
      y < h - 1 && bolas.some((b) => ((x - b.x) / 1.35) ** 2 + (y - b.y) ** 2 < b.r * b.r)
    const lienzo = crearCapa(w, h, (x, y) => {
      if (!dentro(x, y)) return null
      if (!dentro(x + 1, y - 2)) return c.nube[0]
      const t = y / h + (umbral(x, y) - 0.5) * 0.3
      return t < 0.5 ? c.nube[0] : t < 0.78 ? c.nube[1] : c.nube[2]
    })
    return {
      lienzo,
      x: ((i + rnd() * 0.7) / (lluvia ? 22 : 7)) * vuelta,
      y: Math.round(lluvia ? -8 + rnd() * 34 : 5 + rnd() * 36),
      velocidad: (lluvia ? 0.09 : 0.03) + rnd() * 0.03,
    }
  })
}

function montar(ancho: number): EscenaMontada {
  const ciudad = dibujarCiudad()
  const origen = Math.max(0, Math.min(MUNDO - ancho, Math.round(FOCO - ancho / 2)))
  const rnd = azar(9)
  const estrellas = Array.from({ length: Math.round(ancho / 5) }, () => ({
    x: Math.floor(rnd() * ancho),
    y: Math.floor(rnd() ** 1.4 * 70),
    ritmo: Math.floor(rnd() * 40),
    grande: rnd() < 0.12,
  })).filter((e) => !ciudad.leer(e.x + origen, e.y))
  const destellos = Array.from({ length: Math.round(ancho / 3.2) }, () => {
    const cerca = rnd() ** 0.8
    return { x: rnd() * ancho, y: ORILLA + 2 + Math.floor(cerca * (ALTO - ORILLA - 3)), largo: 2 + Math.floor(cerca * 7), ritmo: rnd() * 60 }
  })
  const gotas = Array.from({ length: Math.round(ancho / 2.4) }, () => ({ x: rnd() * ancho, y: rnd() * ALTO, cerca: rnd() < 0.4 }))

  let colores: Colores
  let ambiente: Ambiente
  let cielo: HTMLCanvasElement
  let tierra: HTMLCanvasElement
  let mar: HTMLCanvasElement
  let reflejo: HTMLCanvasElement
  let nubes: Nube[] = []
  let clave = ''

  return {
    preparar(a) {
      ambiente = a
      colores = calcularColores(a)
      const c = colores
      cielo = crearCielo(ancho, a, c)
      // La ciudad solo se vuelve a colorear cuando cambia algún color.
      const nueva = c.materiales.map((m) => (m ? css(m) : '')).join() + a.tiempo
      if (nueva === clave) return
      clave = nueva
      tierra = crearCapa(ancho, ciudad.alto, (x, y) => c.materiales[ciudad.leer(x + origen, y)] ?? null)
      const fondoMar = ALTO - HORIZONTE
      const tonosMar = c.mar.slice(0, 4)
      mar = crearCapa(ancho, fondoMar, (x, y) => banda(tonosMar, Math.sqrt(y / fondoMar) * 3.4, x, y))
      const fondoReflejo = ALTO - ORILLA
      reflejo = crearCapa(ancho, fondoReflejo, (x, y) => {
        const indice = ciudad.leer(x + origen, ORILLA - 2 - Math.round(y * 1.7))
        const color = c.materiales[indice]
        if (!color || indice === M.sierraLejos || indice === M.sierra || indice === M.sierraSombra) return null
        if (umbral(x, y) < y / fondoReflejo) return null
        const encendido = color[0] > 250 && color[2] < 190
        return mezclar(color, c.mar[Math.min(3, Math.floor(y / 9))]!, encendido ? 0.25 : 0.6)
      })
      nubes = crearNubes(ancho, c, a.tiempo === 'lluvia')
    },

    pintar(ctx, tic) {
      const c = colores
      const llueve = ambiente.tiempo === 'lluvia'
      ctx.drawImage(cielo, 0, 0)

      if (ambiente.alturaSol < -6 && !llueve) {
        const pocas = ambiente.alturaSol > -11
        for (const [i, e] of estrellas.entries()) {
          if (pocas && i % 3) continue
          const apagada = (Math.floor(tic / 6) + e.ritmo) % 40 === 0
          ctx.fillStyle = css(apagada ? c.cielo[3] : e.grande ? c.astro : c.mar[4])
          ctx.fillRect(e.x, e.y, 1, 1)
        }
      }
      const vuelta = ancho + 160
      for (const n of nubes) ctx.drawImage(n.lienzo, Math.floor((n.x + tic * n.velocidad) % vuelta) - 130, n.y)
      ctx.drawImage(mar, 0, HORIZONTE)
      ctx.drawImage(tierra, 0, 0)
      // El reflejo ondula fila a fila.
      for (let y = 2; y < ALTO - ORILLA; y++) {
        const onda = Math.round(Math.sin(y * 0.9 + tic * 0.16) * (0.4 + y / 14))
        ctx.drawImage(reflejo, 0, y, ancho, 1, onda, ORILLA + y, ancho, 1)
      }
      ctx.fillStyle = css(mezclar(c.mar[1], c.mar[4], 0.45))
      for (const d of destellos) {
        const vida = (tic / 3 + d.ritmo) % 60
        if (vida > 26) continue
        const largo = Math.round(d.largo * Math.sin((vida / 26) * Math.PI))
        if (largo > 0) ctx.fillRect(Math.round(d.x - largo / 2), d.y, largo, 1)
      }
      // Estela del sol o de la luna sobre el agua.
      if (!llueve) {
        const cx = ancho * xAstro(ambiente.astro.avance)
        const fuerza = ambiente.astro.cual === 'sol' ? 1 : 0.35 + 0.65 * Math.sin(Math.PI * ambiente.faseLunar)
        ctx.fillStyle = css(mezclar(c.mar[2], c.astro, 0.35 + 0.45 * fuerza))
        for (let y = 2; y < ALTO - ORILLA; y++) {
          const giro = Math.sin(y * 2.4 + Math.floor(tic / 2) * 0.7)
          if (giro < -0.2) continue
          const largo = Math.round((3 + y * 0.45) * (0.5 + 0.5 * giro))
          ctx.fillRect(Math.round(cx - largo / 2 + giro * 3), ORILLA + y, largo, 1)
        }
      }
      if (llueve) {
        ctx.fillStyle = css(mezclar(c.lluvia, c.cielo[1], 0.45))
        for (const g of gotas) if (!g.cerca) gota(ctx, g, tic, ancho, 5, 3)
        ctx.fillStyle = css(c.lluvia)
        for (const g of gotas) if (g.cerca) gota(ctx, g, tic, ancho, 9, 5)
      }
    },
  }
}

function gota(ctx: CanvasRenderingContext2D, g: { x: number; y: number }, tic: number, ancho: number, caida: number, largo: number) {
  const y = Math.floor((g.y + tic * caida) % (ALTO + largo)) - largo
  const x = Math.floor((((g.x - tic * caida * 0.22) % ancho) + ancho) % ancho)
  ctx.fillRect(x, y, 1, Math.ceil(largo / 2))
  ctx.fillRect(x - 1, y + Math.ceil(largo / 2), 1, Math.floor(largo / 2))
}

export const malaga: Escena = { id: 'malaga', nombre: 'Málaga', alto: ALTO, montar }
