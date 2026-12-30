import type { Varios } from '../datos/datos'
import { COLORES } from '../habitos/colores'
import { TODOS_LOS_DIAS, UNO, type Margen, type TipoHabito } from '../habitos/tipos'
import type { Fecha } from '../reloj/fechas'
import { enTodos, tx, type Textos } from '../idioma'

type Color = (typeof COLORES)[number]
type Id = keyof Textos['plantilla']['nombres']
type Unidad = keyof Textos['plantilla']['unidades']
interface Comun {
  id: Id
  /** En el idioma de ahora. Al crearlo pasa a ser del usuario y ya no cambia. */
  nombre: string
  /** El que se le da si está libre. */
  color: Color
  unidad: string
  paso: number
}
export interface HabitoDePlantilla extends Comun {
  tipo: TipoHabito
  marcado: boolean
  dias: number
  margen: Margen
  meta: number
}
/** Solo apuntar: una tarjeta suelta, sin días ni meta. */
export interface TarjetaDePlantilla extends Comun {
  tipo: 'apuntar'
  marcado: false
}
export type DePlantilla = HabitoDePlantilla | TarjetaDePlantilla

const DE_LUNES_A_VIERNES = 0b0011111
const DE_DOMINGO_A_JUEVES = 0b1001111

const nombrar = (id: Id) => ({ id, nombre: tx.plantilla.nombres[id] })
const siNo = (id: Id, color: Color, margen: Margen, marcado = false, dias = TODOS_LOS_DIAS): HabitoDePlantilla => ({ tipo: 'si_no', ...nombrar(id), color, unidad: '', paso: UNO, marcado, dias, margen, meta: UNO })
const contar = (tipo: 'contador' | 'cantidad', id: Id, color: Color, meta: number, unidad: Unidad, paso: number): HabitoDePlantilla => ({ tipo, ...nombrar(id), color, unidad: tx.plantilla.unidades[unidad], paso, marcado: true, dias: TODOS_LOS_DIAS, margen: 1, meta })
const dejar = (id: Id, color: Color): HabitoDePlantilla => ({ ...siNo(id, color, 0), tipo: 'dejar' })
const apuntar = (id: Id, color: Color, paso: number, unidad?: Unidad): TarjetaDePlantilla => ({ tipo: 'apuntar', ...nombrar(id), color, unidad: unidad ? tx.plantilla.unidades[unidad] : '', paso, marcado: false })

export const plantilla = (): DePlantilla[] => [
  siNo('ejercicio', 'coral', 2, true, DE_LUNES_A_VIERNES),
  contar('contador', 'agua', 'cielo', 8 * UNO, 'vasos', UNO),
  contar('cantidad', 'dormir', 'azul', 7.5 * UNO, 'horas', UNO / 2),
  contar('cantidad', 'leer', 'ambar', 10 * UNO, 'paginas', 5 * UNO),
  siNo('movil', 'menta', 1, true),
  siNo('caminar', 'lima', 2),
  siNo('estirar', 'rosa', 1),
  siNo('fruta', 'arena', 1),
  siNo('aprender', 'azul', 1, false, DE_LUNES_A_VIERNES),
  siNo('ordenar', 'menta', 2),
  siNo('preparar', 'cielo', 1, false, DE_DOMINGO_A_JUEVES),
  dejar('refrescos', 'lima'),
  dejar('bolleria', 'arena'),
  dejar('fumar', 'coral'),
  apuntar('cafes', 'arena', UNO),
  apuntar('pasos', 'lima', 1000 * UNO),
  apuntar('pantalla', 'rosa', UNO / 2, 'horas'),
]

/** Para comparar nombres: «Bollería», «bolleria » y «BOLLERÍA» son lo mismo. */
const llano = (nombre: string): string => nombre.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim().replace(/\s+/g, ' ')

interface YaCreados {
  habitos: readonly { nombre: string; color: string }[]
  tarjetas: readonly { nombre: string; color: string }[]
}

/**
 * Lo que aún no existe, ni como hábito ni como tarjeta. Lo archivado también cuenta: se recupera, no se repite. Y lo
 * que se creó con la app en otro idioma, que conserva su nombre.
 */
export function porCrear({ habitos, tarjetas }: YaCreados): DePlantilla[] {
  const hay = new Set([...habitos, ...tarjetas].map((x) => llano(x.nombre)))
  return plantilla().filter((p) => !enTodos((t) => t.plantilla.nombres[p.id]).some((n) => hay.has(llano(n))))
}

/** Todos distintos mientras queden libres. Después, los menos repetidos. */
function repartirColores(elegidos: readonly DePlantilla[], usados: readonly string[]): string[] {
  const veces = new Map<string, number>(COLORES.map((c) => [c, usados.filter((u) => u === c).length]))
  return elegidos.map(({ color }) => {
    const menos = Math.min(...veces.values())
    const elegido = veces.get(color) === menos ? color : COLORES.find((c) => veces.get(c) === menos)!
    veces.set(elegido, menos + 1)
    return elegido
  })
}

/** Lo marcado, listo para guardar de una vez. Lo que mientras tanto ya exista se queda fuera. */
export function prepararCreacion(elegidos: readonly DePlantilla[], ya: YaCreados, hoy: Fecha): Varios {
  const libres = new Set(porCrear(ya).map((p) => p.id))
  const nuevos = elegidos.filter((p) => libres.has(p.id))
  const colores = repartirColores(nuevos, [...ya.habitos, ...ya.tarjetas].map((x) => x.color))
  const varios: Varios = { habitos: [], tarjetas: [] }
  nuevos.forEach((p, i) => {
    const datos = { nombre: p.nombre, color: colores[i]!, unidad: p.unidad, paso: p.paso }
    if (p.tipo === 'apuntar') varios.tarjetas.push({ ...datos, archivada: false })
    else
      varios.habitos.push({
        tipo: p.tipo,
        datos: { ...datos, enRueda: true, enTarjeta: p.tipo === 'contador' || p.tipo === 'cantidad' },
        config: { desde: hoy, activo: true, dias: p.dias, margen: p.margen, meta: p.meta },
        registros: [],
      })
  })
  return varios
}

const cuantos = (elegidos: readonly DePlantilla[]): [habitos: number, tarjetas: number] => {
  const tarjetas = elegidos.filter((p) => p.tipo === 'apuntar').length
  return [elegidos.length - tarjetas, tarjetas]
}
/** «Crear 5 hábitos», «Crear 1 hábito y 2 tarjetas». */
export const textoCrear = (elegidos: readonly DePlantilla[]): string => tx.plantilla.crear(...cuantos(elegidos))
/** «Creado: 2 hábitos.» */
export const textoCreado = (elegidos: readonly DePlantilla[]): string => tx.plantilla.creado(...cuantos(elegidos))
