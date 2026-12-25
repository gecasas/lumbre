import { colorear, conBorde, dibujo } from '../dibujos'
import { persona, pisar, SUELO, vecino } from '../elenco'
import { seco, type Sorpresa } from '../sorpresa'

const RETRATO = conBorde(dibujo('...rr......\n..rrrr.....\n.wwwwww....\n..cccc...n.\n..ckkc..nn.\n.ggggggg.n.\n.gzzzzgc...\n..zmmz.....\n..zzzz.....\n..bbbb.....\n..b..b.....', { r: '#c4403c', w: '#fbf3e6', c: '#e8b48c', k: '#5a2a24', g: '#2f8f5a', z: '#c98a4e', m: '#8a5a30', b: '#33415c', n: '#f0c04e' }))
const NOTA = conBorde(dibujo('.nn\n.n.\n.n.\nnn.', { n: '#2b2150' }), '#fff6d8')

const villancicos: Sorpresa = {
  id: 'villancicos', nombre: 'Un coro de villancicos', nivel: 'cotidiano', zona: 'paseo', deTemporada: true, retrato: RETRATO, arriba: 58,
  puede: (m) => m.fiesta === 'navidad' && seco(m) && m.hora >= 17 && m.hora < 23,
  montar(l) {
    const nota = colorear(NOTA)
    const coro = Array.from({ length: 6 }, (_, i) => persona(l, { ...vecino(l, 60 + i), p: i % 2 ? '#c4403c' : '#2f8f5a' }))
    const x = 516 - l.origen
    const dura = 12 * 34
    return {
      dura,
      pintar(p, t) {
        const visto = Math.min(1, t / 14, (dura - t) / 14)
        // Se balancean a la vez; la zambomba y la pandereta van en los extremos.
        const lado = Math.round(Math.sin(t * 0.18))
        coro.forEach((quien, i) => pisar(p, quien(i === 5 && t % 8 < 4 ? 'saluda' : i === 0 && t % 8 < 4 ? 'senala' : 'quieto', i > 2), x + i * 5 + (i % 2 ? lado : 0), visto, i % 2 ? 0 : t % 13 < 6 ? 0 : 1))
        for (let i = 0; i < 4; i++) {
          const vida = (t - 16 - i * 15) % 60
          if (t > 16 + i * 15 && t < dura - 30) p.poner(nota, x + 2 + i * 8 + Math.sin(vida * 0.16 + i) * 4, SUELO - 13 - vida * 0.42, { presencia: Math.min(1, (60 - vida) / 16) })
        }
      },
    }
  },
}
export default villancicos
