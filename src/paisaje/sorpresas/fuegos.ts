import type { Dibujo } from '../dibujos'
import { crearCohetes } from '../cohetes'
import { hex } from '../rejilla'
import type { Sorpresa } from '../sorpresa'

const retrato: Dibujo = (() => {
  const filas = Array.from({ length: 19 }, () => Array<string>(19).fill('.'))
  for (let i = 0; i < 12; i++) for (const [r, letra] of [[2, 'A'], [4, 'A'], [6, 'B'], [8, 'B']] as const) filas[Math.round(9 + Math.sin((i / 12) * 2 * Math.PI) * r)]![Math.round(9 + Math.cos((i / 12) * 2 * Math.PI) * r)] = letra
  return { ancho: 19, alto: 19, filas: filas.map((f) => f.join('')), colores: { A: hex('#fff2b8'), B: hex('#ff8f55') } }
})()

const fuegos: Sorpresa = {
  id: 'fuegos', nombre: 'Fuegos por 100 días de racha', nivel: 'logro', retrato, arriba: 0,
  puede: (m) => m.cienDias && m.noche,
  montar: ({ ancho }) => crearCohetes(ancho, 30, 100),
}
export default fuegos
