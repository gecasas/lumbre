import { persona, pisar, salpica, SUELO, tramo, suave, vecino } from '../elenco'
import { AGUA, crearPescador, TIRA } from '../pesca/escena'
import { retratar, type Punto } from '../plumas'
import { seco, type Sorpresa } from '../sorpresa'
import { crearHelicoptero } from '../vehiculos'

const [BORDE, CUERPO, CLARO, VENTOSA, OJO, NEGRO] = ['#6a2138', '#d0566c', '#f0909a', '#ffd9cf', '#fff4d8', '#1d1a24']
/** El manto, la cabeza con los ojos y los brazos que asoman, hasta la línea del agua. */
function pintar(p: Punto, x: number, agua: number, alto: number, t: number, guino: boolean, sombrero: boolean): void {
  const base = agua + 30 - alto
  const punto = (a: number, b: number, c: string) => b <= agua && p(a, b, c)
  // Brazos detrás: nacen a los lados y se enroscan por arriba.
  const brazo = (lado: number, abre: number, largo: number, fase: number) => {
    for (const pasada of [1, 0])
      for (let s = 0; s <= largo; s += 0.5) {
        const u = s / largo
        const bx = x + lado * (6 + abre * Math.sin(u * 1.7)) + Math.sin(t * 0.09 + fase + u * 4) * 3.5 * u
        const by = base + 2 - s * 0.86 + (u > 0.8 ? (u - 0.8) * 22 : 0)
        const r = 2.3 * (1 - u) + 0.6 + pasada * 0.9
        for (let j = -r; j <= r; j += 0.5) punto(bx + j, by, pasada ? BORDE : j * lado < -r * 0.3 && Math.floor(s) % 3 === 0 ? VENTOSA : j * lado > r * 0.4 ? CLARO : CUERPO)
      }
  }
  brazo(-1, 21, 40, 0)
  brazo(1, 21, 38, 2)
  brazo(-1, 11, 25, 4)
  brazo(1, 12, 27, 1)
  // El manto en punta, con sus dos aletas.
  for (const pasada of [1, 0])
    for (let j = 0; j <= 30; j += 0.5) {
      const y = base - 30 + j
      const u = j / 30
      const r = (u < 0.62 ? 8.5 * Math.sin(Math.min(1, u / 0.62) * Math.PI * 0.5) ** 0.8 : 8.5 - Math.sin(((u - 0.62) / 0.38) * Math.PI) * 1.4) + (u > 0.1 && u < 0.34 ? Math.sin(((u - 0.1) / 0.24) * Math.PI) * 6 : 0) + pasada
      for (let i = -r; i <= r; i += 0.5) punto(x + i, y - pasada * (u < 0.1 ? 1 : 0), pasada ? BORDE : i < -r * 0.35 ? CLARO : (Math.floor(x + i) * 3 + Math.floor(y - base) * 5) % 17 === 0 ? CLARO : CUERPO)
    }
  // Ojos enormes.
  for (const lado of [-1, 1])
    for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) {
      if (i * i + j * j > 10) continue
      // El guiño: un ojo se queda en una raya.
      const cerrado = guino && lado === 1
      punto(x + lado * 4.5 + i, base - 7 + j, cerrado ? (j === 0 ? NEGRO : CUERPO) : i * i + j * j > 8 ? BORDE : i >= 0 && i <= 1 && Math.abs(j) <= 1 ? NEGRO : OJO)
    }
  if (sombrero) for (const [j, a] of [[0, 5], [1, 2], [2, 2]] as const) for (let i = -a; i <= a; i++) punto(x + i, base - 30 - j, j === 1 ? '#b8403c' : '#e6cc96')
}

const calamar: Sorpresa = {
  id: 'calamar', nombre: 'El calamar gigante', nivel: 'raro', formas: ['solo', 'con helicóptero'], tambien: (f) => ['pescador', ...(f ? ['helicoptero'] : [])], arriba: 0,
  retrato: retratar(58, 46, (p) => pintar(p, 29, 44, 30, 3, false, true)),
  puede: (m) => seco(m) && m.hora >= 8 && m.hora < 24,
  montar(l) {
    const e = crearPescador(l)
    const { x, quien, color } = e
    const cx = x + 30
    const mirones = Array.from({ length: 5 }, (_, i) => persona(l, vecino(l, 100 + i)))
    const blanco = color('#f2fbfa')
    // Burbujas, sube, se prueba el sombrero, guiña un ojo y se hunde.
    const [BURBUJAS, SUBE, JUEGA, HUNDE] = [64, 44, 190, 50]
    const T = [TIRA + BURBUJAS, TIRA + BURBUJAS + SUBE, TIRA + BURBUJAS + SUBE + JUEGA, TIRA + BURBUJAS + SUBE + JUEGA + HUNDE] as const
    const dura = T[3] + 60
    const linea = AGUA + 5
    const heli = l.forma === 1 ? crearHelicoptero(l, (t) => {
      const v = suave(tramo(t, T[0], T[1] + 30))
      const s = tramo(t, T[2] + 20, dura)
      return { x: -40 + (cx - 60) * v + Math.sin(t * 0.045) * 16 * v + s ** 2 * -(cx + 20), y: 26 + Math.sin(t * 0.08) * 3 }
    }, (t) => (t > T[1] && t < T[3] ? { x: cx, y: 84 } : null)) : null
    return {
      dura,
      pintar(p, t) {
        const visto = Math.min(1, (dura - t) / 14)
        mirones.forEach((m, i) => {
          const v = tramo(t, T[0] + i * 9, T[0] + 60 + i * 9)
          if (v > 0) pisar(p, m(v < 1 ? (t % 8 < 4 ? 'corre' : 'corre2') : (t + i * 7) % 40 < 20 ? 'brazos' : 'senala'), x - 22 - i * 6 - (1 - v) * 46, Math.min(v * 3, visto))
        })
        if (t < TIRA) return e.espera(p, t)
        const k = t - TIRA
        pisar(p, e.cubo, x - 7, visto)
        const quitado = t > T[1] + 34
        if (t < T[0]) {
          // La caña se dobla hasta el agua y el mar hierve.
          pisar(p, quien(k % 6 < 3 ? 'corre' : 'corre2', true), x + Math.round(Math.sin(k * 0.3)))
          e.cana(p, x, 11, [x + 24, linea])
        } else {
          const pose = t < T[1] ? 'brazos' : t < T[2] ? (t % 50 < 30 ? 'culo' : 'brazos') : 'saluda'
          pisar(p, quien(pose, pose === 'culo'), x - Math.min(8, (t - T[0]) * 0.4), visto)
        }
        if (k > 6 && t < T[1] + 10) for (let n = 0; n < 12; n++) {
          const b = (k + n * 7) % 14
          p.punto(cx - 13 + ((n * 11) % 27), linea - b * 0.35, blanco)
          if (b < 5) p.punto(cx - 12 + ((n * 11) % 27), linea - b * 0.35, blanco)
        }
        const alto = 30 * suave(tramo(t, T[0], T[1])) * (1 - suave(tramo(t, T[2], T[3]))) - (t < T[0] || t > T[3] ? 40 : 0)
        if (alto > -30) {
          const mece = Math.sin(t * 0.08) * 1.5
          pintar((a, b, c) => p.punto(a, b, color(c)), Math.round(cx + mece), linea, alto, t, t > T[2] - 40 && t < T[2] - 8, quitado)
          // La espuma alrededor.
          for (let n = -16; n <= 16; n++) if ((n * 3 + Math.floor(t / 3)) % 5) p.punto(cx + n + mece, linea + 1 + (Math.sin(n * 0.8 + t * 0.2) > 0.3 ? 1 : 0), blanco)
        }
        for (const d of [-9, 0, 9]) {
          salpica(p, cx + d, linea, t - T[0] - 6 - Math.abs(d) / 2, blanco, 2.4)
          salpica(p, cx + d, linea, t - T[3] + 16 + Math.abs(d) / 3, blanco, 1.8)
        }
        // Le quita el sombrero: vuela de una cabeza a la otra.
        const vuela = tramo(t, T[1] + 14, T[1] + 34)
        if (vuela > 0 && vuela < 1) for (let n = 0; n < 5; n++) p.punto(x - 6 + vuela * (cx - x + 6) + n - 2, SUELO - 7 - vuela * 24 - Math.sin(vuela * Math.PI) * 8 - (n > 0 && n < 4 ? 1 : 0), color('#e6cc96'))
        heli?.(p, t)
      },
    }
  },
}
export default calamar
