import type { Ambiente } from '../escena'
import { dorado } from '../luz'
import { mezclar, umbral, type Rejilla, type Rgb } from '../rejilla'
import { aPlenoSol, CLIMA, M, type Colores } from './paleta'

const conjunto = (...i: number[]) => new Set(i)
const PIEDRA = conjunto(M.piedra, M.piedraSombra, M.piedraLuz, M.piedraHonda)
const LADRILLO = conjunto(M.ladrillo, M.ladrilloSombra, M.ladrilloLuz)
const CASTILLO = conjunto(M.muroAlto, M.muroAltoSombra, M.muroAltoLuz)
const FONDO = conjunto(0, M.sierra, M.sierraLejos, M.sierraSombra, M.lejosClaro, M.lejosOscuro)
const SIN_SOL = conjunto(...FONDO, M.farola, M.ventanaPronto, M.ventanaTarde, M.foco, M.muelleSombra, M.puerta, M.hierro, M.baliza)
const ORO: Rgb = [255, 196, 104]
const FOCO: Rgb = [1.06, 0.82, 0.52]

/** Los focos se encienden al anochecer. */
export const hayFocos = (a: Ambiente): boolean => a.alturaSol < -3

/** Fuerza del foco según lo lejos que quede del suelo, de 0 a 1. */
function foco(indice: number, x: number, y: number): number {
  // Muros encalados del palacio de la Alcazaba.
  if (indice === M.cal || indice === M.calSombra) return x > 505 && x < 545 && y < 68 ? 0.6 : 0
  if (PIEDRA.has(indice)) return 0.96 - ((95 - y) / 70) * 0.5
  if (LADRILLO.has(indice)) return 0.9 - ((95 - y) / 50) * 0.45
  if (CASTILLO.has(indice)) return 0.42
  return 0
}

/**
 * Color final de un píxel de la ciudad. Sobre la paleta general añade dos luces con dirección:
 * los focos que suben desde el suelo de noche y el sol rasante del amanecer y el atardecer.
 */
export function crearIluminacion(ciudad: Rejilla, a: Ambiente, c: Colores) {
  const deNoche = hayFocos(a)
  const calor = CLIMA[a.tiempo].tapado ? 0 : dorado(a.luz)
  // Sale por la izquierda y se pone por la derecha.
  const lado = a.astro.avance < 0.5 ? -1 : 1
  return (x: number, y: number): Rgb | null => {
    const indice = ciudad.leer(x, y)
    const color = c.materiales[indice]
    if (!color) return null
    if (deNoche) {
      const fuerza = foco(indice, x, y)
      if (fuerza === 0) return color
      // Cinco escalones tramados: la luz se apaga hacia arriba sin degradado.
      const escalon = Math.min(1, Math.floor(fuerza * 5 + umbral(x, y)) / 5)
      const dia = aPlenoSol(indice)
      return mezclar(color, [Math.min(255, dia[0] * FOCO[0]), dia[1] * FOCO[1], dia[2] * FOCO[2]], escalon)
    }
    if (calor === 0) return color
    if (indice === M.cruz) return mezclar(color, ORO, 0.95 * calor)
    // Cristales que devuelven el sol.
    if (indice === M.ventanaNunca) return (x * 7 + y * 13) % 5 < 2 ? mezclar(color, ORO, calor) : color
    if (SIN_SOL.has(indice)) return color
    // Canto que mira al sol, y un baño más suave en lo alto, donde llega la luz rasante.
    if (FONDO.has(ciudad.leer(x + lado, y)) || FONDO.has(ciudad.leer(x + lado * 2, y))) return mezclar(color, ORO, 0.68 * calor)
    if (FONDO.has(ciudad.leer(x, y - 1))) return mezclar(color, ORO, 0.4 * calor)
    const altura = (92 - y) / 45 + (umbral(x, y) - 0.5) * 0.35
    return altura > 0.35 ? mezclar(color, ORO, (altura > 0.75 ? 0.3 : 0.2) * calor) : mezclar(color, ORO, 0.08 * calor)
  }
}
