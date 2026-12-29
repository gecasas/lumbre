/**
 * Las miniaturas del álbum que se dibujan aparte. En el paisaje casi todo mide seis u ocho píxeles y se entiende porque
 * se mueve; quieto y solo, no. Aquí cada uno tiene su dibujo, pensado para verse parado. Ninguno sale en el paisaje.
 */
import { conBorde, type Dibujo } from './dibujos'
import { retratar } from './plumas'
import { TINTES, type Tinte } from './tintesDragon'
import { arteCoche } from './vehiculos'

type Xy = readonly [x: number, y: number]
interface Lapiz {
  punto: (x: number, y: number, c: string) => void
  caja: (x: number, y: number, ancho: number, alto: number, c: string) => void
  elipse: (cx: number, cy: number, rx: number, ry: number, c: string) => void
  aro: (cx: number, cy: number, r: number, c: string) => void
  linea: (a: Xy, b: Xy, c: string, grosor?: number) => void
  forma: (puntos: readonly Xy[], c: string) => void
  /** Letras con sus colores, como en `dibujo`. */
  arte: (x: number, y: number, filas: string, colores: Readonly<Record<string, string>>) => void
}
/** El papel. Cada dibujo se recorta luego a lo que ocupa. */
const [ANCHO, ALTO] = [48, 34]
function dibujar(pintar: (l: Lapiz) => void, borde: string | null = '#1f1c2b'): Dibujo {
  const d = retratar(ANCHO, ALTO, (punto) => {
    const l: Lapiz = {
      punto,
      caja(x, y, ancho, alto, c) { for (let j = 0; j < alto; j++) for (let i = 0; i < ancho; i++) punto(x + i, y + j, c) },
      elipse(cx, cy, rx, ry, c) { for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x - cx) / (rx + 0.2)) ** 2 + ((y - cy) / (ry + 0.2)) ** 2 <= 1) punto(x, y, c) },
      aro(cx, cy, r, c) { for (let a = 0; a < 64; a++) punto(cx + Math.cos((a / 32) * Math.PI) * r, cy + Math.sin((a / 32) * Math.PI) * r, c) },
      linea([x0, y0], [x1, y1], c, grosor = 1) {
        const n = Math.max(1, Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2
        for (let k = 0; k <= n; k++) for (let j = 0; j < grosor; j++) for (let i = 0; i < grosor; i++) punto(Math.round(x0 + ((x1 - x0) * k) / n) + i, Math.round(y0 + ((y1 - y0) * k) / n) + j, c)
      },
      forma(puntos, c) {
        for (let y = 0; y < ALTO; y++) for (let x = 0; x < ANCHO; x++) {
          let dentro = false
          puntos.forEach(([ax, ay], i) => {
            const [bx, by] = puntos[(i + 1) % puntos.length]!
            if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) dentro = !dentro
          })
          if (dentro) punto(x, y, c)
        }
      },
      arte(x, y, filas, colores) { filas.split('\n').filter(Boolean).forEach((f, j) => [...f].forEach((letra, i) => colores[letra] && punto(x + i, y + j, colores[letra]))) },
    }
    pintar(l)
  })
  // Sin los márgenes que sobran: así queda centrado por lo que se ve.
  const llenas = d.filas.map((f, y) => (/[^.]/.test(f) ? y : -1)).filter((y) => y >= 0)
  const [arriba, abajo] = [llenas[0]!, llenas.at(-1)!]
  const [izquierda, derecha] = [Math.min(...d.filas.map((f) => { const i = f.search(/[^.]/); return i < 0 ? ANCHO : i })), Math.max(...d.filas.map((f) => f.replace(/\.+$/, '').length))]
  const justo: Dibujo = { ...d, ancho: derecha - izquierda, alto: abajo - arriba + 1, filas: d.filas.slice(arriba, abajo + 1).map((f) => f.slice(izquierda, derecha)) }
  return borde ? conBorde(justo, borde) : justo
}

const [PIEL, PIEL2, PELO, NOCHE, ESPUMA, MAR, MAR2] = ['#e8b48c', '#c98d66', '#3b2a26', '#33415c', '#f2fbfa', '#2f7fa8', '#5fb0cc']
const mar = (l: Lapiz, y: number, desde = 2, hasta = 42) => {
  for (let x = desde; x < hasta; x++) for (let j = 0; j < 3; j++) l.punto(x, y + j + (Math.sin(x * 0.7) > 0.2 ? 0 : 1), j ? MAR : MAR2)
}

export const PERRO = dibujar((l) => {
  const [m, c, o] = ['#b0703a', '#d9a066', '#7a4a26']
  l.elipse(17, 21, 6, 7, m)
  l.caja(19, 17, 5, 11, m)
  l.caja(21, 26, 5, 2, c)
  l.caja(12, 26, 7, 2, m)
  l.linea([11, 24], [7, 19], m, 2)
  l.elipse(21, 18, 2, 4, c)
  l.elipse(21, 9, 6, 5, m)
  l.caja(25, 10, 5, 4, c)
  l.caja(29, 9, 2, 2, PELO)
  l.caja(24, 7, 2, 2, PELO)
  l.caja(15, 6, 3, 8, o)
  l.linea([26, 14], [28, 14], '#d8483f', 2)
  l.caja(17, 14, 7, 2, '#d8483f')
  l.elipse(35, 25, 3, 3, '#c8e04a')
  l.linea([33, 24], [37, 26], '#f4f8d8')
})
export const CORREDOR = dibujar((l) => {
  l.linea([13, 17], [18, 22], NOCHE, 4)
  l.linea([19, 23], [15, 29], PIEL2, 3)
  l.caja(13, 30, 7, 2, '#d8483f')
  l.linea([12, 18], [7, 23], NOCHE, 4)
  l.linea([6, 24], [1, 22], PIEL, 3)
  l.linea([0, 20], [0, 25], '#d8483f', 2)
  l.linea([18, 10], [22, 15], PIEL2, 2)
  l.linea([23, 15], [27, 11], PIEL2, 2)
  l.linea([12, 17], [16, 9], '#f0c04e', 6)
  l.linea([14, 18], [17, 10], '#fbf3e6')
  l.linea([13, 10], [8, 14], PIEL, 2)
  l.linea([8, 14], [10, 18], PIEL, 2)
  l.elipse(21, 4, 4, 4, PIEL)
  l.caja(17, 0, 7, 3, '#a34a2e')
  l.caja(16, 1, 3, 5, '#a34a2e')
  l.linea([17, 3], [25, 3], '#5fd0c0')
  l.punto(23, 5, PELO)
  for (const [x, y] of [[0, 9], [2, 13], [0, 17]] as const) l.linea([x, y], [x + 3, y], '#cfd6de')
})
export const NORIA = dibujar((l) => {
  const c: Xy = [20, 16]
  for (const s of [-1, 1]) l.linea(c, [20 + s * 9, 33], '#7d8496', 2)
  l.linea([9, 33], [31, 33], '#7d8496')
  l.aro(20, 16, 12, '#e6e8ec')
  l.aro(20, 16, 9, '#a8adb4')
  for (let i = 0; i < 8; i++) {
    const a = (i / 8 + 1 / 16) * 2 * Math.PI
    const [x, y] = [Math.round(20 + Math.cos(a) * 13), Math.round(16 + Math.sin(a) * 13)]
    l.linea(c, [x, y], '#c9ced8')
    const tono = ['#ff6f6a', '#ffd35c', '#6fe0a8', '#7fc4ff'][i % 4]!
    l.caja(x - 2, y, 5, 3, tono)
    l.caja(x - 1, y - 1, 3, 1, '#fbf3e6')
  }
  l.elipse(20, 16, 2, 2, '#ffd35c')
})
export const GATO = dibujar((l) => {
  const [n, o, s] = ['#d9893f', '#f6eedd', '#a85f24']
  l.elipse(19, 18, 6, 8, n)
  l.elipse(22, 19, 3, 6, o)
  l.linea([13, 24], [6, 22], n, 2)
  l.linea([6, 22], [5, 16], n, 2)
  l.caja(5, 14, 2, 3, o)
  l.elipse(21, 8, 6, 4, n)
  l.forma([[14, 6], [15, 0], [20, 5]], n)
  l.forma([[22, 5], [27, 0], [29, 7]], n)
  l.elipse(23, 10, 3, 2, o)
  l.caja(18, 7, 2, 2, '#ffd84a')
  l.caja(24, 7, 2, 2, '#ffd84a')
  l.punto(19, 7, PELO)
  l.punto(25, 7, PELO)
  l.punto(22, 9, '#d8483f')
  for (const y of [15, 18, 21]) l.linea([14, y], [16, y], s)
  l.caja(18, 25, 3, 2, o)
  l.caja(23, 25, 3, 2, o)
  for (let x = 2; x < 36; x++) { l.punto(x, 27, x % 6 < 4 ? '#c4663f' : '#8f3f28'); l.punto(x, 28, x % 6 < 4 ? '#a8502f' : '#8f3f28') }
})
export const CICLISTAS = dibujar((l) => {
  for (const x of [10, 30]) { l.aro(x, 22, 6, '#e6e8ec'); l.aro(x, 22, 5, '#8d99a6'); l.punto(x, 22, '#e6e8ec') }
  const c = '#f0c04e'
  l.linea([10, 22], [16, 14], c)
  l.linea([16, 14], [26, 13], c)
  l.linea([26, 13], [19, 22], c)
  l.linea([19, 22], [10, 22], c)
  l.linea([16, 14], [19, 22], c)
  l.linea([26, 11], [30, 22], c)
  l.linea([26, 10], [29, 10], '#e6e8ec')
  l.linea([14, 12], [18, 12], PELO)
  l.linea([16, 11], [21, 14], NOCHE, 3)
  l.linea([22, 15], [20, 21], PIEL, 2)
  l.caja(20, 22, 4, 2, '#fbf3e6')
  l.linea([16, 10], [21, 4], '#3f8fc0', 4)
  l.linea([23, 6], [27, 9], PIEL, 2)
  l.elipse(25, 2, 2, 2, PIEL)
  l.caja(22, 0, 6, 2, '#d8483f')
})
export const BARRENDERO = dibujar((l) => {
  l.caja(9, 18, 3, 9, NOCHE)
  l.caja(14, 18, 3, 9, NOCHE)
  l.caja(8, 26, 4, 2, PELO)
  l.caja(14, 26, 4, 2, PELO)
  l.caja(8, 9, 9, 9, '#e2d24a')
  l.caja(8, 13, 9, 2, '#f4f8d8')
  l.elipse(12.5, 5, 3, 3, PIEL2)
  l.caja(9, 1, 7, 2, '#2f8f5a')
  l.caja(15, 3, 3, 1, '#2f8f5a')
  l.linea([16, 10], [21, 14], PIEL2, 2)
  l.linea([19, 5], [28, 24], '#8a5f3a', 2)
  l.forma([[26, 22], [31, 20], [36, 28], [26, 28]], '#d9b25e')
  for (const [x, c] of [[29, '#a87a30'], [32, '#a87a30']] as const) l.linea([x, 24], [x + 1, 27], c)
  for (const [x, y, c] of [[35, 26, '#d8783a'], [38, 25, '#e0a23c'], [41, 27, '#c4553d'], [38, 28, '#d8783a'], [36, 23, '#e0a23c'], [42, 25, '#e0a23c'], [40, 22, '#c4553d']] as const) l.caja(x, y, 2, 2, c)
})
export const GAVIOTA = dibujar((l) => {
  const [b, g, k] = ['#fbf8f0', '#a8b4c0', '#33303c']
  l.forma([[15, 14], [2, 1], [11, 3], [24, 13]], b)
  l.linea([2, 1], [11, 3], g)
  l.linea([2, 1], [6, 6], k, 2)
  l.forma([[22, 13], [33, 0], [36, 2], [29, 14]], g)
  l.linea([33, 0], [36, 2], k, 2)
  l.elipse(21, 15, 9, 4, b)
  l.forma([[13, 14], [4, 17], [5, 20], [14, 18]], b)
  l.elipse(31, 13, 4, 3, b)
  l.punto(32, 12, k)
  l.punto(32, 13, k)
  l.linea([35, 13], [39, 14], '#f0a03c', 2)
  l.forma([[36, 16], [42, 15], [42, 20], [36, 19]], '#5f9fc8')
  l.linea([43, 14], [44, 21], '#5f9fc8')
  l.linea([24, 19], [27, 22], '#f0a03c')
})
export const PEZ_SALTA = dibujar((l) => {
  mar(l, 24)
  l.forma([[10, 14], [17, 7], [27, 5], [34, 9], [30, 14], [21, 16], [14, 18]], '#5f8fc0')
  l.forma([[14, 17], [21, 14], [32, 10], [34, 10], [29, 15], [21, 17]], '#e6f0f4')
  l.forma([[12, 15], [5, 11], [6, 17], [7, 23], [14, 18]], '#3f6a9a')
  l.forma([[19, 8], [24, 2], [27, 6]], '#3f6a9a')
  l.caja(29, 8, 2, 2, PELO)
  l.linea([25, 7], [25, 12], '#3f6a9a')
  for (const [x, y] of [[8, 23], [4, 21], [14, 22], [17, 20], [11, 20], [38, 22], [35, 20]] as const) l.caja(x, y, 2, 2, ESPUMA)
}, '#16364f')
export const CANGREJO = dibujar((l) => {
  const [r, c, o] = ['#d8483f', '#f0785a', '#a02f2c']
  l.elipse(20, 17, 9, 6, r)
  l.elipse(20, 15, 7, 3, c)
  for (const s of [-1, 1]) {
    l.linea([20 + s * 9, 15], [20 + s * 14, 10], r, 2)
    l.elipse(20 + s * 15, 6, 4, 4, r)
    l.forma([[20 + s * 14, 7], [20 + s * 15, -1], [20 + s * 18, 1]], '#1f1c2b')
    l.linea([20 + s * 4, 12], [20 + s * 4, 7], r)
    l.elipse(20 + s * 4, 6, 1, 1, '#fbf8f0')
    l.punto(20 + s * 4, 6, PELO)
    for (const [i, y] of [[0, 18], [1, 21], [2, 23]] as const) { l.linea([20 + s * (8 - i), y], [20 + s * (13 - i), y + 1], o); l.linea([20 + s * (13 - i), y + 1], [20 + s * (15 - i), y + 4], o) }
  }
  l.linea([17, 19], [23, 19], o)
  l.punto(16, 18, o)
  l.punto(24, 18, o)
})
export const GLOBO = dibujar((l) => {
  l.elipse(20, 9, 8, 9, '#e0483f')
  l.elipse(22, 12, 5, 5, '#c43832')
  l.elipse(19, 9, 6, 7, '#e0483f')
  l.elipse(16, 6, 1.6, 2.6, '#ffc4b4')
  l.forma([[18, 21], [20, 18], [23, 21]], '#c43832')
  for (let y = 21; y < 32; y++) l.punto(20 + Math.sin((y - 21) * 0.6) * 1.8, y, '#e6e0d0')
})
export const PARAGUAS = dibujar((l) => {
  const [r, o, c] = ['#d8483f', '#a8302c', '#f0786a']
  for (let x = -14; x <= 14; x++) for (let y = 0; y <= 12; y++) if ((x / 14.4) ** 2 + ((12 - y) / 12.4) ** 2 <= 1 && y < 12 - 1.6 * Math.abs(Math.sin((x / 14) * Math.PI * 1.5 + Math.PI / 2))) l.punto(21 + x, 2 + y, Math.abs(x) < 5 ? r : x < 0 ? c : o)
  for (const s of [-1, 1]) for (let y = 0; y < 11; y++) l.punto(21 + s * (y / 11) ** 0.6 * 5, 2 + y, o)
  l.linea([21, 0], [21, 1], '#d9dee6')
  l.linea([21, 12], [21, 26], '#8d99a6')
  l.linea([21, 26], [22, 28], '#8a5f3a', 2)
  l.linea([22, 28], [25, 28], '#8a5f3a', 2)
  l.linea([26, 25], [26, 28], '#8a5f3a')
  for (const [x, y] of [[4, 4], [2, 14], [8, 19], [34, 20], [38, 8], [31, 27], [12, 27], [40, 17]] as const) l.linea([x, y], [x - 1, y + 3], '#6fb0dc')
})
export const MOTO_AGUA = dibujar((l) => {
  // Va con la proa levantada: tumbada parecía una barca.
  l.forma([[5, 18], [22, 17], [30, 11], [42, 9], [38, 17], [28, 24], [7, 25]], '#d8483f')
  l.forma([[5, 18], [22, 17], [30, 11], [42, 9], [40, 12], [31, 15], [23, 20], [5, 21]], '#fbf3e6')
  l.forma([[26, 14], [28, 7], [32, 8], [35, 11], [30, 13]], '#d8483f')
  l.forma([[7, 18], [9, 14], [21, 15], [23, 17]], NOCHE)
  l.linea([25, 7], [30, 8], PELO, 2)
  l.linea([15, 13], [21, 14], '#3f8fc0', 3)
  l.linea([22, 15], [20, 18], PIEL2, 2)
  l.linea([13, 11], [17, 5], '#f0a03c', 5)
  l.linea([20, 7], [25, 7], PIEL2, 2)
  l.elipse(21, 2.5, 2.5, 2.5, PIEL2)
  l.caja(18, 0, 5, 2, PELO)
  mar(l, 26, 0, 44)
  // El chorro de atrás.
  for (const [x, y] of [[3, 17], [1, 14], [0, 10], [3, 11], [5, 21], [1, 20], [2, 24], [33, 24], [36, 22]] as const) l.caja(x, y, 2, 2, ESPUMA)
})
export const PERSECUCION = dibujar((l) => {
  const [a, o, v] = ['#3f78c8', '#2f5f9f', '#a8d4e6']
  l.forma([[10, 13], [15, 6], [29, 6], [35, 13]], a)
  l.forma([[12, 13], [16, 8], [21, 8], [21, 13]], v)
  l.forma([[23, 13], [23, 8], [28, 8], [32, 13]], v)
  l.forma([[4, 14], [8, 12], [36, 12], [43, 15], [43, 21], [4, 21]], a)
  l.caja(14, 14, 16, 5, '#fbf3e6')
  l.linea([22, 13], [22, 19], '#c9d2d8')
  l.caja(18, 15, 3, 1, o)
  l.caja(4, 20, 39, 2, o)
  l.caja(42, 15, 2, 3, '#fff0b8')
  l.caja(4, 15, 2, 3, '#ff5a4a')
  for (const x of [12, 34]) { l.elipse(x, 21, 4, 4, '#22202a'); l.elipse(x, 21, 1.6, 1.6, '#a8adb4') }
  // Las luces, encendidas.
  l.caja(18, 3, 4, 3, '#ff5a4a')
  l.caja(22, 3, 4, 3, '#8fd0ff')
  for (const [x, y, x1, y1, c] of [[16, 2, 13, 0, '#ff8a7a'], [15, 5, 11, 5, '#ff8a7a'], [28, 2, 31, 0, '#c0e6ff'], [29, 4, 33, 4, '#c0e6ff']] as const) l.linea([x, y], [x1, y1], c)
  for (const [x, y, n] of [[0, 12, 5], [0, 17, 2], [0, 9, 7]] as const) l.linea([x, y], [x + n, y], '#cfd6de')
  l.linea([0, 26], [46, 26], '#6b6f78')
})
export const CARRERA = dibujar((l) => {
  const COMUN = { n: '#22202a', g: '#a8adb4', v: '#9fc8dc', k: '#33303c', F: '#fff0b8', T: '#ff5a4a', w: '#fbf3e6' }
  const filas = arteCoche('deportivo', '#d8483f').filas.join('\n')
  l.linea([33, 2], [33, 25], '#8d99a6')
  l.linea([43, 2], [43, 25], '#8d99a6')
  for (let x = 0; x < 12; x++) for (let y = 0; y < 4; y++) l.punto(32 + x, 1 + y, (Math.floor(x / 2) + Math.floor(y / 2)) % 2 ? '#2a2634' : '#fbf3e6')
  l.arte(9, 9, filas, { ...COMUN, a: '#f0c04e' })
  l.arte(16, 19, filas, { ...COMUN, a: '#d8483f' })
  for (const [x, y, n] of [[2, 11, 5], [4, 13, 4], [8, 21, 6], [10, 23, 4]] as const) l.linea([x, y], [x + n, y], '#cfd6de')
  l.linea([2, 25], [44, 25], '#6b6f78')
})
export const ZAMBULLIDA = dibujar((l) => {
  l.caja(0, 13, 12, 2, '#b08050')
  l.caja(0, 15, 12, 1, '#7a5230')
  l.caja(3, 16, 2, 11, '#7a5230')
  l.caja(8, 16, 2, 11, '#7a5230')
  // De frente, con los brazos arriba y las rodillas dobladas.
  l.linea([22, 9], [17, 2], PIEL2, 2)
  l.linea([32, 9], [38, 2], PIEL2, 2)
  l.caja(24, 9, 8, 7, PIEL2)
  l.elipse(27.5, 4.5, 3.5, 4, PIEL2)
  l.caja(24, 0, 8, 3, PELO)
  l.punto(26, 4, PELO)
  l.punto(29, 4, PELO)
  l.caja(26, 6, 4, 2, '#fbf3e6')
  l.caja(23, 15, 10, 4, '#d8483f')
  l.linea([23, 18], [19, 20], PIEL2, 2)
  l.linea([19, 20], [22, 23], PIEL2, 2)
  l.linea([32, 18], [36, 20], PIEL2, 2)
  l.linea([36, 20], [33, 23], PIEL2, 2)
  mar(l, 28, 0, 44)
  for (const [x, y] of [[15, 26], [18, 24], [40, 26], [38, 23], [27, 26], [23, 27], [32, 27]] as const) l.caja(x, y, 2, 2, ESPUMA)
})
export const CASTANAS = dibujar((l) => {
  l.forma([[9, 12], [32, 12], [21, 32]], '#f0e2c0')
  l.forma([[20, 12], [32, 12], [21, 32]], '#d9c594')
  for (const [y, n] of [[16, 8], [20, 6], [24, 3]] as const) l.linea([21 - n, y], [20 + n, y], '#a89468')
  for (const [x, y] of [[12, 11], [19, 11], [26, 11], [30, 11], [15, 7], [22, 7], [28, 7]] as const) {
    l.elipse(x, y, 3, 2.6, '#7a3f22')
    l.elipse(x - 1, y - 1, 1, 0.8, '#c07a48')
    l.linea([x - 1, y + 2], [x + 1, y + 2], '#e2c39a')
  }
  for (const x of [14, 21, 28]) for (let y = 0; y < 4; y++) l.punto(x + (y % 4 < 2 ? 0 : 1), y, '#cfd2da')
})
export const CHARCOS = dibujar((l) => {
  const [a, o] = ['#f4c84e', '#d09a2c']
  l.elipse(21, 27, 15, 2.6, '#6fb0d0')
  l.elipse(19, 26.5, 8, 1.2, '#b4dcec')
  l.elipse(21, 5, 5, 5, a)
  l.caja(18, 4, 6, 5, PIEL)
  l.caja(19, 5, 1, 2, PELO)
  l.caja(22, 5, 1, 2, PELO)
  l.linea([20, 8], [21, 8], '#a8302c')
  l.caja(15, 3, 3, 3, o)
  l.forma([[16, 10], [26, 10], [29, 20], [13, 20]], a)
  l.linea([21, 10], [21, 19], o)
  l.linea([15, 11], [9, 8], a, 3)
  l.linea([26, 11], [31, 8], a, 3)
  l.caja(8, 8, 2, 2, PIEL)
  l.caja(33, 8, 2, 2, PIEL)
  l.caja(16, 20, 4, 6, '#d8483f')
  l.caja(23, 20, 4, 6, '#d8483f')
  for (const [x, y] of [[7, 21], [10, 18], [4, 24], [33, 21], [31, 17], [37, 24]] as const) l.caja(x, y, 2, 2, '#b4dcec')
})
const senal = (disco: string, haz: string, figura: (l: Lapiz) => void) => dibujar((l) => {
  l.forma([[3, 31], [6, 33], [34, 17], [14, 8]], haz)
  l.elipse(26, 10, 17, 10, disco)
  figura(l)
  l.caja(1, 30, 6, 4, '#8d99a6')
}, null)
export const SENAL_BOQUERON = senal('#fff2b8', '#8f8a78', (l) => l.arte(15, 6, `
.......ddddd.........d
....ddddddddddd....ddd
..dddddddddddddd..ddd.
.ddd.ddddddddddddddd..
ddddddddddddddddddd...
.dddddddddddddddddd...
..dddddddddddddd..ddd.
....ddddddddddd....ddd
.......ddddd.........d`, { d: '#3f4c78' }))
export const SENAL_FLOR = senal('#e6ffd8', '#7d9478', (l) => {
  // La biznaga: una bola de jazmines pinchada en su tallo.
  const v = '#2f7a4a'
  for (let i = 0; i < 9; i++) {
    const a = (i / 9 - 0.25) * 2 * Math.PI
    const [x, y] = [26 + Math.cos(a) * 6, 8 + Math.sin(a) * 5.4]
    l.linea([26, 8], [x, y], v)
    l.elipse(x, y, 1.3, 1.3, v)
  }
  l.elipse(26, 8, 1.6, 1.6, v)
  l.linea([26, 9], [26, 18], v)
  l.linea([26, 17], [28, 15], v)
})
export const FUEGOS = dibujar((l) => {
  const estalla = (cx: number, cy: number, r: number, tonos: readonly [string, string, string]) => {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 2 * Math.PI
      const en = (k: number): Xy => [cx + Math.cos(a) * k, cy + Math.sin(a) * k]
      l.linea(en(r * 0.35), en(r * 0.75), tonos[1])
      const [x, y] = en(r)
      l.caja(Math.round(x) - (Math.cos(a) < -0.1 ? 1 : 0), Math.round(y) - (Math.sin(a) < -0.1 ? 1 : 0), 2, 2, tonos[2])
    }
    l.elipse(cx, cy, 1, 1, tonos[0])
  }
  l.linea([17, 20], [17, 32], '#c98a4a')
  l.linea([34, 25], [33, 32], '#5f9f8a')
  estalla(16, 11, 10, ['#fffbe0', '#ffd35c', '#ff6f4a'])
  estalla(34, 20, 6, ['#fffbe0', '#8fe6cc', '#3fc49a'])
  estalla(35, 5, 4, ['#fffbe0', '#ffb0d4', '#e86aa8'])
})
export const PEZ = dibujar((l) => {
  l.forma([[7, 14], [15, 6], [27, 5], [36, 12], [28, 20], [15, 20]], '#5f8fc0')
  l.forma([[9, 15], [35, 13], [28, 20], [15, 20]], '#dbe8ee')
  l.forma([[9, 13], [0, 5], [2, 13], [0, 22]], '#3f6a9a')
  l.forma([[16, 6], [21, 0], [27, 5]], '#3f6a9a')
  l.forma([[19, 20], [21, 25], [25, 20]], '#3f6a9a')
  l.caja(30, 9, 3, 3, '#fbf8f0')
  l.caja(31, 10, 2, 2, PELO)
  for (let y = 7; y < 18; y++) l.punto(27 - Math.abs(y - 12) * 0.3, y, '#3f6a9a')
  for (const [x, y] of [[14, 10], [18, 8], [18, 12], [22, 10]] as const) l.linea([x, y], [x + 1, y + 1], '#8fb8dc')
  l.linea([34, 14], [36, 13], PELO)
})
export const DORADO = dibujar((l) => {
  const [a, c, o] = ['#f4b63c', '#ffe58a', '#c4741e']
  l.forma([[12, 14], [3, 4], [5, 13], [1, 17], [8, 18], [5, 26]], '#ff9a3c')
  l.linea([5, 8], [10, 13], c)
  l.linea([4, 17], [10, 16], c)
  l.forma([[10, 14], [17, 6], [27, 5], [35, 12], [28, 21], [17, 21]], a)
  l.forma([[14, 16], [34, 13], [28, 21], [17, 21]], c)
  l.forma([[16, 7], [22, 0], [29, 6]], '#ff9a3c')
  l.forma([[19, 21], [20, 27], [26, 21]], '#ff9a3c')
  l.caja(29, 9, 3, 3, '#fffbe8')
  l.caja(30, 10, 2, 2, PELO)
  for (let y = 7; y < 19; y++) l.punto(26 - Math.abs(y - 12) * 0.3, y, o)
  for (const [x, y] of [[15, 10], [19, 8], [19, 12], [22, 10], [16, 14]] as const) l.linea([x, y], [x + 1, y + 1], c)
  for (const [x, y] of [[39, 4], [37, 23], [12, 2]] as const) { l.linea([x - 2, y], [x + 2, y], '#fff6d0'); l.linea([x, y - 2], [x, y + 2], '#fff6d0') }
})
export const BOTA = dibujar((l) => {
  const [m, c, o] = ['#8a6240', '#b08458', '#5a3c26']
  l.caja(11, 2, 12, 17, m)
  l.caja(12, 4, 3, 14, c)
  l.caja(10, 1, 14, 3, o)
  l.forma([[11, 17], [23, 17], [33, 20], [35, 25], [11, 25]], m)
  l.linea([25, 19], [31, 21], c, 2)
  l.caja(10, 25, 26, 3, '#2f2622')
  l.caja(16, 24, 3, 2, '#2f2622')
  for (const y of [7, 10, 13, 16]) l.linea([18, y], [23, y + 1], '#e6e0d0')
  // Gotea, y lleva un alga.
  l.linea([22, 1], [27, 5], '#4f9a5a', 2)
  l.linea([27, 5], [27, 11], '#4f9a5a', 2)
  for (const [x, y] of [[7, 20], [5, 26], [38, 27], [7, 30]] as const) l.linea([x, y], [x, y + 2], '#6fb0dc')
})
/** El mismo, enroscado y del color que toque: estirado mide tres veces lo que cabe. */
export const dragonDe = ({ borde: b, lomo: m, escama: e, panza: p, crin: [, crin, crin2] }: Tinte): Dibujo => dibujar((l) => {
  const camino = (u: number): Xy => {
    const a = -0.5 + u * 5.1
    return [19 + Math.cos(a) * (13.5 - u * 3) - u * 2, 19 + Math.sin(a) * (10 - u * 2.5) + u * 2.5]
  }
  for (const pasada of [1, 0]) for (let u = 1; u >= 0; u -= 0.004) {
    const [x, y] = camino(u)
    const r = 3 * (1 - u * 0.72) + pasada
    const a = -0.5 + u * 5.1
    for (let j = -r; j <= r; j += 0.5) l.punto(x + Math.cos(a) * j, y + Math.sin(a) * j, pasada ? b : j < -r * 0.25 ? p : Math.floor(u * 60) % 3 === 0 ? e : m)
  }
  for (let u = 0.04; u < 0.9; u += 0.075) { const [x, y] = camino(u); const a = -0.5 + u * 5.1; const r = 4 * (1 - u * 0.6); l.linea([x + Math.cos(a) * r, y + Math.sin(a) * r], [x + Math.cos(a - 0.4) * (r + 2), y + Math.sin(a - 0.4) * (r + 2)], crin) }
  const [cx, cy] = camino(1)
  for (const [dx, dy] of [[4, -3], [5, 0], [4, 3]] as const) l.linea([cx, cy], [cx + dx, cy + dy], crin2)
  // La cabeza, arriba y mirando a la derecha.
  for (const [x, y] of [[21, 3], [19, 7], [20, 11]] as const) l.linea([27, 8], [x, y], crin, 2)
  for (const [x, y] of [[22, 4], [20, 8]] as const) l.linea([27, 8], [x, y], crin2)
  l.arte(24, 0, `
.h.....h.........
.hg....hg........
..hg...hg........
...gg..gg........
....dddddd.......
...dcccccdddd.dd.
..dccwwccccccdeed
..dccwkccceccccad
.dccccccccccccccd
.dcccccccddddddd.
.dbbbbbdwdwdwd...
..dbbbbbdddddd...
...ddbbbbbbbbbd..
.....ddddddddd...`, { h: '#7a4a1e', g: '#f2c04e', d: b, c: m, e, w: '#fffbe8', k: '#1b1626', b: p, a: b })
  l.linea([39, 11], [43, 15], '#f2c04e')
  l.linea([43, 15], [42, 19], '#f2c04e')
  for (const [x, y] of [[9, 30], [27, 29]] as const) { l.linea([x, y - 3], [x + 1, y], m, 2); l.linea([x - 1, y + 2], [x + 3, y + 2], '#f2c04e') }
}, null)
export const DRAGON = dragonDe(TINTES.despejado)
export const CRUCERO = dibujar((l) => {
  const [w, v, s] = ['#f6f4ec', '#5f7f95', '#c9d2d8']
  l.forma([[0, 18], [43, 18], [38, 27], [4, 27]], '#2f5f8f')
  l.caja(3, 25, 36, 2, '#a83a34')
  l.caja(3, 13, 36, 5, w)
  l.caja(6, 8, 29, 5, w)
  l.caja(10, 4, 20, 4, w)
  l.linea([4, 17], [38, 17], s)
  for (let x = 5; x < 37; x += 3) l.caja(x, 14, 2, 2, v)
  for (let x = 8; x < 33; x += 3) l.caja(x, 10, 2, 2, v)
  for (let x = 12; x < 28; x += 3) l.punto(x, 6, v)
  l.caja(31, 9, 4, 2, '#2c3f54')
  for (const x of [13, 21]) { l.caja(x, 0, 5, 4, '#d8483f'); l.caja(x, 2, 5, 1, w) }
  for (let x = 7; x < 36; x += 5) l.caja(x, 18, 3, 1, '#e8923c')
  for (let x = 6; x < 38; x += 4) l.punto(x, 22, '#cfe6ee')
  for (let x = 0; x < 44; x++) for (let j = 0; j < 3; j++) l.punto(x, 27 + j + (x % 6 < 3 ? 1 : 0), j ? MAR : MAR2)
})
export const DELFIN = dibujar((l) => {
  const [d, w, o] = ['#7fa6c4', '#e2eef0', '#5a82a4']
  l.forma([[16, 5], [11, -1], [23, 3]], o)
  l.forma([[31, 14], [36, 13], [40, 21], [38, 23], [33, 19]], d)
  l.linea([33, 19], [38, 23], w)
  for (const pasada of [0, 1]) for (let u = 0; u <= 1; u += 0.01) {
    const a = Math.PI * (1.02 - u * 0.86)
    const [x, y] = [19 + Math.cos(a) * 15, 20 - Math.sin(a) * 15]
    const r = 5 * Math.sin(Math.PI * Math.min(1, u * 0.7 + 0.09)) ** 0.8
    for (let j = -r; j <= r; j += 0.5) if (!pasada || j < -r * 0.35) l.punto(x + Math.cos(a) * j, y - Math.sin(a) * j, pasada ? w : d)
  }
  l.caja(33, 11, 2, 2, PELO)
  l.forma([[5, 18], [-1, 14], [0, 20], [2, 26], [8, 21]], o)
  l.forma([[25, 11], [19, 20], [29, 14]], o)
  mar(l, 26, 0, 44)
  for (const [x, y] of [[6, 25], [2, 23], [10, 23], [40, 25], [35, 25]] as const) l.caja(x, y, 2, 2, ESPUMA)
}, '#16364f')
export const COMETA = dibujar((l) => {
  l.forma([[24, -1], [34, 9], [24, 9]], '#f0c04e')
  l.forma([[24, -1], [24, 9], [13, 9]], '#d8483f')
  l.forma([[13, 9], [24, 9], [24, 23]], '#2f8f8a')
  l.forma([[24, 9], [35, 9], [24, 23]], '#fbf3e6')
  l.linea([24, 0], [24, 22], '#6b4630')
  l.linea([14, 9], [33, 9], '#6b4630')
  let antes: Xy = [24, 22]
  for (let k = 1; k <= 20; k++) { const p: Xy = [24 - k * 0.9, 22 + k * 0.42 + Math.sin(k * 0.7) * 1.8]; l.linea(antes, p, '#cfc6b4'); antes = p; if (k % 6 === 4) for (const s of [-1, 1]) l.caja(Math.round(p[0]) + s * 2 - 1, Math.round(p[1]) - 1 + s, 2, 2, k < 6 ? '#d8483f' : k < 14 ? '#f0c04e' : '#2f8f8a') }
})
export const OVNI = dibujar((l) => {
  for (let y = 14; y < 31; y++) for (let x = -3 - (y - 14) * 0.55; x <= 3 + (y - 14) * 0.55; x++) l.punto(21 + Math.round(x), y, (Math.round(x) + y) % 2 ? '#a8d84a' : '#6f9a3c')
  l.elipse(21, 5, 7, 5, '#7fd8c8')
  l.elipse(18, 3, 2, 1.4, '#e0fff8')
  l.elipse(21, 10, 18, 3.4, '#b8bcd0')
  l.elipse(21, 12, 13, 2, '#7a7c94')
  l.elipse(21, 9, 15, 1.2, '#dcdfec')
  for (const [i, x] of [6, 13, 21, 29, 36].entries()) l.caja(x - 1, 10, 2, 2, i % 2 ? '#ffd35c' : '#ff6f6a')
  // La oveja, a medio camino.
  l.elipse(21, 23, 5, 3, '#fbf8f0')
  l.caja(25, 20, 4, 4, '#4a4048')
  l.punto(27, 21, '#fbf8f0')
  for (const x of [17, 20, 23]) l.linea([x, 26], [x - 1, 28], '#4a4048')
})
