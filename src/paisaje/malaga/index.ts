import { fraccionIluminada, lunaIluminada } from '../astros'
import type { Ambiente, EnEscena, Escena, EscenaMontada } from '../escena'
import { crearPincel, crearTinte } from '../dibujos'
import type { Cima } from '../boqueron/trayecto'
import type { Lugar, Numero } from '../sorpresa'
import { azar, Capa, crearCapa, empaquetar, mezclar, umbral, type Rejilla, type Rgb } from '../rejilla'
import { claveEpoca, nieveQueToca, siguienteNieve } from '../estacion'
import { ALTO, COLLADOS, type Copa, crearBarcos, type Barco, dibujarCiudad, HORIZONTE, LINTERNA, MUNDO, ORILLA, origenVisible } from './ciudad'
import { crearIluminacion, hayFocos } from './iluminacion'
import { crearNubes, type Nube } from './nubes'
import { dorado } from '../luz'
import { calcularColores, CLIMA, M, type Colores } from './paleta'
import { crearPlaya } from './playa'
import { crearTemporada } from './temporada'
import { crearVida } from './vida'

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
  const { tapado } = CLIMA[a.tiempo]
  return crearCapa(ancho, ORILLA, (x, y) => {
    const fondo = banda(bandas, (y / HORIZONTE) * 4, x, y)
    if (tapado) return fondo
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
  let ciudad = dibujarCiudad()
  let epocaPintada = ''
  const origen = origenVisible(ancho)
  const ruta = recorrido(ancho, origen)
  const barcos = crearBarcos()
  let vida = crearVida(ancho, origen, ciudad)
  const temporada = crearTemporada(ancho, origen)
  const playa = crearPlaya(ancho, origen)
  /** Cuánta nieve hay posada. Sin estrenar, la que toque: al abrir la app no tiene que ir cuajando. */
  let nieve = -1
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

  let copas: Copa[] = []
  let colores: Colores
  let ambiente: Ambiente
  let cielo: Capa
  let tierra: Capa
  let mar: Capa
  let reflejo: Capa
  let nubes: Nube[] = []
  let cortinas: Cortina[] = []
  let niebla: Capa | undefined
  let rayos: Capa[] = []
  let flota: Capa[] = []
  /** El fotograma se compone aquí y se entrega de una vez: cientos de órdenes sueltas al lienzo cuestan el triple. */
  const cuadro = new Capa(ancho, ALTO)
  /** Cielo, nubes, mar y ciudad ya juntos: cambian despacio y no hace falta rehacerlos cada vez. */
  const fondo = new Capa(ancho, ALTO)
  const pincel = crearPincel(cuadro, () => tierra)
  /** Lo que tapa a quien va por la calle: árboles, farolas, bancos y puestos. */
  let calle = new Uint8Array(ancho * ALTO)
  const pincelCalle = crearPincel(cuadro, () => tierra, (i) => calle[i] === 1)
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

  /** Lo que hay en marcha, ya colocado. Cada uno guarda cuándo salió: si se vuelve a montar a medias, los barcos cuentan igual. */
  let numeros: { e: EnEscena; salida: number; numero: Numero }[] = []
  /** El cuadro de antes de pintar un evento, para medirlo. Solo existe si hace falta. */
  let antesDe: Uint32Array | undefined
  /** Hasta dónde llegó lo pintado por encima en el fotograma anterior: hay que limpiarlo. */
  let sucio = Infinity
  let ultimo = 0
  const dondeVa = (b: Barco, tic: number) => {
    const vuelta = MUNDO + 2 * b.dibujo.ancho
    return ((((b.x + (tic / 12) * b.velocidad + b.dibujo.ancho) % vuelta) + vuelta) % vuelta) - b.dibujo.ancho
  }
  const hayBarco = (salida: number) => (x: number, mide: number) =>
    barcos.some((b) => b.flotacion > ORILLA && b.flotacion - b.dibujo.alto < ORILLA + 1 && [0, 200, 400].some((k) => {
      const suyo = dondeVa(b, salida + k)
      return suyo < x + mide + 4 && suyo + b.dibujo.ancho > x - 4
    }))
  const lugar = ({ semilla, forma }: EnEscena, salida: number): Lugar => ({ ancho, origen, noche: ambiente.alturaSol < -5, tiempo: ambiente.tiempo, estacion: ambiente.epoca.principal, semilla, forma, tinte: crearTinte(colores.filtro, 0.55), ciudad, tejado: (x) => tejadoEn(ciudad, x), hayBarco: hayBarco(salida), cima: (x) => cimaEn(ciudad, x), farola: LINTERNA.x })

  /** Un rayo de un cuarto de segundo cada catorce, detrás de la ciudad. Sin fogonazos de pantalla entera, que molestan. */
  const relampago = (tic: number) => {
    const fase = tic % 168
    if (!rayos.length || fase > 3 || fase === 2) return
    const vez = Math.floor(tic / 168)
    const rayo = rayos[vez % rayos.length]!
    pincel.poner(rayo, Math.round(ancho * (0.3 + ((vez * 0.37) % 0.65))), 14, { detras: true })
  }

  const componerFondo = (tic: number) => {
    const c = colores
    fondo.cubrir(cielo, 0)
    if (ambiente.alturaSol < -6 && !CLIMA[ambiente.tiempo].tapado) {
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
    vida.ventanas(fondo, tic)
    temporada.fondo(fondo, tic, nieve)
    // Bancos de niebla que cruzan despacio por delante de la ciudad.
    if (niebla) for (const x of [0, -ancho]) fondo.poner(niebla, (Math.floor(tic / 24) % ancho) + x, NIEBLA)
  }

  return {
    preparar(a) {
      ambiente = a
      pendiente = true
      colores = calcularColores(a)
      const epoca = claveEpoca(a.epoca)
      if (epoca !== epocaPintada) {
        epocaPintada = epoca
        copas = []
        ciudad = dibujarCiudad(a.epoca, copas)
        vida = crearVida(ancho, origen, ciudad)
      }
      if (nieve < 0) nieve = nieveQueToca(a.epoca, CLIMA[a.tiempo].cae)
      const c = colores
      cielo = crearCielo(ancho, a, c, ruta)
      vida.preparar(a, c)
      temporada.preparar(a, c, ciudad, copas)
      playa.preparar(a, c)
      numeros = numeros.map((n) => ({ ...n, numero: n.e.sorpresa.montar(lugar(n.e, n.salida)) }))
      calle = tapaCalle(ciudad, ancho, origen)
      temporada.tapar(calle)
      // La ciudad solo se vuelve a colorear cuando cambia algún color.
      const nueva = c.materiales.map((m) => (m ? empaquetar(m) : '')).join() + a.tiempo + String(hayFocos(a)) + a.astro.cual + String(a.astro.avance < 0.5) + epoca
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
      const { cae } = CLIMA[a.tiempo]
      const lejos = mezclar(c.lluvia, c.cielo[1], 0.45)
      cortinas =
        cae === 'agua'
          ? [crearCortina(ancho, Math.round(ancho / 4), 3, 5, lejos), crearCortina(ancho, Math.round(ancho / 6), 5, 8, c.lluvia)]
          : cae === 'nieve'
            ? [crearCortina(ancho, Math.round(ancho / 3), 1, 5, mezclar(c.lluvia, c.nube[0], 0.5)), crearCortina(ancho, Math.round(ancho / 6), 2, 8, mezclar(c.lluvia, [255, 255, 255], 0.5))]
            : []
      nubes = crearNubes(ancho, c, a.tiempo)
      niebla = a.tiempo === 'niebla' ? crearNiebla(ancho, c.cielo[4]) : undefined
      rayos = a.tiempo === 'tormenta' ? [3, 8, 21].map((semilla) => crearRayo(semilla)) : []
    },

    actuar(enEscena) {
      numeros = enEscena.map((e) => numeros.find((n) => n.e === e) ?? { e, salida: ultimo, numero: e.sorpresa.montar(lugar(e, ultimo)) })
      for (const n of numeros) n.e.dura = n.numero.dura
    },

    pintar(ctx, tic) {
      ultimo = tic
      const c = colores
      const { cae, tapado, ventoso } = CLIMA[ambiente.tiempo]
      // Las nubes avanzan un píxel cada segundo o más; con lluvia van algo más deprisa.
      const antes = nieve
      nieve = siguienteNieve(nieve, nieveQueToca(ambiente.epoca, cae), tic, ambiente.deprisa)
      const renovar = pendiente || nieve !== antes || tic % (cae || ventoso ? 3 : 12) === 0
      if (renovar) componerFondo(tic)
      pendiente = false
      // Con buen tiempo, arriba casi nada se mueve: solo se entrega el mar.
      const arriba = Math.max(0, Math.min(vida.arriba(tic), temporada.arriba(), ...numeros.map((n) => n.e.sorpresa.arriba)))
      const desde = renovar || cae || rayos.length || (hayFocos(ambiente) && tic % 96 <= DESTELLO.length) ? 0 : Math.min(TECHO_DEL_MAR, arriba, sucio)
      sucio = arriba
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
      if (!tapado) estela(tic)
      const sombra = empaquetar(mezclar(c.mar[3], c.mar[2], 0.25))
      barcos.forEach((b, i) => {
        const w = b.dibujo.ancho
        const x = Math.round(dondeVa(b, tic)) - origen
        if (x < -w || x > ancho) return
        const vaiven = b.flotacion > ORILLA && Math.sin(tic * 0.09 + i * 2) > 0.3 ? 1 : 0
        const y = b.flotacion - b.dibujo.alto + vaiven
        // Sombra en el agua, a rayas que se mueven.
        if (b.flotacion > ORILLA)
          for (let k = 0; k < 5; k += 2) cuadro.raya(x + 3 + k + Math.round(Math.sin(tic * 0.15 + k)), b.flotacion + vaiven + k, w - 6 - k * 2, sombra)
        // El del horizonte pasa por detrás de la ciudad y de la Farola.
        if (b.flotacion > ORILLA) cuadro.poner(flota[i]!, x, y)
        else pincel.poner(flota[i]!, x, y, { detras: true })
      })
      playa.pintar(pincel, cuadro, tic)
      if (hayFocos(ambiente)) farola(tic)
      const actuan = (porLaCalle: boolean) => {
        for (const { e, numero } of numeros) {
          if (!!e.sorpresa.porLaCalle !== porLaCalle) continue
          const pintar = () => numero.pintar(porLaCalle ? pincelCalle : pincel, e.t)
          if (!e.medir) { pintar(); continue }
          // Lo que cambia al pintarlo es lo que se ve de él: ni lo que tapa la sierra ni lo que cae fuera.
          const [desde, hasta] = [e.medir[0] * ancho, e.medir[1] * ancho]
          antesDe ??= new Uint32Array(cuadro.datos.length)
          antesDe.set(cuadro.datos)
          pintar()
          let n = 0
          for (let i = desde; i < hasta; i++) if (cuadro.datos[i] !== antesDe[i]) n++
          e.aLaVista = n
        }
      }
      actuan(true)
      vida.pintar(pincel, tic)
      temporada.pintar(pincel, tic)
      actuan(false)
      relampago(tic)
      if (cae === 'nieve') {
        caer(cuadro, cortinas[0]!, Math.floor(tic / 2), 1)
        caer(cuadro, cortinas[1]!, tic, 1)
      } else if (cae) {
        caer(cuadro, cortinas[0]!, tic, 5)
        caer(cuadro, cortinas[1]!, tic, 9)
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

const NIEBLA = 58
/** Franjas de puntos, más espesas cerca del suelo, que encajan consigo mismas por los lados. */
function crearNiebla(ancho: number, color: Rgb): Capa {
  const vuelta = (2 * Math.PI) / ancho
  return crearCapa(ancho, 44, (x, y) => {
    const onda = Math.sin(x * vuelta * 3 + y * 0.35) * 0.5 + Math.sin(x * vuelta * 7 - y * 0.22 + 2) * 0.5
    const espesor = Math.sin((y / 44) * Math.PI) * (0.36 + 0.34 * onda)
    return espesor > umbral(x, y) ? color : null
  })
}

/** Un quiebro que baja de las nubes, con una rama. */
function crearRayo(semilla: number): Capa {
  const rnd = azar(semilla)
  const capa = new Capa(40, 72)
  const color = empaquetar([255, 250, 214])
  const bajar = (x: number, y: number, hasta: number, inclina: number, grueso: number) => {
    while (y < hasta) {
      const giro = Math.round((rnd() - 0.5 + inclina) * 5)
      const tramo = 3 + Math.floor(rnd() * 5)
      for (let k = 0; k < tramo && y < hasta; k++, y++) capa.raya(Math.round(x + (giro * k) / tramo), y, grueso, color)
      x += giro
    }
    return x
  }
  const x = bajar(16, 0, 34, 0.05, 2)
  bajar(x, 34, 58, 0.45, 1)
  bajar(x, 34, 72, -0.1, 1)
  return capa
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

const DELANTE = new Set<number>([M.tronco, M.copa, M.copaSombra, M.copaLuz, M.oro, M.oroSombra, M.oroLuz, M.cobre, M.jacaranda, M.jacarandaSombra, M.jacarandaLuz, M.brote, M.naranja, M.hierro, M.farola])
/** Del bajo de las casas para arriba nadie circula: solo cuentan las filas de la calle. */
function tapaCalle(ciudad: Rejilla, ancho: number, origen: number): Uint8Array<ArrayBuffer> {
  const tapa = new Uint8Array(ancho * ALTO)
  for (let y = 70; y < 97; y++)
    for (let x = 0; x < ancho; x++) {
      const c = ciudad.leer(x + origen, y)
      // Detrás de la Farola se acaba la calle: por ahí salen y entran.
      if ((y > 77 && DELANTE.has(c)) || x + origen > LINTERNA.x || (x + origen > LINTERNA.x - 15 && FAROLA.has(c))) tapa[y * ancho + x] = 1
    }
  return tapa
}

const FAROLA = new Set<number>([M.cal, M.calSombra, M.ventanaNunca, M.ventanaPronto, M.ventanaTarde])
const TEJADO = new Set<number>([M.teja, M.tejaSombra, M.cal, M.calSombra, M.crema, M.ocre, M.salmon])
/** La primera fila de casa en esa columna, sin contar las palmeras de delante. */
function tejadoEn(ciudad: Rejilla, x: number): number {
  for (let y = 58; y < 95; y++) if (TEJADO.has(ciudad.leer(x, y))) return y
  return 84
}

const GRUA = new Set<number>([M.grua, M.hierro, M.farola])
const ROCA = new Set<number>([M.roca, M.rocaLuz, M.rocaSombra])
const EDIFICIO = new Set<number>([...TEJADO, M.piedra, M.piedraSombra, M.piedraLuz, M.ladrillo, M.ladrilloSombra, M.ladrilloLuz, M.muroAlto, M.muroAltoSombra, M.muroAltoLuz])
/** Lo construido más alto de esa columna: la gente no trepa a los árboles, y El Boquerón tampoco. */
export function cimaEn(ciudad: Rejilla, x: number): Cima | null {
  for (let y = 10; y < 92; y++) {
    const c = ciudad.leer(x, y)
    // El hierro de una farola de la calle no aguanta a nadie: solo el de la Farola y las vigas de las grúas.
    if (EDIFICIO.has(c) || c === M.grua || (GRUA.has(c) && Math.abs(x - LINTERNA.x) < 8 && y > 43)) return { y, gancho: true }
    if (ROCA.has(c)) return { y, gancho: false }
  }
  return null
}

export const malaga: Escena = {
  id: 'malaga',
  nombre: 'Málaga',
  alto: ALTO,
  montar,
  esSecreto: (x, y, ancho) => Math.abs(x + origenVisible(ancho) - LINTERNA.x) <= 13 && y > LINTERNA.y - 10 && y < ORILLA,
  zonaSecreta(ancho) {
    const x = LINTERNA.x - origenVisible(ancho) - 13
    return x >= 0 && x + 26 <= ancho ? { x, y: LINTERNA.y - 10, ancho: 26, alto: ORILLA - LINTERNA.y + 10 } : null
  },
}
