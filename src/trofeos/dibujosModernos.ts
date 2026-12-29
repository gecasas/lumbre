/**
 * Los mismos cinco trofeos sin píxeles, sobre 48×48 y dibujados aparte para cada estilo.
 *  - Limpio: línea fina y una sola mancha de color.
 *  - Editorial: grabado de imprenta, tinta gruesa y rayado fino en la sombra.
 *  - Táctil: piezas macizas y redondas, con su canto.
 */
import type { IdEstilo } from '../tema/estilo'
import type { Rareza } from './rareza'

/** Con `w`, un trazo; sin él, relleno. `fino`: solo en grande, que en pequeño estorba. */
export interface Trazo { d: string; c: string; w?: number; fino?: true }
type Juego = Record<Rareza, readonly Trazo[]>

const T = (d: string, c: string, w?: number): Trazo => ({ d, c, ...(w && { w }) })
const F = (d: string, c: string, w?: number): Trazo => ({ ...T(d, c, w), fino: true })
const redondo = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`
const estrella = (x: number, y: number, r: number, dentro = 0.45) => `M${Array.from({ length: 10 }, (_, i) => { const [d, a] = [i % 2 ? r * dentro : r, (i * Math.PI) / 5]; return `${(x + d * Math.sin(a)).toFixed(1)} ${(y - d * Math.cos(a)).toFixed(1)}` }).join('L')}z`
const barra = (x: number, y: number, ancho: number, alto: number, r = 0) => `M${x + r} ${y}h${ancho - 2 * r}${r ? `a${r} ${r} 0 0 1 ${r} ${r}` : ''}v${alto - 2 * r}${r ? `a${r} ${r} 0 0 1 ${-r} ${r}` : ''}h${-(ancho - 2 * r)}${r ? `a${r} ${r} 0 0 1 ${-r} ${-r}` : ''}v${-(alto - 2 * r)}${r ? `a${r} ${r} 0 0 1 ${r} ${-r}` : ''}z`
/** Lo de un lado y su reflejo: `x` va desde el centro. */
const ambos = (trazo: (x: (n: number) => number) => string) => trazo((n) => 24 - n) + trazo((n) => 24 + n)
/** Hojas de laurel sobre un arco. */
const laurel = (cy: number, rx: number, ry: number, largo: number, gordo: number, n = 6) => ambos((x) => Array.from({ length: n }, (_, i) => {
  const a = 0.35 + (i / (n - 1)) * 1.6
  const [px, py] = [Math.sin(a) * rx, cy + Math.cos(a) * ry]
  const [gx, gy] = [Math.cos(a) * 0.35 + Math.sin(a) * 0.3, -Math.sin(a)]
  const m = Math.hypot(gx, gy)
  const [ux, uy] = [(gx / m) * largo, (gy / m) * largo]
  const [nx, ny] = [(-uy / largo) * gordo, (ux / largo) * gordo]
  const q = (a1: number, b1: number) => `${x(a1).toFixed(1)} ${b1.toFixed(1)}`
  return `M${q(px, py)}Q${q(px + ux / 2 + nx, py + uy / 2 + ny)} ${q(px + ux, py + uy)}Q${q(px + ux / 2 - nx, py + uy / 2 - ny)} ${q(px, py)}z`
}).join(''))
const ala = (x: (n: number) => number, plumas: number, fuera: number, y0: number, paso: number) => Array.from({ length: plumas }, (_, k) => {
  const [px, py] = [fuera - k * 2.6, y0 + k * paso]
  return `M${x(7)} ${17 + k * 2.1}Q${x(px * 0.72)} ${py + 3.4} ${x(px)} ${py}Q${x(px * 0.86)} ${py + 5.6} ${x(7)} ${20.4 + k * 2.1}z`
}).join('')

const TINTA = 'tinta'
const limpio: Juego = {
  bronce: [
    T('M15 11h18v6a9 9 0 0 1-18 0z', 'medio'),
    T('M15 11h18v6a9 9 0 0 1-18 0zM24 26v9M17.5 36.5h13', TINTA, 1.8),
  ],
  plata: [
    T('M14.5 8h19v8a9.5 9.5 0 0 1-19 0z', 'medio'),
    T('M14.5 8h19v8a9.5 9.5 0 0 1-19 0zM14.5 11H8.6v2.6a6.4 6.4 0 0 0 6.6 6.4M33.5 11h5.9v2.6a6.4 6.4 0 0 1-6.6 6.4M24 25.5v8M17 34h14v5H17z', TINTA, 1.8),
    F('M18.5 12v4.5a5.5 5.5 0 0 0 2 4.2', 'brillo', 1.6),
  ],
  oro: [
    T('M13.5 14h21v6.5a10.5 10.5 0 0 1-21 0z', 'medio'), T(estrella(24, 6.8, 5.6), 'medio'),
    T('M13.5 14h21v6.5a10.5 10.5 0 0 1-21 0zM13.5 16.5C7 13.5 4.5 18 7.5 22c2 2.6 5 3 7.5 3M34.5 16.5c6.5-3 9 1.5 6 5.5-2 2.6-5 3-7.5 3M24 31v4M16.5 35h15v4.5h-15zM12.5 39.5h23V44h-23z' + estrella(24, 6.8, 5.6), TINTA, 1.7),
    F(estrella(24, 21.5, 5), TINTA, 1.3), F('M21 41.8h6', TINTA, 1.3),
  ],
  diamante: [
    T('M16.5 5h15l6 7.5L24 28 10.5 12.5z', 'medio'), T('M16.5 5L19 12.5h-8.5zM19 12.5L24 28 10.5 12.5z', 'luz'),
    T('M16.5 5h15l6 7.5L24 28 10.5 12.5zM10.5 12.5h27', TINTA, 1.7), F('M16.5 5l3 7.5L24 28l4.5-15.5 3-7.5M19.5 12.5L24 5l4.5 7.5', TINTA, 1.1),
    T('M24 28v7M17 24.5c1 3 3.5 5 7 5s6-2 7-5M15.5 35h17v4.5h-17zM12 39.5h24V44H12z', TINTA, 1.7),
    T(laurel(19, 18.5, 18, 6, 2.2), 'hoja'),
    F('M41 2.5v4M39 4.5h4M6.5 1.5v3M5 3h3', TINTA, 1.2),
  ],
  rubi: [
    T(ambos((x) => ala(x, 4, 22, 6, 4.3)), 'base-medio'), T(ambos((x) => ala(x, 4, 22, 6, 4.3)), TINTA, 1.2),
    T('M18.5 13.5h11l4 5L24 31.5 14.5 18.5z', 'medio'), T('M18.5 13.5l2 5h-6zM20.5 18.5L24 31.5l-9.5-13z', 'luz'),
    T('M18.5 13.5h11l4 5L24 31.5 14.5 18.5zM14.5 18.5h19', TINTA, 1.6), F('M18.5 13.5l2.2 5L24 31.5l3.3-13 2.2-5', TINTA, 1),
    T('M16.5 10.5L15.5 4l4.3 3L24 1.5 28.2 7l4.3-3-1 6.5z', 'base-medio'), T('M16.5 10.5L15.5 4l4.3 3L24 1.5 28.2 7l4.3-3-1 6.5z', TINTA, 1.6),
    T('M24 31.5v4.5M18.5 28.5c.8 2.6 2.8 4 5.5 4s4.7-1.4 5.5-4M15 36h18v4H15zM10.5 40h27v5h-27z', TINTA, 1.7),
    F(redondo(17, 42.5, 1.2) + redondo(24, 42.5, 1.2) + redondo(31, 42.5, 1.2), 'medio'),
  ],
}

/** El rayado de la sombra, siempre en el lado derecho. */
const rayado = (x0: number, x1: (y: number) => number, y0: number, y1: number, paso = 2) => { let d = ''; for (let y = y0; y <= y1; y += paso) d += `M${x0} ${y}H${x1(y).toFixed(1)}`; return d }
const copa = (medio: number, y0: number, alto: number) => (y: number) => 24 + medio * Math.sqrt(Math.max(0, 1 - (Math.max(0, y - y0 - alto * 0.35) / (alto * 0.65)) ** 2)) - 1
const editorial: Juego = {
  bronce: [
    T('M14 10h20c0 9-3 15.5-10 15.5S14 19 14 10z', 'medio'),
    F(rayado(25.5, copa(9.5, 10, 15.5), 12.5, 23), TINTA, 0.8),
    T('M12.5 8.5h23v2.6h-23zM22.8 25h2.4l.8 9h-4zM16 35c2-1.5 5-2 8-2s6 .5 8 2v3H16z', TINTA),
    T('M14 10c0 9 3 15.5 10 15.5S34 19 34 10', TINTA, 1.2),
  ],
  plata: [
    T('M13.5 8h21c0 10-3 17-10.5 17S13.5 18 13.5 8z', 'medio'),
    F(rayado(25.5, copa(10, 8, 17), 15, 23), TINTA, 0.8), F('M14 12.5h20', TINTA, 0.7),
    T('M12 6h24v2.8H12zM22.6 24.5h2.8l.4 3.3 2 1.4-2 1.4 1 3.4h-5.6l1-3.4-2-1.4 2-1.4zM16.5 34h15v2.4h-15zM14 37.5h20V43H14z', TINTA),
    T('M13.5 8c0 10 3 17 10.5 17s10.5-7 10.5-17', TINTA, 1.2),
    T('M13.6 10.5C7 8 5.5 13 8 16.5c1.8 2.6 5 3 7 2.6M34.4 10.5c6.6-2.5 8.1 2.5 5.6 6-1.8 2.6-5 3-7 2.6', TINTA, 1.9),
  ],
  oro: [
    T('M12.5 14h23c0 10-3.5 17-11.5 17s-11.5-7-11.5-17z', 'medio'),
    F(rayado(29.5, copa(11, 14, 17), 16.5, 28.5), TINTA, 0.8),
    T(estrella(24, 6.4, 6.2, 0.4) + estrella(24, 20.5, 5, 0.4), TINTA), F(estrella(24, 20.5, 2.4, 0.4), 'luz'),
    T('M11 12.2h26v2.6H11zM22.6 30.5h2.8l1.6 3.3h-6zM17 34h14v2H17zM15 36.8h18v3H15zM11.5 40.8h25V46h-25z', TINTA), F('M19 43.3h10', 'luz', 1.2),
    T('M12.5 14c0 10 3.5 17 11.5 17s11.5-7 11.5-17', TINTA, 1.2),
    T('M12.7 17C5 13.5 2.5 19 5.5 23c2.2 3 6 3.4 9 2.6M8.5 19.5a1.5 1.5 0 1 0 1.5-1.5M35.3 17c7.7-3.5 10.2 2 7.2 6-2.2 3-6 3.4-9 2.6M39.5 19.5A1.5 1.5 0 1 1 38 18', TINTA, 1.7),
  ],
  diamante: [
    T('M16 4h16l6.5 8L24 28.5 9.5 12z', 'medio'), T('M9.5 12L16 4l3 8zM19 12h10l-5 16.5z', 'luz'),
    F('M29.5 14h7M29 16h5.9M28.3 18h4.8M27.7 20h3.7M27 22h2.7M26.4 24h1.5M33 5.5l3.5 5M31.7 7l2.7 4', TINTA, 0.8),
    T('M16 4h16l6.5 8L24 28.5 9.5 12z', TINTA, 2), T('M9.5 12h29', TINTA, 1.2), F('M16 4l3 8 5 16.5L29 12l3-8M19 12l5-8 5 8', TINTA, 0.9),
    T('M16.5 23l1.6-1.4 5 6.4h1.8l5-6.4 1.6 1.4-5.3 7 1.3 4h-7l1.3-4zM16 34.8h16v2.2H16zM14 38h20v2.8H14zM11 41.8h26V46H11z', TINTA),
    T(laurel(20, 19, 18.5, 7, 2.4, 7), 'hoja'), F(laurel(20, 19, 18.5, 7, 0.2, 7), TINTA, 0.7),
    F('M42 1v7M38.5 4.5h7M5 2v5M2.5 4.5h5', TINTA, 0.9),
  ],
  rubi: [
    T(ambos((x) => ala(x, 5, 23, 4, 4)), 'base-medio'), T(ambos((x) => ala(x, 5, 23, 4, 4)), TINTA, 0.9), F(ambos((x) => Array.from({ length: 5 }, (_, k) => `M${x(8)} ${18.5 + k * 2.1}L${x((23 - k * 2.6) * 0.85)} ${7 + k * 4}`).join('')), TINTA, 0.6),
    T('M18 13h12l4.5 5.5L24 32 13.5 18.5z', 'medio'), T('M13.5 18.5L18 13l2.2 5.5zM20.2 18.5h7.6L24 32z', 'luz'),
    F('M28.5 20.5h3.8M28 22.5h2.7M27.4 24.5h1.8M26.8 26.5h.9', TINTA, 0.8),
    T('M18 13h12l4.5 5.5L24 32 13.5 18.5z', TINTA, 1.9), T('M13.5 18.5h21', TINTA, 1.1), F('M18 13l2.2 5.5L24 32l3.8-13.5L30 13', TINTA, 0.9),
    T('M16 10.8L14.5 3.5l5 3.6L24 .8l4.5 6.3 5-3.6-1.5 7.3z', 'base-medio'), T('M16 10.8L14.5 3.5l5 3.6L24 .8l4.5 6.3 5-3.6-1.5 7.3z', TINTA, 1.2), T('M15.8 9.3h16.4v2.2H15.8z', TINTA),
    T('M18 29.5l1.4-1.3 3.7 3.8h1.8l3.7-3.8 1.4 1.3-4 4 1 2.5h-6l1-2.5zM15.5 36.8h17V39h-17zM13 40h22v1.6H13zM9 42.5h30V47H9z', TINTA),
    F(redondo(16, 44.7, 1.2) + redondo(24, 44.7, 1.2) + redondo(32, 44.7, 1.2), 'luz'),
  ],
}

/** Una pieza con su canto: la misma, más abajo y en sombra. */
const pieza = (d: string, tono: '' | 'base-' = '', baja = 2.6): Trazo[] => [T(d.replace(/^M([\d.-]+) ([\d.-]+)/, (_, x: string, y: string) => `M${x} ${Number(y) + baja}`), `${tono}sombra`), T(d, `${tono}medio`)]
const tactil: Juego = {
  bronce: [
    ...pieza('M21 24h6v11h-6z'), ...pieza(barra(15.5, 33, 17, 6, 3)), ...pieza('M15 8h18a3 3 0 0 1 3 3v3a12 12 0 0 1-24 0v-3a3 3 0 0 1 3-3z'),
    T('M17.5 13v2.5a5 5 0 0 0 1.6 3.7', 'luz', 3),
  ],
  plata: [
    T('M13 13.6H9.5a2.5 2.5 0 0 0-2.5 2.5c0 4 3.5 7 8 7M35 13.6h3.5a2.5 2.5 0 0 1 2.5 2.5c0 4-3.5 7-8 7', 'sombra', 4.2), T('M13 11.5H9.5A2.5 2.5 0 0 0 7 14c0 4 3.5 7 8 7M35 11.5h3.5A2.5 2.5 0 0 1 41 14c0 4-3.5 7-8 7', 'medio', 4.2),
    ...pieza('M21 25h6v9h-6z'), ...pieza(barra(17, 31, 14, 4.5, 2)), ...pieza(barra(13, 36, 22, 6.5, 2.5)),
    ...pieza('M14.5 5h19a3 3 0 0 1 3 3v6.5a12.5 12.5 0 0 1-25 0V8a3 3 0 0 1 3-3z'), T('M17 10.5v5a6 6 0 0 0 2 4.5', 'luz', 3.2),
  ],
  oro: [
    T('M12 18.6H8a3 3 0 0 0-3 3c0 5 4 8 9.5 8M36 18.6h4a3 3 0 0 1 3 3c0 5-4 8-9.5 8', 'sombra', 4.6), T('M12 16.2H8a3 3 0 0 0-3 3c0 5 4 8 9.5 8M36 16.2h4a3 3 0 0 1 3 3c0 5-4 8-9.5 8', 'medio', 4.6),
    ...pieza('M20.5 29h7v7h-7z'), ...pieza(barra(15.5, 33.5, 17, 5, 2)), T(barra(10.5, 40.5, 27, 6.5, 2.6), 'peana'), T(barra(10.5, 38.2, 27, 6.5, 2.6), 'peana-luz'), F(barra(19, 40, 10, 2.6, 1.3), 'luz'),
    ...pieza('M14 11h20a3 3 0 0 1 3 3v6a13 13 0 0 1-26 0v-6a3 3 0 0 1 3-3z'), T(estrella(24, 21, 6.2, 0.52), 'luz'),
    ...pieza('M24 .8l2.3 4.3 4.9.8-3.5 3.5.8 4.8-4.5-2.2-4.5 2.2.8-4.8-3.5-3.5 4.9-.8z', '', 1.8),
  ],
  diamante: [
    T(laurel(20, 19, 18, 8.5, 4.2, 5), 'hoja'), F(laurel(19.2, 19, 18, 5.5, 1.8, 5), 'hoja-luz'),
    ...pieza('M20.5 25h7v10h-7z', 'base-'), ...pieza(barra(15.5, 33, 17, 5, 2), 'base-'), T(barra(10.5, 40.5, 27, 6.5, 2.6), 'peana'), T(barra(10.5, 38.2, 27, 6.5, 2.6), 'peana-luz'),
    ...pieza('M17 3h14a3 3 0 0 1 2.3 1.1l5 6a3 3 0 0 1 0 3.8l-12 14.5a3 3 0 0 1-4.6 0l-12-14.5a3 3 0 0 1 0-3.8l5-6A3 3 0 0 1 17 3z'),
    T('M17.5 6h6l-3.5 6h-7zM13 14.5h7l3 10z', 'luz'), T('M28 14.5h7l-10 10z', 'sombra'), F('M25 6h3l3 5h-3.5z', 'brillo'),
    F(redondo(14.5, 41.5, 1.3) + redondo(24, 41.5, 1.3) + redondo(33.5, 41.5, 1.3), 'medio'),
  ],
  rubi: [
    T(ambos((x) => ala(x, 4, 23.5, 6.5, 4.4)), 'base-sombra'), T(ambos((x) => ala(x, 4, 23.5, 4, 4.4)), 'base-medio'), F(ambos((x) => `M${x(10)} 17.5Q${x(16)} 13 ${x(20)} 7.5M${x(10)} 21.5Q${x(15)} 18 ${x(17.5)} 13`), 'base-luz', 1.6),
    ...pieza('M20.5 29h7v8h-7z', 'base-'), ...pieza(barra(14.5, 34.5, 19, 4.5, 2), 'base-'), T(barra(8.5, 41, 31, 6.5, 2.6), 'peana'), T(barra(8.5, 38.8, 31, 6.5, 2.6), 'peana-luz'),
    ...pieza('M18.5 11h11a2.5 2.5 0 0 1 2 1l3.5 4.3a2.5 2.5 0 0 1 0 3.2l-9.1 11.2a2.5 2.5 0 0 1-3.8 0L13 19.5a2.5 2.5 0 0 1 0-3.2L16.5 12a2.5 2.5 0 0 1 2-1z'),
    T('M18.5 13.5h4.5l-2.5 4.5h-5zM15.5 20h5l2.5 8z', 'luz'), T('M27.5 20h5l-7.5 8z', 'sombra'),
    ...pieza('M15.5 10.5L14 3.6a1 1 0 0 1 1.6-1l3.9 2.9L23.2.7a1 1 0 0 1 1.6 0l3.7 4.8 3.9-2.9a1 1 0 0 1 1.6 1l-1.5 6.9z', 'base-', 1.5), T(redondo(24, 7.3, 1.6), 'medio'),
    F(redondo(15, 42, 1.5) + redondo(24, 42, 1.5) + redondo(33, 42, 1.5), 'medio'),
  ],
}

export const MODERNOS: Record<Exclude<IdEstilo, 'pixel'>, Juego> = { limpio, editorial, tactil }
