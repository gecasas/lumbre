import { colorear, conBorde, dibujo } from '../dibujos'
import { paleta, SUELO } from '../elenco'
import type { Sorpresa } from '../sorpresa'

const COLORES = { r: '#e0483f', y: '#f0c04e', g: '#3fa870', a: '#3f8fd0', m: '#f08ab0', c: '#c98d66', w: '#fbf3e6', f: '#d8483f', k: '#2a2430', v: '#a8703c', o: '#7c4a28' }
/** Sombrero de flores con las cintas colgando, camisa blanca y faja roja. */
const TOCAN = [
  ['.rygm.\nyrmgyr\ng.cc.a\na.ccvm\n.wwwvo\n.cvvv.\n.fff..\n.kkk..\n.k.k..', '.rygm.\nyrmgyr\na.cc.g\nm.ccva\n.wwcvo\n.wvvv.\n.fff..\n.kkk..\n.k.k..'],
  ['.gyra.\nrgymrg\ny.cc.m\nr.cc.a\n.www..\nywwwcy\n.fff.c\n.kkk..\n.k.k..', '.gyra.\nrgymrg\nm.cc.y\na.cc.r\n.wwwcy\ncwww..\nyfff..\n.kkk..\n.k.k..'],
  ['.myrg.\nagrymy\nr.cc.g\ng.cc.y\n.wwwoo\n.cwoww\n.ffowo\n.kkoo.\n.k.k..', '.myrg.\nagrymy\ng.cc.r\ny.cc.g\n.wwwoo\n.wcoww\n.ffowo\n.kkoo.\n.k.k..'],
].map((par) => par.map((a) => dibujo(a, COLORES)))
const RETRATO = conBorde(dibujo('....r.y.g.m....\n...ryrgygmya...\n..yrgwymwrgyr..\n.agymrygarymgr.\n.r..cccccc..y..\n.g..ckcckc..a..\n.y..cccccc..r..\n.a..ccrrcc..g..\n.m....cc....m..\n.r.wwwwwwww.y..\n.g.wwwwwwwwvvo.\n.y.cwwwwvvvv...\n....cvvvvwwc...\n....vovwwwc....\n....fffffff....\n....fffffff....\n....kkk.kkk....\n....kkk.kkk....', COLORES))

/** El 28 de diciembre, la fiesta mayor de verdiales. */
const verdiales: Sorpresa = {
  id: 'verdiales', nombre: 'Una panda de verdiales', nivel: 'fecha', retrato: RETRATO, arriba: 56,
  puede: (m) => m.mes === 12 && m.dia === 28 && m.hora >= 10 && !m.noche && m.tiempo !== 'tormenta' && m.tiempo !== 'lluvia',
  montar(l) {
    const capas = TOCAN.map((par) => par.map((d) => [colorear(d, l.tinte), colorear(d, l.tinte, true)] as const))
    const color = paleta(l)
    const x0 = 480 - l.origen
    const cintas = ['#e0483f', '#f0c04e', '#3fa870', '#3f8fd0']
    const dura = 12 * 60
    return {
      dura,
      pintar(p, t) {
        const visto = Math.min(1, t / 20, (dura - t) / 24)
        // La bandera la baila el alcalde, en ochos por encima de todos.
        const [bx, by] = [x0 + 34, SUELO - 14]
        const giro = Math.sin(t * 0.1)
        if (visto > 0.6) {
          p.linea(bx, by + 6, bx + giro * 9, by - 13, color('#7c5b41'))
          for (let i = 0; i < 15; i++) for (let j = 0; j < 10; j++) {
            const lado = giro > 0 ? 1 : -1
            p.punto(bx + giro * 9 + lado * i, by - 13 + j + Math.sin(i * 0.5 - t * 0.3) * (0.4 + i * 0.1), color(j < 3 ? '#3fa870' : j < 7 ? '#fbf3e6' : '#3fa870'))
          }
        }
        for (let i = 0; i < 9; i++) {
          const par = capas[i % 3]![Math.floor(t / 4 + i) % 2]!
          // Dos bailan en medio, cruzándose.
          const baila = i === 4 || i === 5
          const x = x0 + i * 8 + (baila ? Math.sin(t * 0.09 + (i === 4 ? 0 : Math.PI)) * 9 : 0)
          p.poner(par[i > 4 ? 1 : 0], x, SUELO - 8 - (baila ? Math.abs(Math.sin(t * 0.32 + i)) * 3 : (Math.floor(t / 5) + i) % 2), { presencia: visto })
          for (const [n, c] of cintas.entries()) if (visto > 0.7) p.punto(x + (n < 2 ? -1 - n : 5 + n - 1) + Math.sin(t * 0.25 + i + n) * 0.8, SUELO - 5 + (n % 2), color(c))
        }
      },
    }
  },
}
export default verdiales
