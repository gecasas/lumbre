/**
 * Los mismos iconos sin píxeles, sobre 24×24. La primera pieza está quieta y las demás se mueven, en el mismo orden
 * que en `Icono.tsx`: así valen los mismos gestos.
 *  - Limpio: una sola línea fina.
 *  - Editorial: contraste de imprenta, un trazo grueso contra uno muy fino.
 *  - Táctil: macizos y redondos, como grabados en una tecla.
 */
import type { IdEstilo } from '../tema/estilo'
import type { IdIcono } from './Icono'

/** Sin `w` va relleno. */
export interface Trazo { d: string; w?: number }
export type Pieza = readonly Trazo[]
type Juego = Record<IdIcono, readonly Pieza[]>

const linea = (w: number) => (...ds: string[]): Pieza => ds.map((d) => ({ d, w }))
const relleno = (d: string): Trazo => ({ d })
const L = linea(1.6)
const punto = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`

/** Una estrella de cinco puntas, desde la de arriba. */
const estrella = (x: number, y: number, fuera: number, dentro: number) => `M${Array.from({ length: 10 }, (_, i) => { const [r, a] = [i % 2 ? dentro : fuera, (i * Math.PI) / 5]; return `${(x + r * Math.sin(a)).toFixed(2)} ${(y - r * Math.cos(a)).toFixed(2)}` }).join('L')}z`
const cinco = (r: number, d: number) => [[-d, -d], [d, -d], [0, 0], [-d, d], [d, d]].map(([x, y]) => punto(12 + x!, 12 + y!, r)).join('')
const seis = (r: number) => [5.5, 12, 18.5].map((y) => punto(8.7, y, r) + punto(15.3, y, r)).join('')

const limpio: Juego = {
  listas: [L('M5.5 8.5h9A1.5 1.5 0 0 1 16 10v9a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 4 19v-9a1.5 1.5 0 0 1 1.5-1.5z', estrella(10, 14.8, 3.6, 1.7)), L('M8 5.6V5a1.5 1.5 0 0 1 1.5-1.5h9A1.5 1.5 0 0 1 20 5v9a1.5 1.5 0 0 1-1 1.4')],
  dado: [[...L('M7 4h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z'), relleno(cinco(1.2, 3.7))]],
  sitio: [L('M12 21c4.5-4.6 6.5-7.8 6.5-11a6.5 6.5 0 0 0-13 0c0 3.2 2 6.4 6.5 11z', punto(12, 10, 2.3))],
  enlace: [L('M13.5 5H19v5.5M19 5l-8 8M10 6H6.5A1.5 1.5 0 0 0 5 7.5v10A1.5 1.5 0 0 0 6.5 19h10a1.5 1.5 0 0 0 1.5-1.5V14')],
  asa: [[relleno(seis(1.2))]],
  izquierda: [L('M14.5 6l-6 6 6 6')],
  derecha: [L('M9.5 6l6 6-6 6')],
  arriba: [L('M6 14.5l6-6 6 6')],
  abajo: [L('M6 9.5l6 6 6-6')],
  mas: [L('M12 5.5v13M5.5 12h13')],
  menos: [L('M5.5 12h13')],
  hecho: [L('M5.5 12.5l4.3 4.3 8.7-9.3')],
  cerrar: [L('M6.5 6.5l11 11M17.5 6.5l-11 11')],
  pausa: [L('M9 6v12M15 6v12')],
  aviso: [[...L('M12 4l8.5 15.5h-17zM12 10v4'), relleno(punto(12, 16.7, 1))]],
  editar: [L('M5 19l1-4.2L15.8 5l3.2 3.2L9.2 18z')],
  actualizar: [L('M19 12a7 7 0 1 1-2.1-5L19 9M19 4.5V9h-4.5')],
  deshacer: [L('M8.5 5L4.5 9l4 4M4.5 9H14a5.2 5.2 0 0 1 0 10.4H9')],
  hoy: [L('M12 2.5v2.3M12 19.2v2.3M2.5 12h2.3M19.2 12h2.3M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6'), L(punto(12, 12, 4))],
  calendario: [L('M5.5 5.5h13A1.5 1.5 0 0 1 20 7v11.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5V7a1.5 1.5 0 0 1 1.5-1.5zM4 10h16M8 3v4M16 3v4'), [[8, 13.3], [12, 13.3], [16, 13.3], [8, 16.8], [12, 16.8]].map(([x, y]) => relleno(punto(x!, y!, 1)))],
  habitos: [L('M12 3c.5 3.5 5.8 5.5 5.8 11.2a5.8 5.8 0 0 1-11.6 0c0-2 .9-3.5 2-4.7.3 1.5 1 2.3 1.8 2.6C9.8 9 10.5 5.5 12 3z')],
  dinero: [L(punto(12, 12, 8.7), 'M15.3 8.8a4.2 4.2 0 1 0 0 6.4M7.2 10.8h5.6M7.2 13.2h5.6')],
  objetivos: [L('M6 21V3.5'), L('M6 4.5h12l-3 4 3 4H6')],
  album: [L('M5 5h14a1.5 1.5 0 0 1 1.5 1.5v11A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5v-11A1.5 1.5 0 0 1 5 5zM4 17l4.8-5 3.7 3.7 2.3-2.2 5 4.5'), L(punto(16, 9, 1.5))],
  ajustes: [[], L(`M3.5 7h9.5M17 7h3.5${punto(15, 7, 2)}`), L(`M3.5 12H6M10 12h10.5${punto(8, 12, 2)}`), L(`M3.5 17H11M15 17h5.5${punto(13, 17, 2)}`)],
}

const [G, F] = [linea(2.8), linea(1)]
const editorial: Juego = {
  listas: [[...F('M3 8.5h13v13H3z'), relleno(estrella(9.5, 15.4, 5.2, 2))], F('M7.5 6V2.5h14v14H18.5')],
  dado: [[...F('M4 4h16v16H4z'), relleno(cinco(1.7, 4))]],
  sitio: [[{ d: `M12 22.5C16.8 16.5 19 13 19 9.5a7 7 0 0 0-14 0c0 3.5 2.2 7 7 13z${punto(12, 9.5, 2.6)}` }]],
  enlace: [[...F('M4 20L19 5'), ...G('M8.5 5.2h10.7v10.7')]],
  asa: [[...F('M5 8.5h14M5 15.5h14'), ...linea(2)('M5 12h14')]],
  izquierda: [[...F('M4 12h17'), ...G('M10.5 5.5L4.5 12l6 6.5')]],
  derecha: [[...F('M3 12h17'), ...G('M13.5 5.5l6 6.5-6 6.5')]],
  arriba: [[...F('M12 21V4'), ...G('M5.5 10.5l6.5-6 6.5 6')]],
  abajo: [[...F('M12 3v17'), ...G('M5.5 13.5l6.5 6 6.5-6')]],
  mas: [[...G('M12 3.5v17'), ...F('M3.5 12h17')]],
  menos: [G('M4 12h16')],
  hecho: [[...F('M3 12.5l6.5 7'), ...G('M9.5 19.5L20 4.5')]],
  cerrar: [[...G('M5 4.5l14 15'), ...F('M19 4.5l-14 15')]],
  pausa: [[...G('M8.5 4.5v15'), ...F('M15.5 4.5v15')]],
  aviso: [[...G('M12 3v11'), relleno(punto(12, 19, 2))]],
  editar: [[...F('M4 20.5h16'), ...G('M7 16.5L18 4.5'), ...F('M5.5 19l1.5-2.5')]],
  actualizar: [[...F('M19.5 12.5a7.5 7.5 0 1 1-2.2-5.8l2.2 2.3'), ...G('M19.5 3.5V9H14')]],
  deshacer: [[...F('M4 8.5h10.5a5.5 5.5 0 0 1 0 11H8'), ...G('M9 3.5l-5 5 5 5')]],
  hoy: [F('M12 1v5M12 18v5M1 12h5M18 12h5M4.2 4.2l3.5 3.5M16.3 16.3l3.5 3.5M19.8 4.2l-3.5 3.5M7.7 16.3l-3.5 3.5M7.8 1.8l1.9 4.7M14.3 17.5l1.9 4.7M22.2 7.8l-4.7 1.9M6.5 14.3l-4.7 1.9'), [relleno(punto(12, 12, 3.8))]],
  calendario: [[relleno('M3 4h18v5H3z'), ...F('M3.5 9v11.5h17V9M7.5 1.5V4M16.5 1.5V4')], F('M9.2 9v11.5M14.8 9v11.5M3.5 14.7h17')],
  habitos: [[{ d: 'M12.5 1.5c.3 4.5 6.5 6.5 6.5 13a7 7 0 0 1-14 0c0-2.5 1-4.2 2.5-5.7.2 1.8.9 2.7 2 3C9 8 10 4.3 12.5 1.5zM12.3 12.5c-.4 2-2.5 2.6-2.5 5a2.5 2.5 0 0 0 5 0c0-2-1.7-2.8-2.5-5z' }]],
  dinero: [[...F(punto(12, 12, 9.5), 'M6 10.7h8M6 13.4h7'), ...G('M16 8a5 5 0 1 0 0 8')]],
  objetivos: [F('M5.5 22.5V1.5M2.5 22.5h6'), [relleno('M5.5 3h15l-4 4.7 4 4.8h-15z')]],
  album: [[...F('M2.5 4.5h19v15h-19z'), relleno('M4.5 17.5l5.5-7.5 4 5 2-2.5 3.5 5z')], [relleno(punto(16.5, 8.5, 1.7))]],
  ajustes: [[], [...F('M2.5 6h19'), ...G('M16 2.5v7')], [...F('M2.5 12h19'), ...G('M8 8.5v7')], [...F('M2.5 18h19'), ...G('M13 14.5v7')]],
}

const T = linea(3.2)
const macizo = (d: string): Pieza => [relleno(d), { d, w: 2 }]
const tactil: Juego = {
  listas: [[{ d: `M6 7.5h7.5a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3v-8a3 3 0 0 1 3-3z${estrella(9.75, 14.9, 4.6, 2.3)}` }], linea(2.8)('M9 4h8.5A3 3 0 0 1 20.5 7v8.5')],
  dado: [[{ d: `M7 2.5h10A4.5 4.5 0 0 1 21.5 7v10a4.5 4.5 0 0 1-4.5 4.5H7A4.5 4.5 0 0 1 2.5 17V7A4.5 4.5 0 0 1 7 2.5z${cinco(1.7, 4.2)}` }]],
  sitio: [[{ d: `M12 22c5.5-5.5 7.8-9 7.8-12.2a7.8 7.8 0 0 0-15.6 0C4.2 13 6.5 16.5 12 22z${punto(12, 9.8, 2.8)}` }]],
  enlace: [T('M12.5 5H19v6.5M18.5 5.5L10 14M6 10v7.5A1.5 1.5 0 0 0 7.5 19H14')],
  asa: [[relleno(seis(2))]],
  izquierda: [T('M14.5 5.5L8 12l6.5 6.5')],
  derecha: [T('M9.5 5.5L16 12l-6.5 6.5')],
  arriba: [T('M5.5 15L12 8.5l6.5 6.5')],
  abajo: [T('M5.5 9l6.5 6.5L18.5 9')],
  mas: [T('M12 5v14M5 12h14')],
  menos: [T('M5 12h14')],
  hecho: [T('M5 12.5l4.5 4.5L19 7')],
  cerrar: [T('M6.5 6.5l11 11M17.5 6.5l-11 11')],
  pausa: [linea(4)('M8 6.5v11M16 6.5v11')],
  aviso: [[...linea(4)('M12 5v7.5'), relleno(punto(12, 18.5, 2.4))]],
  editar: [macizo('M5 19l1-4.5L15.5 5 19 8.5 9.5 18z')],
  actualizar: [T('M18.5 12a6.5 6.5 0 1 1-2-4.7l2 2M18.5 4.5v4.8h-4.8')],
  deshacer: [T('M8.5 4.5L4.5 8.5l4 4M5 8.5h9a5 5 0 0 1 0 10H9')],
  hoy: [T('M12 2.3v.8M12 20.9v.8M2.3 12h.8M20.9 12h.8M5.1 5.1l.6.6M18.3 18.3l.6.6M18.9 5.1l-.6.6M5.7 18.3l-.6.6'), [relleno(punto(12, 12, 5.6))]],
  calendario: [[{ d: 'M6 5h12a3.5 3.5 0 0 1 3.5 3.5v9A3.5 3.5 0 0 1 18 21H6a3.5 3.5 0 0 1-3.5-3.5v-9A3.5 3.5 0 0 1 6 5zM5.5 11v6.5a.8.8 0 0 0 .8.8h11.4a.8.8 0 0 0 .8-.8V11z' }, ...T('M8 3v3M16 3v3')], [relleno(punto(9, 14.6, 1.7)), relleno(punto(15, 14.6, 1.7))]],
  habitos: [[{ d: 'M12.5 2c.5 4 6.5 6 6.5 12.3a7 7 0 0 1-14 0c0-2.6 1.2-4.5 2.7-6 .4 1.5 1 2.3 1.9 2.7C9.3 7.5 10.3 4.3 12.5 2zM12 13.5c-.6 1.4-2 2-2 3.7a2 2 0 0 0 4 0c0-1.7-1.4-2.3-2-3.7z' }]],
  dinero: [[...linea(2.8)(punto(12, 12, 9)), ...linea(2.4)('M15 9.3a3.7 3.7 0 1 0 0 5.4M7.7 12h4.8')]],
  objetivos: [T('M5.5 21V4'), macizo('M8.5 5H19l-2.5 3.8L19 12.5H8.5z')],
  album: [[...linea(2.8)('M6 4.5h12a2.5 2.5 0 0 1 2.5 2.5v10a2.5 2.5 0 0 1-2.5 2.5H6A2.5 2.5 0 0 1 3.5 17V7A2.5 2.5 0 0 1 6 4.5z'), relleno('M5 18l4.5-6 3.5 4 2-2 4 4z')], [relleno(punto(15.5, 9, 2))]],
  ajustes: [[], [...linea(2.4)('M3 6h18'), relleno(punto(16, 6, 3.2))], [...linea(2.4)('M3 12h18'), relleno(punto(8, 12, 3.2))], [...linea(2.4)('M3 18h18'), relleno(punto(13, 18, 3.2))]],
}

export const JUEGOS: Record<Exclude<IdEstilo, 'pixel'>, Juego> = { limpio, editorial, tactil }
