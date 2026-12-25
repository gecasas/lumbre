import { colorear, dibujo } from '../dibujos'
import { crearFoco } from '../foco'
import { buenTiempo, type Sorpresa } from '../sorpresa'

const FLOR = '....dd.dd....\n..dd.ddd.dd..\n.ddd.d.d.ddd.\n..d.ddddd.d..\n.dd.dd.dd.dd.\n.ddd.d.d.ddd.\n..dd.ddd.dd..\n...d.ddd.d...\n.....ddd.....\n......d......\n......d......\n.....dd......'
const retrato = dibujo('......LLLLLL......\n...LLLLLLLLLLLL...\n..LLLLdLdLdLLLLL..\n.LLLdddLdLdddLLLL.\n.LLLLdLdddLdLLLLL.\n.LLLdddLdLdddLLLL.\n.LLLLdLdddLdLLLLL.\n..LLLLLLdLLLLLLL..\n...LLLLLdLLLLLL...\n......LLdLLL......', { L: '#e6ffd8', d: '#2f7a4a' })

const senalBiznaga: Sorpresa = {
  id: 'senal-biznaga', nombre: 'La señal de la flor', nivel: 'raro', retrato, arriba: 0,
  puede: (m) => m.noche && buenTiempo(m),
  // Sale del campanario de la catedral, lejos de la otra.
  montar: ({ origen }) => crearFoco({ desde: [391 - origen, 40], hacia: [447 - origen, 17], figura: colorear(dibujo(FLOR, { d: '#2f7a4a' })), disco: [230, 255, 216], borde: [186, 214, 176], haz: [204, 226, 184] }),
}
export default senalBiznaga
