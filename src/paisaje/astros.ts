/** Sol y luna calculados en local. Funciones puras: la fecha siempre entra como parámetro. */

export interface Lugar {
  latitud: number
  longitud: number
}

const RAD = Math.PI / 180
const DIA_MS = 86_400_000
/** Altura del centro del sol al salir o ponerse, con refracción y radio del disco. */
const ALTURA_HORIZONTE = -0.833
const MES_LUNAR_DIAS = 29.530588853
const LUNA_NUEVA_REFERENCIA = Date.UTC(2000, 0, 6, 18, 14)

/** Declinación (grados) y ecuación del tiempo (minutos), con las fórmulas de la NOAA. */
function posicionSolar(instante: number): { declinacion: number; ecuacion: number } {
  const siglos = (instante - Date.UTC(2000, 0, 1, 12)) / DIA_MS / 36525
  const longitudMedia = (280.46646 + siglos * (36000.76983 + siglos * 0.0003032)) % 360
  const anomalia = 357.52911 + siglos * (35999.05029 - 0.0001537 * siglos)
  const excentricidad = 0.016708634 - siglos * 0.000042037
  const centro =
    Math.sin(anomalia * RAD) * (1.914602 - siglos * 0.004817) +
    Math.sin(2 * anomalia * RAD) * 0.019993 +
    Math.sin(3 * anomalia * RAD) * 0.000289
  const nodo = (125.04 - 1934.136 * siglos) * RAD
  const aparente = (longitudMedia + centro - 0.00569 - 0.00478 * Math.sin(nodo)) * RAD
  const oblicuidad = (23.439291 - siglos * 0.0130042 + 0.00256 * Math.cos(nodo)) * RAD
  const y = Math.tan(oblicuidad / 2) ** 2
  const l = longitudMedia * RAD
  const m = anomalia * RAD
  const ecuacion =
    (4 *
      (y * Math.sin(2 * l) -
        2 * excentricidad * Math.sin(m) +
        4 * excentricidad * y * Math.sin(m) * Math.cos(2 * l) -
        0.5 * y * y * Math.sin(4 * l) -
        1.25 * excentricidad ** 2 * Math.sin(2 * m))) /
    RAD
  return { declinacion: Math.asin(Math.sin(oblicuidad) * Math.sin(aparente)) / RAD, ecuacion }
}

/** Altura del sol sobre el horizonte, en grados. */
export function alturaSol(fecha: Date, lugar: Lugar): number {
  const instante = fecha.getTime()
  const { declinacion, ecuacion } = posicionSolar(instante)
  const minutosUtc = (((instante % DIA_MS) + DIA_MS) % DIA_MS) / 60_000
  const angulo = ((minutosUtc + ecuacion + 4 * lugar.longitud) / 4 - 180) * RAD
  const lat = lugar.latitud * RAD
  const dec = declinacion * RAD
  return Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(angulo)) / RAD
}

export interface DiaSolar {
  amanecer: Date
  mediodia: Date
  puesta: Date
}

/** El día que va por el sol de ese lugar, contado desde 1970. No depende del reloj del ordenador: la ciudad puede estar lejos. */
export const diaDelSol = (fecha: Date, lugar: Lugar): number => Math.floor((fecha.getTime() / 60_000 + 4 * lugar.longitud) / 1440)

/** Amanecer, mediodía solar y puesta de ese día. Donde no sale el sol, los tres coinciden; donde no se pone, van 24 horas. */
export function diaSolar(dia: number, lugar: Lugar): DiaSolar {
  const base = dia * DIA_MS
  const evento = (lado: -1 | 0 | 1): Date => {
    let instante = base + DIA_MS / 2
    // Dos vueltas bastan para que la posición corresponda al instante del propio evento.
    for (let i = 0; i < 2; i++) {
      const { declinacion, ecuacion } = posicionSolar(instante)
      const lat = lugar.latitud * RAD
      const dec = declinacion * RAD
      const coseno = Math.sin(ALTURA_HORIZONTE * RAD) / (Math.cos(lat) * Math.cos(dec)) - Math.tan(lat) * Math.tan(dec)
      const angulo = Math.acos(Math.min(1, Math.max(-1, coseno))) / RAD
      instante = base + (720 - 4 * (lugar.longitud - lado * angulo) - ecuacion) * 60_000
    }
    return new Date(instante)
  }
  return { amanecer: evento(-1), mediodia: evento(0), puesta: evento(1) }
}

export interface Astro {
  cual: 'sol' | 'luna'
  /** 0 al salir, 1 al ponerse. */
  avance: number
}

/** Qué astro cruza el cielo. La luna va de la puesta al amanecer para que siempre se vea de noche. */
export function astroVisible(fecha: Date, lugar: Lugar): Astro {
  const t = fecha.getTime()
  const dia = diaDelSol(fecha, lugar)
  const hoy = diaSolar(dia, lugar)
  const sale = hoy.amanecer.getTime()
  const pone = hoy.puesta.getTime()
  if (t >= sale && t < pone) return { cual: 'sol', avance: (t - sale) / (pone - sale) }
  const inicio = t < sale ? diaSolar(dia - 1, lugar).puesta.getTime() : pone
  const fin = t < sale ? sale : diaSolar(dia + 1, lugar).amanecer.getTime()
  // Con sol de medianoche, entre una puesta y el amanecer siguiente solo quedan unos segundos, o menos.
  return fin - inicio < 60_000 ? { cual: 'sol', avance: t < sale ? 0 : 1 } : { cual: 'luna', avance: Math.min(1, Math.max(0, (t - inicio) / (fin - inicio))) }
}

/** Fase lunar media: 0 nueva, 0,25 creciente, 0,5 llena, 0,75 menguante. Error de menos de un día. */
export function faseLunar(fecha: Date): number {
  const meses = (fecha.getTime() - LUNA_NUEVA_REFERENCIA) / DIA_MS / MES_LUNAR_DIAS
  return meses - Math.floor(meses)
}

/**
 * Si se ve encendido un punto del disco lunar, con `dx` y `dy` desde su centro. Como en el
 * hemisferio norte: la creciente se ilumina por la derecha y la menguante, por la izquierda.
 */
export function lunaIluminada(dx: number, dy: number, radio: number, fase: number): boolean {
  const borde = Math.sqrt(Math.max(0, radio * radio - dy * dy))
  const terminador = Math.cos(2 * Math.PI * fase) * borde
  return fase < 0.5 ? dx > terminador : dx < -terminador
}

/** En el sur la luna se ve del revés: es la misma cuenta con la fase contada hacia atrás. */
export const faseVista = (fase: number, lugar: Lugar): number => (lugar.latitud < 0 ? 1 - fase : fase)

/** Parte del disco que se ve encendida: 0 en luna nueva, 1 en llena. */
export const fraccionIluminada = (fase: number): number => (1 - Math.cos(2 * Math.PI * fase)) / 2
