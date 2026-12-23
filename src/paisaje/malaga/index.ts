import { fraccionIluminada, lunaIluminada } from '../astros'
import type { Ambiente, Escena, EscenaMontada } from '../escena'
import { azar, crearCapa, mezclar, umbral, type Rgb } from '../rejilla'
import { ALTO, COLLADOS, crearBarcos, dibujarCiudad, HORIZONTE, LINTERNA, MUNDO, ORILLA, origenVisible } from './ciudad'
import { crearIluminacion, hayFocos } from './iluminacion'
import { crearNubes, type Nube } from './nubes'
import { dorado } from '../luz'
import { calcularColores, M, type Colores } from './paleta'

/** Por encima de esta fila no llega ningún barco ni nada que se mueva con el mar. */
const TECHO_DEL_MAR = 84
/** Apertura del haz de la Farola en cada fotograma del destello. */
const DESTELLO = [0.4, 0.8, 1, 1, 1, 0.8, 0.4]

const css = (c: Rgb) => `rgb(${c.map(Math.round).join(' ')})`

/** El letrero de la fecha llega a la columna 153; con esto, el reflejo del sol al salir cabe a su derecha. */
const LIBRE_DE_LETRERO = 180

interface Recorrido {
  salida: number
  puesta: number
}

/**
 * El sol y la luna cruzan de izquierda a derecha. No es lo geográfico (miramos al norte desde el
 * mar), sino lo que se prefirió. Salen por un collado junto a la catedral y se ponen sobre el mar.
 */
function recorrido(ancho: number, origen: number): Recorrido {
  const collado = COLLADOS.find((p) => p - origen > LIBRE_DE_LETRERO) ?? origen + ancho * 0.4
  return { salida: collado - origen, puesta: Math.min(ancho - 2, 806 - origen) }
}

function posicionAstro(a: Ambiente, r: Recorrido): { x: number; y: number } {
  const arco = a.astro.cual === 'sol' ? 42 + 26 * (a.cenit / 77) : 66
  return {
    // Arranca despacio: así sale por el collado y no detrás de la torre de la catedral.
    x: Math.round(r.salida + (r.puesta - r.salida) * a.astro.avance ** 1.7),
    // El exponente hace que suba deprisa: bajo, pero ya a la vista, cuando la luz es más bonita.
    y: Math.round(82 - Math.sin(Math.PI * a.astro.avance) ** 0.65 * arco),
  }
}

/** Banda del cielo de cada fila, con tramado solo en la frontera entre dos bandas. */
function banda(colores: readonly Rgb[], posicion: number, x: number, y: number): Rgb {
  const p = Math.min(colores.length - 1.001, Math.max(0, posicion))
  const i = Math.floor(p)
  const resto = (p - i - 0.5) * 2.2 + 0.5
  return colores[resto > umbral(x, y) ? i + 1 : i]!
}

function crearCielo(ancho: number, a: Ambiente, c: Colores, ruta: Recorrido): HTMLCanvasElement {
  const bandas = c.cielo
  const sol = a.astro.cual === 'sol'
  const radio = sol ? 8 : 7
  const { x: cx, y: cy } = posicionAstro(a, ruta)
  // La luna brilla tanto como tenga encendido: la nueva no tiene halo.
  const brillo = sol ? 1 : fraccionIluminada(a.faseLunar)
  const cubierto = a.tiempo === 'lluvia'
  return crearCapa(ancho, ORILLA, (x, y) => {
    const fondo = banda(bandas, (y / HORIZONTE) * 4, x, y)
    if (cubierto) return fondo
    const dx = x - cx
    const dy = y - cy
    const d = Math.sqrt(dx * dx + dy * dy)
    if (d <= radio + 0.3) {
      if (sol) return d < radio - 2 ? mezclar(c.astro, [255, 255, 255], 0.5) : c.astro
      if (!lunaIluminada(dx, dy, radio + 0.3, a.faseLunar)) return mezclar(fondo, c.astro, 0.14)
      const mancha = (dx + 2) ** 2 + (dy + 1) ** 2 < 5 || (dx - 3) ** 2 + (dy - 3) ** 2 < 3
      return mancha ? mezclar(c.astro, bandas[3], 0.3) : c.astro
    }
    // Halo tramado: los puntos se van separando al alejarse.
    const cerca = 1 - (d - radio) / (sol ? 15 : 10)
    if (cerca > 0 && cerca ** 1.3 * 0.95 * brillo > umbral(x, y)) return mezclar(fondo, c.astro, cerca > 0.6 ? 0.62 : 0.4)
    return fondo
  })
}

/** Haz de la Farola: dos cuñas tramadas que se ven un instante en cada vuelta. */
function crearHaz(largo: number): HTMLCanvasElement {
  return crearCapa(largo * 2, 25, (x, y) => {
    const lejos = Math.abs(x - largo) / largo
    const abre = 1 + lejos * 7
    if (Math.abs(y - 12) > abre || (1 - lejos) * 0.7 < umbral(x, y)) return null
    return [255, 242, 190]
  })
}

function montar(ancho: number): EscenaMontada {
  const ciudad = dibujarCiudad()
  const origen = origenVisible(ancho)
  const ruta = recorrido(ancho, origen)
  const barcos = crearBarcos()
  const haz = crearHaz(70)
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

  let colores: Colores
  let ambiente: Ambiente
  let cielo: HTMLCanvasElement
  let tierra: HTMLCanvasElement
  let mar: HTMLCanvasElement
  let reflejo: HTMLCanvasElement
  let nubes: Nube[] = []
  let lluvia: HTMLCanvasElement[] = []
  let flota: HTMLCanvasElement[] = []
  let clave = ''
  let pendiente = true

  /** Reflejo del sol o de la luna en el mar: ancho y encendido cuando el astro está bajo. */
  const estela = (ctx: CanvasRenderingContext2D, tic: number) => {
    const c = colores
    const sol = ambiente.astro.cual === 'sol'
    const bajo = sol ? dorado(ambiente.luz) : 0
    const cx = posicionAstro(ambiente, ruta).x
    const fuerza = sol ? 1 : fraccionIluminada(ambiente.faseLunar)
    if (fuerza < 0.04) return
    const suave = css(mezclar(c.mar[1], c.cielo[4], 0.55))
    const viva = css(mezclar(c.mar[2], c.astro, 0.35 + (sol ? 0.6 : 0.45) * fuerza))
    for (let y = 2; y < ALTO - ORILLA; y++) {
      const giro = Math.sin(y * 2.4 + Math.floor(tic / 2) * 0.7)
      if (bajo > 0) {
        const largo = Math.round((12 + y * 1.3) * bajo * (0.6 + 0.4 * Math.sin(y * 1.7 + tic * 0.11)))
        ctx.fillStyle = suave
        if (y % 2 === 0) ctx.fillRect(Math.round(cx - largo / 2 - giro * 4), ORILLA + y, largo, 1)
      }
      if (giro < -0.2 - bajo * 0.5) continue
      const largo = Math.round((3 + y * (0.45 + bajo * 0.35)) * (0.5 + 0.5 * giro) + bajo * 5)
      ctx.fillStyle = viva
      ctx.fillRect(Math.round(cx - largo / 2 + giro * 3), ORILLA + y, largo, 1)
    }
  }

  const farola = (ctx: CanvasRenderingContext2D, tic: number) => {
    // Un destello de medio segundo cada ocho.
    const fase = tic % 96
    const abierto = DESTELLO[fase]
    if (!abierto) return
    const w = Math.round(haz.width * abierto)
    ctx.drawImage(haz, (haz.width - w) / 2, 0, w, haz.height, Math.round(LINTERNA.x - origen - w / 2), LINTERNA.y - 12, w, haz.height)
  }

  return {
    preparar(a) {
      ambiente = a
      pendiente = true
      colores = calcularColores(a)
      const c = colores
      cielo = crearCielo(ancho, a, c, ruta)
      // La ciudad solo se vuelve a colorear cuando cambia algún color.
      const nueva = c.materiales.map((m) => (m ? css(m) : '')).join() + a.tiempo + String(hayFocos(a)) + a.astro.cual + String(a.astro.avance < 0.5)
      if (nueva === clave) return
      clave = nueva
      const color = crearIluminacion(ciudad, a, c)
      tierra = crearCapa(ancho, ciudad.alto, (x, y) => color(x + origen, y))
      flota = barcos.map((b) => crearCapa(b.dibujo.ancho, b.dibujo.alto, (x, y) => c.materiales[b.dibujo.leer(x, y)] ?? null))
      const fondoMar = ALTO - HORIZONTE
      const tonosMar = c.mar.slice(0, 4)
      mar = crearCapa(ancho, fondoMar, (x, y) => banda(tonosMar, Math.sqrt(y / fondoMar) * 3.4, x, y))
      const fondoReflejo = ALTO - ORILLA
      reflejo = crearCapa(ancho, fondoReflejo, (x, y) => {
        const fila = ORILLA - 2 - Math.round(y * 1.7)
        const indice = ciudad.leer(x + origen, fila)
        const reflejado = color(x + origen, fila)
        if (!reflejado || indice === M.sierraLejos || indice === M.sierra || indice === M.sierraSombra) return null
        if (umbral(x, y) < y / fondoReflejo) return null
        const encendido = reflejado[0] > 235 && reflejado[2] < 190
        return mezclar(reflejado, c.mar[Math.min(3, Math.floor(y / 9))]!, encendido ? 0.25 : 0.6)
      })
      lluvia =
        a.tiempo === 'lluvia'
          ? [
              crearCortina(ancho, Math.round(ancho / 4), 3, 5, mezclar(c.lluvia, c.cielo[1], 0.45)),
              crearCortina(ancho, Math.round(ancho / 6), 5, 8, c.lluvia),
            ]
          : []
      nubes = crearNubes(ancho, c, a.tiempo === 'lluvia')
    },

    pintar(ctx, tic) {
      const c = colores
      const llueve = ambiente.tiempo === 'lluvia'
      // Con buen tiempo, arriba casi nada se mueve: basta repintarlo una vez por segundo.
      const haceFalta = pendiente || llueve || tic % 12 === 0 || (hayFocos(ambiente) && tic % 96 <= DESTELLO.length)
      pendiente = false
      const desde = haceFalta ? 0 : TECHO_DEL_MAR
      ctx.drawImage(cielo, 0, desde, ancho, ORILLA - desde, 0, desde, ancho, ORILLA - desde)

      if (haceFalta && ambiente.alturaSol < -6 && !llueve) {
        const pocas = ambiente.alturaSol > -11
        const luna = posicionAstro(ambiente, ruta)
        for (const [i, e] of estrellas.entries()) {
          if (Math.hypot(e.x - luna.x, e.y - luna.y) < 9) continue
          if (pocas && i % 3) continue
          const apagada = (Math.floor(tic / 6) + e.ritmo) % 40 === 0
          ctx.fillStyle = css(apagada ? c.cielo[3] : e.grande ? c.astro : c.mar[4])
          ctx.fillRect(e.x, e.y, 1, 1)
        }
      }
      const vuelta = ancho + 160
      if (haceFalta) for (const n of nubes) ctx.drawImage(n.lienzo, Math.floor((n.x + tic * n.velocidad) % vuelta) - 130, n.y)
      ctx.drawImage(mar, 0, HORIZONTE)
      ctx.drawImage(tierra, 0, desde, ancho, tierra.height - desde, 0, desde, ancho, tierra.height - desde)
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
      if (!llueve) estela(ctx, tic)
      barcos.forEach((b, i) => {
        const w = b.dibujo.ancho
        const vuelta = MUNDO + 2 * w
        const enMundo = (((b.x + (tic / 12) * b.velocidad + w) % vuelta) + vuelta) % vuelta - w
        const x = Math.round(enMundo) - origen
        if (x < -w || x > ancho) return
        const vaiven = b.flotacion > ORILLA && Math.sin(tic * 0.09 + i * 2) > 0.3 ? 1 : 0
        const y = b.flotacion - b.dibujo.alto + vaiven
        // Sombra en el agua, a rayas que se mueven.
        ctx.fillStyle = css(mezclar(c.mar[3], c.mar[2], 0.25))
        if (b.flotacion > ORILLA)
          for (let k = 0; k < 5; k++) ctx.fillRect(x + 3 + k + Math.round(Math.sin(tic * 0.15 + k)), b.flotacion + vaiven + k, w - 6 - k * 2, k % 2 ? 0 : 1)
        ctx.drawImage(flota[i]!, x, y)
      })
      if (hayFocos(ambiente)) farola(ctx, tic)
      if (llueve) {
        caer(ctx, lluvia[0]!, tic, 5)
        caer(ctx, lluvia[1]!, tic, 9)
        ctx.fillStyle = css(c.lluvia)
        // Salpicaduras: un punto y luego un anillo en el agua.
        for (const [i, d] of destellos.entries()) {
          const fase = (tic + i * 5) % 14
          if (fase < 2) ctx.fillRect(Math.round(d.x), d.y, 1, 1)
          else if (fase < 4) {
            ctx.fillRect(Math.round(d.x) - 2, d.y, 1, 1)
            ctx.fillRect(Math.round(d.x) + 2, d.y, 1, 1)
          }
        }
      }
    },
  }
}

/** Una cortina de gotas ya dibujada, que encaja consigo misma por los cuatro lados. */
function crearCortina(ancho: number, gotas: number, largo: number, semilla: number, color: Rgb): HTMLCanvasElement {
  const rnd = azar(semilla)
  const mojado = new Set<number>()
  for (let i = 0; i < gotas; i++) {
    const x = Math.floor(rnd() * ancho)
    const y = Math.floor(rnd() * ALTO)
    for (let k = 0; k < largo; k++) {
      // La mitad de abajo se tuerce un píxel: el viento empuja la gota.
      const px = (x - (k * 2 >= largo ? 1 : 0) + ancho) % ancho
      mojado.add(((y + k) % ALTO) * ancho + px)
    }
  }
  return crearCapa(ancho, ALTO, (x, y) => (mojado.has(y * ancho + x) ? color : null))
}

/** Desplaza la cortina en diagonal y la repite para cubrir la escena. */
function caer(ctx: CanvasRenderingContext2D, cortina: HTMLCanvasElement, tic: number, velocidad: number): void {
  const y = (tic * velocidad) % ALTO
  const x = -(Math.floor(tic * velocidad * 0.22) % cortina.width)
  for (const px of [x, x + cortina.width]) for (const py of [y - ALTO, y]) ctx.drawImage(cortina, px, py)
}

export const malaga: Escena = { id: 'malaga', nombre: 'Málaga', alto: ALTO, montar }
