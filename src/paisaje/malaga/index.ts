import { fraccionIluminada, lunaIluminada } from '../astros'
import type { Ambiente, Escena, EscenaMontada } from '../escena'
import { azar, Capa, crearCapa, empaquetar, mezclar, umbral, type Rgb } from '../rejilla'
import { ALTO, COLLADOS, crearBarcos, dibujarCiudad, HORIZONTE, LINTERNA, MUNDO, ORILLA, origenVisible } from './ciudad'
import { crearIluminacion, hayFocos } from './iluminacion'
import { crearNubes, type Nube } from './nubes'
import { dorado } from '../luz'
import { calcularColores, M, type Colores } from './paleta'

/** Por encima de esta fila no llega ningún barco ni nada que se mueva con el mar. */
const TECHO_DEL_MAR = 84
/** Apertura del haz de la Farola en cada fotograma del destello. */
const DESTELLO = [0.4, 0.8, 1, 1, 1, 0.8, 0.4]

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

function crearCielo(ancho: number, a: Ambiente, c: Colores, ruta: Recorrido): Capa {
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
function crearHaz(largo: number): Capa {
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
  const haces = DESTELLO.map((abierto) => crearHaz(Math.round(70 * abierto)))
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
  let cielo: Capa
  let tierra: Capa
  let mar: Capa
  let reflejo: Capa
  let nubes: Nube[] = []
  let lluvia: Cortina[] = []
  let flota: Capa[] = []
  /** El fotograma se compone aquí y se entrega de una vez: cientos de órdenes sueltas al lienzo cuestan el triple. */
  const cuadro = new Capa(ancho, ALTO)
  /** Cielo, nubes, mar y ciudad ya juntos: cambian despacio y no hace falta rehacerlos cada vez. */
  const fondo = new Capa(ancho, ALTO)
  let clave = ''
  let pendiente = true

  /** Reflejo del sol o de la luna en el mar: ancho y encendido cuando el astro está bajo. */
  const estela = (tic: number) => {
    const c = colores
    const sol = ambiente.astro.cual === 'sol'
    const bajo = sol ? dorado(ambiente.luz) : 0
    const cx = posicionAstro(ambiente, ruta).x
    const fuerza = sol ? 1 : fraccionIluminada(ambiente.faseLunar)
    if (fuerza < 0.04) return
    const suave = empaquetar(mezclar(c.mar[1], c.cielo[4], 0.55))
    const viva = empaquetar(mezclar(c.mar[2], c.astro, 0.35 + (sol ? 0.6 : 0.45) * fuerza))
    for (let y = 2; y < ALTO - ORILLA; y++) {
      const giro = Math.sin(y * 2.4 + Math.floor(tic / 2) * 0.7)
      if (bajo > 0) {
        const largo = Math.round((12 + y * 1.3) * bajo * (0.6 + 0.4 * Math.sin(y * 1.7 + tic * 0.11)))
        if (y % 2 === 0) cuadro.raya(Math.round(cx - largo / 2 - giro * 4), ORILLA + y, largo, suave)
      }
      if (giro < -0.2 - bajo * 0.5) continue
      const largo = Math.round((3 + y * (0.45 + bajo * 0.35)) * (0.5 + 0.5 * giro) + bajo * 5)
      cuadro.raya(Math.round(cx - largo / 2 + giro * 3), ORILLA + y, largo, viva)
    }
  }

  const farola = (tic: number) => {
    // Un destello de medio segundo cada ocho.
    const haz = haces[tic % 96]
    if (haz) cuadro.poner(haz, LINTERNA.x - origen - haz.ancho / 2, LINTERNA.y - 12)
  }

  const componerFondo = (tic: number) => {
    const c = colores
    fondo.cubrir(cielo, 0)
    if (ambiente.alturaSol < -6 && ambiente.tiempo !== 'lluvia') {
      const pocas = ambiente.alturaSol > -11
      const luna = posicionAstro(ambiente, ruta)
      const [apagado, vivo, normal] = [c.cielo[3], c.astro, c.mar[4]].map(empaquetar) as [number, number, number]
      for (const [i, e] of estrellas.entries()) {
        if (Math.hypot(e.x - luna.x, e.y - luna.y) < 9) continue
        if (pocas && i % 3) continue
        const apagada = (Math.floor(tic / 6) + e.ritmo) % 40 === 0
        fondo.raya(e.x, e.y, 1, apagada ? apagado : e.grande ? vivo : normal)
      }
    }
    const vuelta = ancho + 160
    for (const n of nubes) fondo.poner(n.dibujo, Math.floor((n.x + tic * n.velocidad) % vuelta) - 130, n.y)
    fondo.cubrir(mar, HORIZONTE)
    fondo.poner(tierra, 0, 0)
  }

  return {
    preparar(a) {
      ambiente = a
      pendiente = true
      colores = calcularColores(a)
      const c = colores
      cielo = crearCielo(ancho, a, c, ruta)
      // La ciudad solo se vuelve a colorear cuando cambia algún color.
      const nueva = c.materiales.map((m) => (m ? empaquetar(m) : '')).join() + a.tiempo + String(hayFocos(a)) + a.astro.cual + String(a.astro.avance < 0.5)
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
      // Las nubes avanzan un píxel cada segundo o más; con lluvia van algo más deprisa.
      const renovar = pendiente || tic % (llueve ? 3 : 12) === 0
      if (renovar) componerFondo(tic)
      pendiente = false
      // Con buen tiempo, arriba casi nada se mueve: solo se entrega el mar.
      const desde = renovar || llueve || (hayFocos(ambiente) && tic % 96 <= DESTELLO.length) ? 0 : TECHO_DEL_MAR
      cuadro.cubrir(fondo, 0, desde)
      // El reflejo ondula fila a fila.
      for (let y = 2; y < ALTO - ORILLA; y++) {
        const onda = Math.round(Math.sin(y * 0.9 + tic * 0.16) * (0.4 + y / 14))
        cuadro.poner(reflejo, onda, ORILLA, y, y + 1)
      }
      const brillo = empaquetar(mezclar(c.mar[1], c.mar[4], 0.45))
      for (const d of destellos) {
        const vida = (tic / 3 + d.ritmo) % 60
        if (vida > 26) continue
        const largo = Math.round(d.largo * Math.sin((vida / 26) * Math.PI))
        cuadro.raya(Math.round(d.x - largo / 2), d.y, largo, brillo)
      }
      if (!llueve) estela(tic)
      const sombra = empaquetar(mezclar(c.mar[3], c.mar[2], 0.25))
      barcos.forEach((b, i) => {
        const w = b.dibujo.ancho
        const vuelta = MUNDO + 2 * w
        const enMundo = (((b.x + (tic / 12) * b.velocidad + w) % vuelta) + vuelta) % vuelta - w
        const x = Math.round(enMundo) - origen
        if (x < -w || x > ancho) return
        const vaiven = b.flotacion > ORILLA && Math.sin(tic * 0.09 + i * 2) > 0.3 ? 1 : 0
        const y = b.flotacion - b.dibujo.alto + vaiven
        // Sombra en el agua, a rayas que se mueven.
        if (b.flotacion > ORILLA)
          for (let k = 0; k < 5; k += 2) cuadro.raya(x + 3 + k + Math.round(Math.sin(tic * 0.15 + k)), b.flotacion + vaiven + k, w - 6 - k * 2, sombra)
        cuadro.poner(flota[i]!, x, y)
      })
      if (hayFocos(ambiente)) farola(tic)
      if (llueve) {
        caer(cuadro, lluvia[0]!, tic, 5)
        caer(cuadro, lluvia[1]!, tic, 9)
        const gota = empaquetar(c.lluvia)
        // Salpicaduras: un punto y luego un anillo en el agua.
        for (const [i, d] of destellos.entries()) {
          const fase = (tic + i * 5) % 14
          const x = Math.round(d.x)
          if (fase < 2) cuadro.raya(x, d.y, 1, gota)
          else if (fase < 4) {
            cuadro.raya(x - 2, d.y, 1, gota)
            cuadro.raya(x + 2, d.y, 1, gota)
          }
        }
      }
      ctx.putImageData(cuadro.imagen, 0, 0, 0, desde, ancho, ALTO - desde)
    },
  }
}

interface Cortina {
  color: number
  /** Columna y fila de cada píxel mojado, seguidas. */
  gotas: Uint16Array
}

/** Una cortina de gotas ya colocada, que encaja consigo misma por los cuatro lados. */
function crearCortina(ancho: number, gotas: number, largo: number, semilla: number, color: Rgb): Cortina {
  const rnd = azar(semilla)
  const mojado: number[] = []
  for (let i = 0; i < gotas; i++) {
    const x = Math.floor(rnd() * ancho)
    const y = Math.floor(rnd() * ALTO)
    for (let k = 0; k < largo; k++) {
      // La mitad de abajo se tuerce un píxel: el viento empuja la gota.
      mojado.push((x - (k * 2 >= largo ? 1 : 0) + ancho) % ancho, (y + k) % ALTO)
    }
  }
  return { color: empaquetar(color), gotas: Uint16Array.from(mojado) }
}

/** Desplaza la cortina en diagonal; lo que sale por un lado entra por el otro. */
function caer({ datos, ancho }: Capa, { gotas, color }: Cortina, tic: number, velocidad: number): void {
  const y = (tic * velocidad) % ALTO
  const x = ancho - (Math.floor(tic * velocidad * 0.22) % ancho)
  for (let i = 0; i < gotas.length; i += 2) datos[((gotas[i + 1]! + y) % ALTO) * ancho + ((gotas[i]! + x) % ancho)] = color
}

export const malaga: Escena = { id: 'malaga', nombre: 'Málaga', alto: ALTO, montar }
