import { pintarFigura } from '../boqueron/figura'
import type { Cuadro, Piernas } from '../boqueron/trayecto'
import { paleta, persona, pisar, salpica, SUELO, suave, tramo, vecino } from '../elenco'
import { retratar, type Punto } from '../plumas'
import { suerte } from '../rejilla'
import { seco, type Sorpresa } from '../sorpresa'

const [BREA, HONDA, BRILLO, REFLEJO, OJO, PUPILA, LATA, TAPA] = ['#2c2a34', '#17151d', '#55586a', '#8d95a8', '#ffb03c', '#5a1c14', '#c9ced8', '#8d99a6']

/**
 * Don Chapapote: un pegote de brea que se cree el dueño del puerto. Lleva de corona una lata abierta.
 * `alto`, cuánto asoma; `brazo`, de -1 (atrás) a 1 (golpea); `lio`, cuántas vueltas de sedal lleva encima.
 */
function villano(p: Punto, x: number, base: number, alto: number, t: number, { brazo = 0, enfado = 0, lio = 0 }): void {
  const H = 32
  const ancho = (j: number) => {
    const u = j / H
    return (u < 0.35 ? 9 * Math.sqrt(1 - ((0.35 - u) / 0.35) ** 2) + 2 : 11 + (u - 0.35) * 8) + Math.sin(j * 0.55 + t * 0.14) * 1 - lio * 0.8
  }
  const techo = base - alto
  const punto = (a: number, b: number, c: string) => b <= base && p(a, b, c)
  // Los brazos: chorretones gordos que acaban en puño.
  for (const lado of [-1, 1]) {
    const golpe = lado === -1 ? brazo : -Math.abs(brazo) * 0.3
    const [hx, hy] = [x + lado * 10, techo + 15]
    const [mx, my] = [hx + lado * (9 + Math.max(0, golpe) * 13), hy + 4 - (golpe < 0 ? -golpe * 20 : golpe * -3) + Math.sin(t * 0.13 + lado) * 1.5]
    const [cx, cy] = [hx + lado * 8, hy + (golpe < 0 ? 2 : -9)]
    for (const pasada of [1, 0]) for (let k = 0; k <= 1; k += 0.04) {
      const [a, b] = [(1 - k) ** 2 * hx + 2 * k * (1 - k) * cx + k * k * mx, (1 - k) ** 2 * hy + 2 * k * (1 - k) * cy + k * k * my]
      const r = (k > 0.8 ? 3.4 : 2.4) + pasada
      for (let j = -r; j <= r; j += 0.7) for (let i = -r; i <= r; i += 0.7) if (i * i + j * j <= r * r) punto(a + i, b + j, pasada ? HONDA : i + j < -r * 0.7 ? BRILLO : BREA)
    }
  }
  for (const pasada of [1, 0])
    for (let j = pasada ? -1 : 0; j <= H + 8; j++) {
      const r = ancho(Math.max(0, j)) + pasada
      for (let i = -Math.round(r); i <= r; i++) punto(x + i, techo + j, pasada ? HONDA : i < -r * 0.55 && i > -r * 0.85 && j > 3 ? BRILLO : i > r * 0.7 ? HONDA : BREA)
    }
  // Brillos de aceite y goterones que resbalan.
  for (let n = 0; n < 5; n++) {
    const y = techo + 8 + ((t * 0.25 + n * 9) % 26)
    for (let k = 0; k < 3; k++) punto(x - 7 + n * 3.5, y + k, k ? BRILLO : REFLEJO)
  }
  // Ojos con el ceño fruncido y una boca con dientes de sierra.
  for (const lado of [-1, 1]) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
    if (Math.abs(i) + Math.abs(j) > 3 || j < -1 + (enfado ? (i * lado < 0 ? 1 : 0) : 0)) continue
    punto(x + lado * 4 + i, techo + 10 + j, lio > 2 ? (i === j || i === -j ? OJO : BREA) : Math.abs(i) < 1 && j >= 0 ? PUPILA : OJO)
  }
  const abre = 2 + Math.round((enfado + Math.sin(t * 0.2) * 0.3) * 1.5)
  for (let i = -5; i <= 5; i++) for (let j = 0; j < abre; j++) punto(x + i, techo + 16 + j - (Math.abs(i) > 3 ? 1 : 0), j === 0 && i % 2 === 0 ? '#f4efe2' : '#7a2a1e')
  // La lata.
  for (let j = 0; j < 4; j++) for (let i = -5; i <= 5; i++) punto(x + i, techo - 1 - j, j === 3 && i % 2 ? HONDA : i < -2 ? '#f0f2f4' : i > 3 ? TAPA : j === 1 ? '#d8483f' : LATA)
  for (let k = 0; k < 5; k++) punto(x + 5 + k * 0.7, techo - 4 - k, TAPA)
  // El sedal que le va dando vueltas.
  for (let n = 0; n < Math.floor(lio); n++) for (let i = -12; i <= 12; i++) punto(x + i, techo + 13 + n * 5 + Math.round(Math.sin(i * 0.25 + n) * 1.2), '#ffffff')
}

const pelea: Sorpresa = {
  id: 'pelea', nombre: 'El Boquerón contra Don Chapapote', nivel: 'muy-raro', arriba: 0, tambien: () => ['enmascarado'],
  retrato: retratar(58, 48, (p) => villano(p, 29, 46, 40, 4, { brazo: 0.2, enfado: 1 })),
  puede: seco,
  montar(l) {
    const color = paleta(l, l.noche ? 0.75 : 0.2)
    const suyo = paleta(l, l.noche ? 0.85 : 0.4)
    const blanco = color('#f2fbfa')
    const gente = Array.from({ length: 8 }, (_, i) => persona(l, vecino(l, 140 + i)))
    const mundo = (x: number) => x - l.origen
    const cx = mundo(574)
    const agua = 113
    const suelo = SUELO - 3
    const techo = (x: number) => (l.cima(x)?.y ?? 84) - 4
    // Sus sitios: el paseo, un tejado, la muralla y otra vez el paseo.
    const A = { x: mundo(528), y: suelo }
    const B = { x: mundo(612), y: techo(612) }
    const C = { x: mundo(536), y: techo(536) }
    // Sale del agua · llega el héroe · tres pegotes · un puñetazo · lo lía con el sedal · se deshincha · saludo.
    const T = { sale: 60, llega: 112, tira: 232, golpe: 300, lia: 400, cae: 462, saluda: 560, fin: 620 }
    const PEGOTES = [{ t: 122, de: A, a: B }, { t: 160, de: B, a: C }, { t: 198, de: C, a: A }] as const
    const VUELA = 18
    const arco = (k: number, a: { x: number; y: number }, b: { x: number; y: number }, alto: number) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k - Math.sin(k * Math.PI) * alto })
    interface Estampa { x: number; y: number; mira: 1 | -1; piernas: Piernas; detras?: boolean; cana?: readonly [number, number]; sedal?: Cuadro['sedal']; inclina?: number }
    // De dónde se cuelga: el punto más alto de verdad en ese trozo de la ciudad. Nunca un sitio del aire.
    const gancho = (desde: number, hasta: number) => {
      let mejor = { x: mundo(desde), y: Infinity }
      for (let x = desde; x <= hasta; x++) {
        const c = l.cima(x)
        if (c?.gancho && c.y < mejor.y) mejor = { x: mundo(x), y: c.y }
      }
      return mejor
    }
    const G = gancho(499, 508)
    /** El tejado por el que asoma al llegar y por el que se marcha. */
    const R = { x: mundo(457), y: techo(457) }
    const B2 = { x: A.x - 14, y: suelo }
    /** Colgado de G. `angulo` 0 es justo debajo, y a la izquierda es negativo. */
    const colgado = (angulo: number, largo: number) => ({ x: G.x + Math.sin(angulo) * largo, y: G.y + Math.cos(angulo) * largo })
    const alzado = (t: number) => 40 * suave(tramo(t, 30, T.sale + 10)) * (1 - suave(tramo(t, T.cae - 26, T.cae + 14)) * 0.86)
    const arrastrado = (t: number) => (t > T.lia ? tramo(t, T.lia + 14, T.cae) * 9 : 0)
    const heroe = (t: number): Estampa | null => {
      if (t < T.sale) return null
      if (t < T.sale + 20) {
        // Asoma por detrás de un tejado y lanza el sedal.
        const k = suave(tramo(t, T.sale, T.sale + 10))
        const lanza = tramo(t, T.sale + 13, T.sale + 20)
        return { x: R.x, y: R.y + (1 - k) * 9, mira: 1, piernas: k < 1 ? 'pie' : 'cuclillas', detras: k < 1, ...(lanza > 0 && { sedal: { x: R.x + (G.x - R.x) * lanza, y: R.y - 5 + (G.y - R.y + 5) * lanza, flojo: 3, firme: false } }) }
      }
      if (t < T.llega) {
        // Se columpia recogiendo hilo, para no rozar el paseo, y se suelta al subir.
        const SUELTA = 0.8
        const k = tramo(t, T.sale + 20, T.llega - 2)
        const v = suave(Math.min(1, k / SUELTA))
        const [sale, largo] = [Math.atan2(R.x - G.x, R.y - G.y), Math.hypot(R.x - G.x, R.y - G.y)]
        const enElAire = colgado(sale + (0.6 - sale) * v, largo + (29 - largo) * Math.min(1, v * 1.6))
        if (k < SUELTA) return { ...enElAire, mira: 1, piernas: v < 0.5 ? 'atras' : 'delante', inclina: -0.4, sedal: { ...G, flojo: 0, firme: true } }
        return { ...arco((k - SUELTA) / (1 - SUELTA), enElAire, A, 7), mira: 1, piernas: 'encogidas' }
      }
      if (t < T.tira) {
        // Esquiva cada pegote en el último momento.
        let donde: { x: number; y: number } = A
        for (const g of PEGOTES) {
          const salta = g.t + VUELA - 5
          if (t >= salta && t < salta + 16) {
            const k = (t - salta) / 16
            return { ...arco(k, g.de, g.a, 24), mira: g.a.x > g.de.x ? 1 : -1, piernas: k < 0.3 ? 'atras' : k < 0.75 ? 'encogidas' : 'delante' }
          }
          if (t >= salta) donde = g.a
        }
        return { ...donde, mira: donde.x < cx ? 1 : -1, piernas: t % 20 < 10 ? 'cuclillas' : 'pie' }
      }
      if (t < T.golpe) {
        // El puño lo coge: sale despedido, se queda pegado un momento y se sacude la brea.
        const k = tramo(t, T.tira + 24, T.tira + 40)
        const lejos = { x: A.x - 34, y: suelo }
        if (k === 0) return { ...A, mira: 1, piernas: 'cuclillas' }
        if (k < 1) return { ...arco(k, A, lejos, 14), mira: 1, piernas: 'encogidas', inclina: k * 2 - 1 }
        const sacude = t < T.golpe - 8 ? (t % 6 < 3 ? 1 : 0) : 0
        return { x: lejos.x + sacude, y: suelo, mira: 1, piernas: 'cuclillas' }
      }
      if (t < T.lia) {
        // Engancha la lata y da tres vueltas por encima y por debajo.
        const k = tramo(t, T.golpe + 10, T.lia)
        const lejos = { x: A.x - 34, y: suelo }
        const ancla = { x: cx, y: agua - 38, flojo: 0, firme: true }
        if (t < T.golpe + 10) return { ...lejos, mira: 1, piernas: 'pie', sedal: { ...ancla, x: lejos.x + (cx - lejos.x) * tramo(t, T.golpe, T.golpe + 9), y: suelo - 5 + (ancla.y - suelo + 5) * tramo(t, T.golpe, T.golpe + 9), flojo: 4, firme: false } }
        const giro = Math.PI * 0.92 + k * Math.PI * 6
        const entra = Math.min(1, k * 6)
        const orbita = { x: cx + Math.cos(giro) * 31, y: agua - 24 + Math.sin(giro) * 17 }
        const pos = { x: lejos.x + (orbita.x - lejos.x) * entra, y: lejos.y + (orbita.y - lejos.y) * entra }
        return { ...pos, mira: Math.sin(giro) < 0 ? 1 : -1, piernas: 'atras', inclina: Math.cos(giro) * 0.6, sedal: { x: cx + Math.cos(giro) * 9, y: agua - 24, flojo: 0, firme: true } }
      }
      if (t < T.cae) {
        // Tira con todas sus fuerzas.
        const k = tramo(t, T.lia, T.lia + 14)
        const pos = arco(k, { x: cx - 31, y: agua - 20 }, A, 12)
        return { ...pos, x: pos.x - (k === 1 ? tramo(t, T.lia + 14, T.cae) * 14 : 0), mira: -1, piernas: k < 1 ? 'encogidas' : t % 8 < 4 ? 'zancada' : 'cruce', inclina: k === 1 ? 0.7 : 0, cana: [3, -5], sedal: { x: cx - arrastrado(t) - 6, y: agua - Math.min(14, alzado(t) * 0.45), flojo: 0, firme: true } }
      }
      if (t < T.saluda) return { ...B2, mira: t % 60 < 30 ? 1 : -1, piernas: 'pie' }
      // Y se va por donde ha venido: se cuelga, salta al tejado y desaparece por detrás.
      const s = t - T.saluda
      const lanza = tramo(s, 0, 7)
      if (lanza < 1) return { ...B2, mira: -1, piernas: 'cuclillas', sedal: { x: B2.x + (G.x - B2.x) * lanza, y: B2.y - 5 + (G.y - B2.y + 5) * lanza, flojo: 3, firme: false } }
      const k = tramo(s, 7, 27)
      const v = suave(k)
      const [sale, largo] = [Math.atan2(B2.x - G.x, B2.y - G.y), Math.hypot(B2.x - G.x, B2.y - G.y)]
      const enElAire = colgado(sale + (-1.15 - sale) * v, largo + (28 - largo) * Math.min(1, v * 1.8))
      if (k < 1) return { ...enElAire, mira: -1, piernas: v < 0.5 ? 'atras' : 'delante', inclina: 0.4, sedal: { ...G, flojo: 0, firme: true } }
      const salto = tramo(s, 27, 37)
      if (salto < 1) return { ...arco(salto, enElAire, R, 8), mira: -1, piernas: 'encogidas' }
      const baja = tramo(s, 47, 57)
      return baja < 1 ? { x: R.x, y: R.y + suave(baja) * 9, mira: s < 44 ? 1 : -1, piernas: 'pie', detras: baja > 0 } : null
    }
    return {
      dura: T.fin,
      pintar(p, t) {
        const visto = Math.min(1, (T.fin - t) / 14)
        // La gente corre a apartarse, y al final vuelve a aplaudir.
        gente.forEach((quien, i) => {
          const sitio = i < 4 ? cx - 78 - i * 7 : cx + 56 + (i - 4) * 7
          const huye = tramo(t, 24, 64)
          const lado = i < 4 ? -1 : 1
          const x = sitio - lado * (1 - huye) * 30 - lado * 14 * tramo(t, T.cae + 8, T.cae + 50)
          const fiesta = t > T.cae + 20
          pisar(p, quien(fiesta ? 'brazos' : huye > 0 && huye < 1 ? (t % 4 < 2 ? 'corre' : 'corre2') : t > T.tira && t < T.golpe ? 'brazos' : 'quieto', lado < 0), x, Math.min(1, t / 14, visto), fiesta ? Math.abs(Math.sin(t * 0.3 + i)) * 2 : 0)
        })
        // Burbujas negras antes de que salga nada.
        if (t < T.sale + 6) for (let n = 0; n < 14; n++) {
          const k = (t + n * 5) % 16
          p.punto(cx - 13 + ((n * 7) % 27), agua - k * 0.3, k < 11 ? color(n % 3 ? BREA : BRILLO) : blanco)
        }
        const sube = suave(tramo(t, 30, T.sale + 10))
        const menguado = tramo(t, T.cae - 26, T.cae + 14)
        const alto = alzado(t)
        const lio = t < T.golpe + 14 ? 0 : Math.min(3.9, tramo(t, T.golpe + 14, T.lia) * 4)
        const cerca = arrastrado(t)
        let brazo = Math.sin(t * 0.08) * 0.15
        for (const g of PEGOTES) if (t >= g.t - 12 && t < g.t + 10) brazo = t < g.t ? -tramo(t, g.t - 12, g.t) : 0.5 * (1 - tramo(t, g.t, g.t + 10))
        if (t >= T.tira && t < T.tira + 52) brazo = t < T.tira + 18 ? -tramo(t, T.tira, T.tira + 18) : 1.55 * (1 - tramo(t, T.tira + 34, T.tira + 52))
        const huido = tramo(t, T.cae + 16, T.saluda - 6)
        if (sube > 0 && t < T.cae + 14) villano((a, b, c) => p.punto(a, b, color(c)), Math.round(cx - cerca + (lio >= 3 ? Math.sin(t * 0.9) : 0)), agua, alto, t, { brazo: lio ? 0 : brazo, enfado: t > T.llega ? 1 : 0, lio: menguado > 0.4 ? 0 : lio })
        else if (t >= T.cae + 14 && huido < 1) {
          // Lo que queda de él: un pegotito con ojos que huye nadando, y la lata flotando.
          const x = cx - cerca + huido * 74
          for (let j = 0; j < 4; j++) for (let i = -3 + (j === 0 ? 1 : 0); i <= 3 - (j === 0 ? 1 : 0); i++) p.punto(x + i, agua - 3 + j - (t % 10 < 5 ? 1 : 0), color(BREA), false)
          for (const i of [0, 2]) p.punto(x + i, agua - 2 - (t % 10 < 5 ? 1 : 0), color(OJO))
          for (let n = 1; n < 6; n++) if ((n + Math.floor(t / 2)) % 3) p.punto(x - 3 - n * 2, agua + 1, blanco)
        }
        if (t >= T.cae + 14) for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) p.punto(cx - cerca + 6 + i, agua + 3 + j + (Math.sin(t * 0.12) > 0 ? 1 : 0), color(j === 1 ? '#d8483f' : LATA))
        // La espuma a su alrededor.
        if (sube > 0 && t < T.cae + 20) for (let n = -17; n <= 17; n++) if ((n * 3 + Math.floor(t / 3)) % 4) p.punto(cx - cerca + n * (1 - menguado * 0.6), agua + 1 + (Math.sin(n + t * 0.2) > 0.4 ? 1 : 0), blanco)
        for (const d of [-8, 0, 8]) {
          salpica(p, cx + d, agua, t - 34 - Math.abs(d), blanco, 2)
          salpica(p, cx - cerca + d, agua, t - T.cae - Math.abs(d) / 2, color(d ? BREA : '#f2fbfa'), 2.6)
        }
        // Los pegotes, y las manchas que dejan un rato.
        for (const [i, g] of PEGOTES.entries()) {
          const k = (t - g.t) / VUELA
          const desde = { x: cx - 22, y: agua - 30 }
          if (k >= 0 && k < 1) {
            const { x, y } = arco(k, desde, g.de, 20)
            for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (a * a + b * b < 7) p.punto(x + a, y + b, color(a + b < -1 ? BRILLO : BREA))
          }
          const queda = t - g.t - VUELA
          if (queda >= 0 && queda < 120) for (let n = 0; n < 22; n++) {
            const abre = Math.min(1, queda / 5)
            const [a, b] = [(suerte(n, i) - 0.5) * 13 * abre, suerte(n, i + 5) * 5 - (queda < 8 ? Math.sin((queda / 8) * Math.PI) * 6 * suerte(n, i + 9) : 0)]
            if (n / 22 < (120 - queda) / 60) p.punto(g.de.x + a, g.de.y + 2 + b * 0.6 + Math.min(4, queda * 0.03 * suerte(n, 8)), color(n % 5 ? BREA : BRILLO))
          }
        }
        const h = heroe(t)
        if (!h) return
        const cana = h.cana ?? (h.sedal ? [Math.sign(h.sedal.x - h.x || 1) * 2, h.sedal.y < h.y ? -4 : -2] : [h.mira * 3, -4])
        const vaiven = Math.sin(t * 0.21) + 0.5 * Math.sin(t * 0.47)
        const c: Cuadro = { x: h.x, y: h.y, mira: h.mira, inclina: h.inclina ?? 0, piernas: h.piernas, sedal: h.sedal ?? null, cana: [h.x + cana[0], h.y - 1 + cana[1]], capa: [h.x - h.mira * 5, h.y + 2 + vaiven] }
        pintarFigura((x, y, tono) => p.punto(x, y, suyo(tono), h.detras), c)
        // Pegado: brea por encima hasta que se sacude.
        if (t > T.tira + 36 && t < T.golpe - 6) for (let n = 0; n < 12; n++) if (n / 12 < tramo(t, T.golpe - 6, T.tira + 40)) p.punto(h.x - 2 + (n % 5), h.y - 1 + Math.floor(n / 3), color(BREA))
        // El peñazo del puño contra el paseo levanta polvo.
        const polvo = t - T.tira - 22
        if (polvo > 0 && polvo < 20) for (let n = 0; n < 16; n++) p.punto(A.x + 2 + (n - 8) * (0.5 + polvo * 0.16), SUELO - Math.sin((polvo / 20) * Math.PI) * 6 * suerte(n, 3), color(n % 2 ? '#d9c8a4' : '#efe6d2'))
      },
    }
  },
}
export default pelea
