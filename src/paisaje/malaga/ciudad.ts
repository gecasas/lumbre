import { azar, Rejilla } from '../rejilla'
import { M } from './paleta'

/** Medidas del mundo. La ventana enseña un trozo centrado en FOCO. */
export const MUNDO = 960
export const FOCO = 512
export const ALTO = 132
/** Fila donde el muelle toca el agua. */
export const ORILLA = 98
/** Fila donde empieza el mar abierto, fuera del muelle. */
export const HORIZONTE = 93
const FIN_MUELLE = 742

const monte = (x: number) =>
  98 - 51 * Math.exp(-(((x - 606) / 50) ** 2)) - 25 * Math.exp(-(((x - 534) / 36) ** 2)) - 1.2 * Math.sin(x / 5)

function sierras(r: Rejilla) {
  const caida = (x: number) => Math.max(0, x - 700) * 0.07
  r.relieve(0, MUNDO, ORILLA, (x) => 66 + 6 * Math.sin(x / 47) + 4 * Math.sin(x / 19 + 1) + caida(x), M.sierraLejos)
  const cerca = (x: number) => 78 + 5 * Math.sin(x / 38 + 2) + 2 * Math.sin(x / 11) + caida(x) * 0.8
  r.relieve(0, MUNDO, ORILLA, cerca, M.sierra)
  for (let x = 0; x < MUNDO; x++) if (cerca(x + 3) > cerca(x)) for (let y = Math.round(cerca(x)) + 1; y < ORILLA; y++) if ((x + y) % 5 < 2) r.punto(x, y, M.sierraSombra)
}

const FACHADAS = [M.cal, M.crema, M.ocre, M.salmon, M.cal, M.crema]

function casa(r: Rejilla, rnd: () => number, x: number, base: number, w: number, h: number, lejos: boolean) {
  const fachada = lejos ? (rnd() < 0.6 ? M.lejosClaro : M.lejosOscuro) : FACHADAS[Math.floor(rnd() * FACHADAS.length)]!
  const y = base - h
  r.caja(x, y, w, h, fachada)
  if (lejos) {
    for (let j = y + 2; j < base - 1; j += 3)
      for (let i = x + 1; i < x + w - 1; i += 2) if (rnd() < 0.55) r.punto(i, j, rnd() < 0.3 ? M.ventanaPronto : M.lejosOscuro)
    return
  }
  r.caja(x, y, 1, h, M.calSombra)
  if (rnd() < 0.7) {
    r.caja(x - 1, y - 1, w + 1, 2, M.teja)
    r.caja(x, y - 2, w - 2, 1, M.teja)
    r.caja(x - 1, y, w + 1, 1, M.tejaSombra)
  } else {
    r.caja(x, y - 1, w, 1, M.calSombra)
    r.caja(x + 2, y - 3, 3, 2, M.calSombra)
  }
  for (let j = y + 3; j < base - 3; j += 5)
    for (let i = x + 2; i < x + w - 2; i += 4) {
      const q = rnd()
      r.caja(i, j, 2, 3, q < 0.35 ? M.ventanaPronto : q < 0.65 ? M.ventanaTarde : M.ventanaNunca)
    }
}

function barrio(r: Rejilla, rnd: () => number, desde: number, hasta: number, base: number, alto: readonly [number, number], lejos: boolean) {
  for (let x = desde; x < hasta; ) {
    const w = lejos ? 6 + Math.floor(rnd() * 8) : 11 + Math.floor(rnd() * 9)
    casa(r, rnd, x, base, w, Math.round(alto[0] + rnd() * (alto[1] - alto[0])), lejos)
    x += w + (rnd() < 0.15 ? 2 : 0)
  }
}

function gibralfaro(r: Rejilla, rnd: () => number) {
  r.relieve(470, 716, ORILLA, monte, M.pinar)
  for (let i = 0; i < 620; i++) {
    const x = 474 + rnd() * 236
    const y = monte(x) + 1 + rnd() * (ORILLA - monte(x))
    // Copas sueltas: sombra abajo a la izquierda y luz arriba.
    const c = rnd()
    r.caja(x, y, 3, 1, M.pinarSombra)
    if (c < 0.6) r.caja(x, y - 1, 2, 1, c < 0.3 ? M.pinarLuz : M.pinarSombra)
  }
  // Castillo: la muralla sigue la cresta.
  for (let x = 568; x < 646; x++) {
    const y = Math.round(monte(x))
    r.caja(x, y - 4, 1, 7, x % 9 === 0 ? M.ladrilloSombra : M.ladrillo)
    if (x % 3) r.punto(x, y - 5, M.ladrilloLuz)
    r.punto(x, y + 3, M.ladrilloSombra)
  }
  for (const x of [568, 584, 601, 618, 634]) torre(r, x, Math.round(monte(x + 3)) - 9, 7, 12)
  // Coracha: el pasillo amurallado que baja hacia la Alcazaba.
  let previo = Math.round(monte(568))
  for (let x = 567; x > 545; x--) {
    const y = Math.max(previo, Math.round(monte(x)) + (Math.floor(x / 4) % 2))
    r.caja(x, y - 2, 1, 4, M.ladrillo)
    r.punto(x, y - 3, x % 3 ? M.ladrilloLuz : M.pinarSombra)
    r.punto(x, y + 2, M.ladrilloSombra)
    previo = y
  }
}

function torre(r: Rejilla, x: number, y: number, w: number, h: number) {
  r.caja(x, y, w, h, M.ladrillo)
  r.caja(x, y, 2, h, M.ladrilloSombra)
  r.caja(x + w - 1, y, 1, h, M.ladrilloLuz)
  for (let i = 0; i < w; i += 2) r.punto(x + i, y - 1, M.ladrilloLuz)
  r.caja(x + Math.floor(w / 2), y + 3, 1, 2, M.piedraHonda)
}

function muralla(r: Rejilla, x0: number, x1: number, y: number, h: number) {
  r.caja(x0, y, x1 - x0, h, M.ladrillo)
  for (let x = x0; x < x1; x++) {
    if (x % 3) r.punto(x, y - 1, M.ladrilloLuz)
    r.punto(x, y + h - 1, M.ladrilloSombra)
    for (let j = 2; j < h - 1; j += 2) if ((x + j * 3) % 7 === 0) r.punto(x, y + j, M.ladrilloSombra)
  }
}

function alcazaba(r: Rejilla) {
  // Tres recintos escalonados, del palacio de arriba a la entrada.
  muralla(r, 512, 556, 69, 8)
  r.caja(520, 62, 24, 7, M.cal)
  r.caja(519, 60, 26, 2, M.teja)
  r.caja(521, 59, 22, 1, M.teja)
  for (let x = 523; x < 542; x += 4) r.caja(x, 65, 2, 4, M.foco)
  torre(r, 545, 57, 10, 20)
  torre(r, 510, 63, 8, 14)
  muralla(r, 498, 566, 78, 8)
  for (const x of [498, 521, 536, 558]) torre(r, x, 74, 8, 13)
  muralla(r, 486, 574, 88, 9)
  for (const x of [486, 506, 528, 550, 567]) torre(r, x, 84, 8, 14)
  r.caja(516, 91, 4, 6, M.piedraHonda)
  r.punto(517, 90, M.piedraHonda)
  r.punto(518, 90, M.piedraHonda)
  // Vegetación que asoma entre los muros.
  for (const [x, y] of [[494, 86], [515, 86], [531, 87], [546, 86], [556, 76], [508, 77], [530, 77]] as const) {
    r.elipse(x, y, 3, 2, M.pinarSombra)
    r.caja(x - 1, y - 2, 3, 1, M.pinarLuz)
  }
}

function catedral(r: Rejilla) {
  const x = 374
  const cuerpo = (cx: number, y: number, w: number, h: number) => {
    r.caja(cx, y, w, h, M.piedra)
    r.caja(cx, y, 3, h, M.piedraSombra)
    r.caja(cx + w - 2, y, 2, h, M.piedraLuz)
  }
  const cornisa = (cx: number, y: number, w: number) => {
    r.caja(cx, y, w, 1, M.piedraLuz)
    r.caja(cx, y + 1, w, 1, M.piedraHonda)
  }
  const arco = (cx: number, y: number, w: number, h: number, c: number = M.piedraHonda) => {
    r.caja(cx, y + 1, w, h - 1, c)
    r.caja(cx + 1, y, w - 2, 1, c)
  }
  // Nave y cabecera, a la derecha de la fachada.
  cuerpo(x + 48, 70, 46, 28)
  cornisa(x + 47, 69, 48)
  for (let i = 0; i < 5; i++) {
    const c = x + 52 + i * 9
    r.caja(c - 3, 66, 2, 32, M.piedraSombra)
    r.caja(c - 3, 63, 2, 3, M.piedraLuz)
    arco(c + 1, 73, 4, 9, M.foco)
    arco(c + 1, 86, 4, 7)
    r.elipse(c + 2, 68, 3, 3, M.piedraLuz)
    r.caja(c - 1, 69, 7, 1, M.piedraSombra)
  }
  r.elipse(x + 94, 90, 9, 14, M.piedra)
  r.caja(x + 85, 98, 20, 8, 0)
  for (const c of [x + 93, x + 98]) arco(c, 82, 3, 8, M.foco)
  // Cuerpo central con las tres portadas.
  cuerpo(x + 18, 62, 16, 36)
  cornisa(x + 17, 62, 18)
  r.elipse(x + 26, 70, 3, 3, M.piedraHonda)
  r.elipse(x + 26, 70, 2, 2, M.foco)
  cornisa(x + 18, 78, 16)
  arco(x + 22, 83, 8, 15)
  for (const c of [x + 21, x + 31]) r.caja(c, 65, 1, 13, M.piedraLuz)
  // Torre sur, inacabada: la Manquita.
  cuerpo(x + 33, 62, 18, 36)
  cornisa(x + 32, 61, 20)
  cornisa(x + 32, 79, 20)
  arco(x + 38, 66, 8, 11)
  arco(x + 38, 83, 8, 13)
  for (const c of [x + 34, x + 38, x + 45, x + 48]) r.caja(c, 58, 2, 3, M.piedraSombra)
  // Torre norte, completa.
  cuerpo(x, 61, 19, 37)
  cornisa(x - 1, 79, 21)
  cornisa(x - 1, 60, 21)
  arco(x + 5, 65, 9, 12)
  arco(x + 5, 83, 9, 13)
  cuerpo(x + 1, 44, 17, 16)
  cornisa(x, 43, 19)
  arco(x + 6, 47, 7, 11, M.foco)
  r.caja(x + 3, 46, 1, 13, M.piedraLuz)
  cuerpo(x + 3, 34, 13, 9)
  cornisa(x + 2, 33, 15)
  arco(x + 7, 36, 5, 7, M.foco)
  cuerpo(x + 5, 28, 9, 5)
  r.elipse(x + 9, 28, 4, 4, M.piedraSombra)
  r.caja(x + 9, 19, 1, 6, M.hierro)
  r.caja(x + 8, 20, 3, 1, M.hierro)
}

function palmera(r: Rejilla, x: number, base: number, h: number) {
  for (let i = 0; i < h; i++) r.punto(x + (i > h / 2 ? 1 : 0), base - i, M.tronco)
  const cx = x + 1
  const cy = base - h
  for (const [dx, dy] of [[-5, 2], [-5, -1], [-3, -3], [0, -4], [3, -3], [5, -1], [5, 2]] as const) {
    r.linea(cx, cy, cx + dx, cy + dy, dy < 0 ? M.pinarLuz : M.pinar)
    r.punto(cx + dx, cy + dy + 1, M.pinarSombra)
  }
}

function puerto(r: Rejilla, rnd: () => number) {
  // Alameda del parque, delante de la ciudad.
  for (let x = 330; x < 676; x += 5) {
    const h = 3 + rnd() * 3
    r.elipse(x, 95, 4, h, M.pinarSombra)
    r.elipse(x + 1, 94 - h / 3, 2, h / 2, M.pinar)
    if (rnd() < 0.6) r.punto(x + 1, 93 - h / 2, M.pinarLuz)
  }
  r.caja(0, 96, FIN_MUELLE, 2, M.muelle)
  r.caja(0, 97, FIN_MUELLE, 3, M.muelleSombra)
  for (let x = 4; x < FIN_MUELLE; x += 12) r.punto(x, 98, M.hierro)
  for (let x = 338; x < 670; x += 21) palmera(r, x + Math.floor(rnd() * 5), 95, 10 + Math.floor(rnd() * 5))
  for (let x = 346; x < 740; x += 28) {
    r.caja(x, 90, 1, 6, M.hierro)
    r.caja(x - 1, 89, 3, 1, M.farola)
  }
  // Grúas del muelle de carga.
  for (const x of [196, 238]) {
    r.caja(x, 62, 2, 34, M.grua)
    r.caja(x + 12, 62, 2, 34, M.grua)
    r.linea(x + 1, 94, x + 12, 76, M.grua)
    r.caja(x - 20, 60, 46, 2, M.grua)
    r.caja(x + 4, 50, 2, 10, M.grua)
    r.linea(x + 4, 50, x - 18, 60, M.hierro)
    r.linea(x + 5, 50, x + 24, 60, M.hierro)
    r.caja(x + 5, 62, 6, 4, M.calSombra)
    r.caja(x - 12, 62, 1, 12, M.hierro)
    r.caja(x + 1, 59, 2, 1, M.farola)
  }
  const cajas = [M.salmon, M.azulejo, M.ocre, M.teja]
  for (let x = 176; x < 300; x += 9) for (let j = 0; j < 1 + Math.floor(rnd() * 3); j++) {
    r.caja(x, 92 - j * 4, 8, 4, cajas[Math.floor(rnd() * 4)]!)
    r.caja(x, 95 - j * 4, 8, 1, M.muelleSombra)
  }
}

function farola(r: Rejilla) {
  const x = 690
  r.caja(x - 12, 88, 25, 8, M.cal)
  r.caja(x - 12, 88, 3, 8, M.calSombra)
  r.caja(x - 13, 87, 27, 1, M.calSombra)
  for (let i = x - 8; i < x + 11; i += 5) r.caja(i, 90, 2, 3, M.ventanaPronto)
  r.caja(x - 7, 80, 15, 7, M.cal)
  r.caja(x - 7, 80, 2, 7, M.calSombra)
  r.caja(x - 8, 79, 17, 1, M.calSombra)
  for (let y = 54; y < 79; y++) {
    const w = 3 + Math.floor((y - 54) / 10)
    r.caja(x - w, y, w * 2 + 1, 1, M.cal)
    r.caja(x - w, y, 2, 1, M.calSombra)
  }
  r.caja(x - 3, 66, 7, 1, M.calSombra)
  r.caja(x, 70, 1, 3, M.ventanaPronto)
  r.caja(x, 59, 1, 3, M.ventanaPronto)
  r.caja(x - 5, 53, 11, 1, M.hierro)
  r.caja(x - 5, 51, 1, 2, M.hierro)
  r.caja(x + 5, 51, 1, 2, M.hierro)
  r.caja(x - 2, 47, 5, 6, M.farola)
  r.caja(x - 3, 46, 7, 1, M.hierro)
  r.caja(x - 2, 45, 5, 1, M.hierro)
  r.caja(x - 1, 44, 3, 1, M.hierro)
  r.caja(x, 41, 1, 3, M.hierro)
}

export function dibujarCiudad(): Rejilla {
  const r = new Rejilla(MUNDO, ORILLA + 2)
  const rnd = azar(1887)
  sierras(r)
  barrio(r, rnd, 0, 500, 92, [12, 24], true)
  gibralfaro(r, rnd)
  barrio(r, rnd, 0, 372, 96, [14, 25], false)
  barrio(r, rnd, 452, 486, 96, [11, 17], false)
  barrio(r, rnd, 576, 676, 96, [12, 21], false)
  barrio(r, rnd, 706, 738, 96, [8, 13], false)
  alcazaba(r)
  catedral(r)
  puerto(r, rnd)
  farola(r)
  // Al este del muelle, mar abierto: la costa del fondo acaba en el horizonte.
  r.caja(FIN_MUELLE, HORIZONTE, MUNDO - FIN_MUELLE, r.alto - HORIZONTE, 0)
  return r
}
