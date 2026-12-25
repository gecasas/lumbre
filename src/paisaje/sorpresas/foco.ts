import { colorear, dibujo } from '../dibujos'
import { crearFoco } from '../foco'
import { buenTiempo, type Sorpresa } from '../sorpresa'

const PEZ = `
....ddddd....d
..ddddddddd.dd
dd.dddddddddd.
ddddddddddddd.
..ddddddddddd.
....ddddd...dd`
const boqueron = dibujo(PEZ, { d: '#4b587c' })
const retrato = dibujo(
  `
......LLLLLL......
...LLLLLLLLLLLL...
..LLLLdddddLLLdL..
.LLLdddddddddLddL.
.LddLddddddddddLL.
.LdddddddddddddLL.
.LLLdddddddddddLL.
..LLLLdddddLLLdd..
...LLLLLLLLLLLL...
......LLLLLL......`,
  { L: '#fff2b8', d: '#4b587c' },
)

const foco: Sorpresa = {
  id: 'foco', nombre: 'La señal del boquerón', nivel: 'raro', retrato, arriba: 0,
  puede: (m) => m.noche && buenTiempo(m),
  // El haz sale del castillo y se abre hacia la nube.
  montar: ({ origen }) => crearFoco({ desde: [614 - origen, 46], hacia: [552 - origen, 17], figura: colorear(boqueron), disco: [255, 242, 184], borde: [214, 205, 178], haz: [226, 218, 180] }),
}
export default foco
