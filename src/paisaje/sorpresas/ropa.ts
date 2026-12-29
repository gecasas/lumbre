import { colorear, conBorde, dibujo } from '../dibujos'
import { empaquetar, hex } from '../rejilla'
import { presencia, type Sorpresa } from '../sorpresa'

const COLORES = { p: '#6b4630', c: '#e8b48c', t: '#5f8f6a', b: '#33415c', v: '#c9507a', h: '#e9dcc0', a: '#f4efe2', d: '#e2b25e', e: '#6fa8c9', f: '#d9705a' }
const VECINA = ['.pp.\n.cc.\ntttc\nttt.\nvvv.\nvvv.\nc.c.', '.ppc\n.ccc\nttt.\nttt.\nvvv.\nvvv.\nc.c.'].map((a) => conBorde(dibujo(a, COLORES)))
const PRENDAS = ['aaaa\naaaa\naaaa\naaaa', 'd.d\nddd\n.d.\n.d.', 'eee\ne.e\ne.e\ne.e\ne.e', 'ffff\n.ff.\n.ff.\n.ff.', 'aa\naa\n.a'].map((a) => dibujo(a, COLORES))
const retrato = conBorde(dibujo(
  `
h.................h
hhhhhhhhhhhhhhhhhhh
h.aaaa.d.d..eee...h
h.aaaa.ddd..e.e.pph
h.aaaa..d...e.e.cch
h.aaaa..d...e.etttt
h...........e.e.tth
h...............vvh
h...............vvh
h...............c.c`,
  COLORES,
))

const ropa: Sorpresa = {
  id: 'ropa', nombre: 'Alguien tiende la ropa', nivel: 'cotidiano', zona: 'tejados', retrato, arriba: 52,
  puede: (m) => !m.noche && m.hora >= 9 && ['despejado', 'nuboso'].includes(m.tiempo),
  montar({ origen, tinte, tejado }) {
    const LARGO = 25
    // La azotea más llana de las casas junto a la Farola.
    let mejor = { x: 590, y: 75, salto: Infinity }
    for (let x = 590; x <= 630; x++) {
      const filas = Array.from({ length: LARGO }, (_, i) => tejado(x + i))
      const y = Math.min(...filas)
      const salto = filas.reduce((n, f) => n + f - y, 0)
      if (salto < mejor.salto) mejor = { x, y, salto }
    }
    const x0 = mejor.x - origen
    const { y } = mejor
    const vecina = VECINA.map((d) => colorear(d, tinte))
    const prendas = PRENDAS.map((d) => colorear(d, tinte))
    const palo = empaquetar(tinte(hex(COLORES.h)))
    const [TARDA, SECA] = [26, 200]
    const tendido = TARDA * PRENDAS.length
    const dura = tendido * 2 + SECA
    return {
      dura,
      pintar(p, t) {
        const como = { presencia: presencia(t, dura, 10) }
        if (como.presencia > 0.5) {
          for (const x of [x0, x0 + LARGO - 1]) p.linea(x, y - 10, x, tejado(x + origen) - 1, palo)
          p.linea(x0, y - 9, x0 + LARGO - 1, y - 9, palo)
        }
        const recoge = t >= tendido + SECA
        const puestas = recoge ? PRENDAS.length - 1 - Math.floor((t - tendido - SECA) / TARDA) : Math.floor(t / TARDA)
        prendas.forEach((d, i) => i < puestas && p.poner(d, x0 + 2 + i * 5 - (i === 4 ? -1 : 0), y - 8 + (Math.sin(t * 0.2 + i * 1.3) > 0.55 ? 1 : 0), como))
        if (t < tendido + 8 || recoge) p.poner(vecina[Math.floor(t / 6) % 2]!, x0 + 1 + Math.max(0, Math.min(4, puestas)) * 5, y - 8, como)
      },
    }
  },
}
export default ropa
