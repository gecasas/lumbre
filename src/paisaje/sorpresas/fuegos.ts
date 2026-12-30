import { crearCohetes } from '../cohetes'
import { FUEGOS } from '../retratos'
import type { Sorpresa } from '../sorpresa'

const fuegos: Sorpresa = {
  id: 'fuegos', nivel: 'logro', retrato: FUEGOS, arriba: 0,
  puede: (m) => m.cienDias && m.noche,
  montar: ({ ancho }) => crearCohetes(ancho, 30, 100),
}
export default fuegos
