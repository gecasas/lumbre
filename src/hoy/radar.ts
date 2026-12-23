/** Dibujo de la rueda en píxeles: líneas rectas a saltos, como el resto de la app, y nada de bordes suavizados. */
type Punto = readonly [number, number]
export interface Radar {
  rejilla: string
  relleno: string
  contorno: string
  vertices: Punto[]
  /** Dónde va el nombre de cada eje. */
  nombres: Punto[]
}

const punto = (i: number, n: number, radio: number, centro: number): Punto => {
  const angulo = (i / n) * 2 * Math.PI - Math.PI / 2
  return [Math.round(centro + Math.cos(angulo) * radio), Math.round(centro + Math.sin(angulo) * radio)]
}

/** Bresenham: los píxeles que toca la recta entre dos puntos. */
export function recta([x0, y0]: Punto, [x1, y1]: Punto): Punto[] {
  const [dx, dy] = [Math.abs(x1 - x0), -Math.abs(y1 - y0)]
  const [px, py] = [Math.sign(x1 - x0), Math.sign(y1 - y0)]
  const salida: Punto[] = []
  let [x, y, error] = [x0, y0, dx + dy]
  for (;;) {
    salida.push([x, y])
    if (x === x1 && y === y1) return salida
    const doble = 2 * error
    if (doble >= dy) { error += dy; x += px }
    if (doble <= dx) { error += dx; y += py }
  }
}

const poligono = (p: readonly Punto[]): Punto[] => p.flatMap((a, i) => recta(a, p[(i + 1) % p.length]!))
const trazo = (celdas: readonly Punto[]): string => [...new Set(celdas.map(([x, y]) => `M${x} ${y}h1v1h-1z`))].join('')

/** Lo de dentro, por filas: entre cada par de cruces. */
function rellenar(p: readonly Punto[]): string {
  let salida = ''
  const ys = p.map(([, y]) => y)
  for (let y = Math.min(...ys); y <= Math.max(...ys); y++) {
    const cruces = p.flatMap(([ax, ay], i) => {
      const [bx, by] = p[(i + 1) % p.length]!
      const m = y + 0.5
      return ay <= m !== by <= m ? [ax + ((m - ay) / (by - ay)) * (bx - ax)] : []
    }).sort((a, b) => a - b)
    for (let i = 0; i + 1 < cruces.length; i += 2) {
      const [a, b] = [Math.round(cruces[i]!), Math.round(cruces[i + 1]!)]
      if (b > a) salida += `M${a} ${y}h${b - a}v1h${a - b}z`
    }
  }
  return salida
}

/** `valores`, de 0 a 1, en el orden de los ejes: el primero arriba y los demás como las agujas del reloj. */
export function dibujarRadar(valores: readonly number[], radio: number, margen: number): Radar {
  const n = valores.length
  const centro = radio + margen
  const anillo = (parte: number) => Array.from({ length: n }, (_, i) => punto(i, n, radio * parte, centro))
  const vertices = valores.map((v, i) => punto(i, n, radio * Math.max(v, 0.04), centro))
  return {
    rejilla: trazo([...[0.25, 0.5, 0.75, 1].flatMap((parte) => poligono(anillo(parte))), ...anillo(1).flatMap((p) => recta([centro, centro], p))]),
    relleno: rellenar(vertices),
    contorno: trazo(poligono(vertices)),
    vertices,
    nombres: Array.from({ length: n }, (_, i) => punto(i, n, radio + 5, centro)),
  }
}
