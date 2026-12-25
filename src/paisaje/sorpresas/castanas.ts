import { conBorde, dibujo } from '../dibujos'
import { paleta, paso, persona, pisar, SUELO, vecino } from '../elenco'
import { PUESTO } from '../malaga/temporada'
import { seco, type Sorpresa } from '../sorpresa'

const RETRATO = conBorde(dibujo('..h....h...\n.h....h....\n..h....h...\n...........\n..kkk.kk...\n.kkwkkkwkk.\nccccccccccc\n.cnnnccccc.\n..ccccncc..\n..cnnccnc..\n...ccccc...\n...cncc....\n....cc.....', { h: '#c9ced8', k: '#7a4326', w: '#e6cc96', c: '#f0e2c0', n: '#b9a47c' }))

const castanas: Sorpresa = {
  id: 'castanas', nombre: 'Cola para las castañas', nivel: 'cotidiano', zona: 'paseo', deTemporada: true, retrato: RETRATO, arriba: 80,
  puede: (m) => m.estacion === 'otono' && seco(m) && m.hora >= 11 && m.hora < 22,
  montar(l) {
    const color = paleta(l)
    const cola = Array.from({ length: 5 }, (_, i) => persona(l, vecino(l, i + 20)))
    const primero = PUESTO + 17 - l.origen
    const [TURNO, HUECO] = [58, 6]
    const dura = 40 + TURNO * cola.length + 60
    return {
      dura,
      pintar(p, t) {
        cola.forEach((quien, i) => {
          // Llegan por la derecha, avanzan un sitio cada turno y se van comiendo.
          const pagado = 40 + TURNO * (i + 1)
          const turno = Math.max(0, i - Math.max(0, Math.floor((t - 40) / TURNO)))
          const llega = Math.max(0, 60 + i * 16 - t) * 0.5
          if (t < pagado) {
            const avanza = i > 0 && t > 40 ? Math.max(0, 1 - ((t - 40) % TURNO) / 12) * (t < 40 + TURNO * i ? 1 : 0) : 0
            const x = primero + (turno + (Math.floor((t - 40) / TURNO) > 0 ? avanza : 0)) * HUECO + llega
            return pisar(p, quien(llega || avanza ? paso(t) : turno === 0 && (t - 40) % TURNO > 30 ? 'senala' : 'quieto', true), x, Math.min(1, t / 14))
          }
          const v = t - pagado
          if (v > 70) return
          const x = primero + v * 0.5 + 2
          pisar(p, quien(paso(t)), x, Math.min(1, (70 - v) / 16, (dura - t) / 8), 0)
          // El cucurucho, que aún humea.
          for (let n = 0; n < 2; n++) p.punto(x + 3, SUELO - 3 + n, color('#f0e2c0'))
          p.punto(x + 3 + (t % 8 < 4 ? 0 : 1), SUELO - 5 - (t % 8 < 4 ? 0 : 1), color('#c9ced8'))
        })
      },
    }
  },
}
export default castanas
