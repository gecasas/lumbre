import type { Varios } from '../datos/datos'
import { COLORES } from '../habitos/colores'
import { TODOS_LOS_DIAS, UNO, type Margen, type TipoHabito } from '../habitos/tipos'
import type { Fecha } from '../reloj/fechas'
import { plural } from '../reloj/textos'

type Color = (typeof COLORES)[number]
interface Comun {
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

const siNo = (nombre: string, color: Color, margen: Margen, marcado = false, dias = TODOS_LOS_DIAS): HabitoDePlantilla => ({ tipo: 'si_no', nombre, color, unidad: '', paso: UNO, marcado, dias, margen, meta: UNO })
const contar = (tipo: 'contador' | 'cantidad', nombre: string, color: Color, meta: number, unidad: string, paso: number): HabitoDePlantilla => ({ tipo, nombre, color, unidad, paso, marcado: true, dias: TODOS_LOS_DIAS, margen: 1, meta })
const dejar = (nombre: string, color: Color): HabitoDePlantilla => ({ ...siNo(nombre, color, 0), tipo: 'dejar' })
const apuntar = (nombre: string, color: Color, paso: number, unidad = ''): TarjetaDePlantilla => ({ tipo: 'apuntar', nombre, color, unidad, paso, marcado: false })

export const PLANTILLA: readonly DePlantilla[] = [
  siNo('Hacer ejercicio', 'coral', 2, true, DE_LUNES_A_VIERNES),
  contar('contador', 'Beber agua', 'cielo', 8 * UNO, 'vasos', UNO),
  contar('cantidad', 'Dormir', 'azul', 7.5 * UNO, 'horas', UNO / 2),
  contar('cantidad', 'Leer', 'ambar', 10 * UNO, 'páginas', 5 * UNO),
  siNo('Dejar el móvil antes de dormir', 'menta', 1, true),
  siNo('Caminar 30 minutos', 'lima', 2),
  siNo('Estirar 10 minutos', 'rosa', 1),
  siNo('Comer fruta', 'arena', 1),
  siNo('Aprender algo nuevo', 'azul', 1, false, DE_LUNES_A_VIERNES),
  siNo('Ordenar 10 minutos', 'menta', 2),
  siNo('Preparar el día siguiente', 'cielo', 1, false, DE_DOMINGO_A_JUEVES),
  dejar('Refrescos', 'lima'),
  dejar('Bollería', 'arena'),
  dejar('Fumar', 'coral'),
  apuntar('Cafés', 'arena', UNO),
  apuntar('Pasos', 'lima', 1000 * UNO),
  apuntar('Horas de pantalla', 'rosa', UNO / 2, 'horas'),
]

/** Para comparar nombres: «Bollería», «bolleria » y «BOLLERÍA» son lo mismo. */
const llano = (nombre: string): string => nombre.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim().replace(/\s+/g, ' ')

interface YaCreados {
  habitos: readonly { nombre: string; color: string }[]
  tarjetas: readonly { nombre: string; color: string }[]
}

/** Lo que aún no existe, ni como hábito ni como tarjeta. Lo archivado también cuenta: se recupera, no se repite. */
export function porCrear({ habitos, tarjetas }: YaCreados): DePlantilla[] {
  const hay = new Set([...habitos, ...tarjetas].map((x) => llano(x.nombre)))
  return PLANTILLA.filter((p) => !hay.has(llano(p.nombre)))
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
  const libres = new Set(porCrear(ya).map((p) => p.nombre))
  const nuevos = elegidos.filter((p) => libres.has(p.nombre))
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

const cuantos = (elegidos: readonly DePlantilla[]): string => {
  const tarjetas = elegidos.filter((p) => p.tipo === 'apuntar').length
  const habitos = elegidos.length - tarjetas
  return [habitos && plural(habitos, 'hábito', 'hábitos'), tarjetas && plural(tarjetas, 'tarjeta', 'tarjetas')].filter(Boolean).join(' y ')
}
/** «Crear 5 hábitos», «Crear 1 hábito y 2 tarjetas». */
export const textoCrear = (elegidos: readonly DePlantilla[]): string => (elegidos.length ? `Crear ${cuantos(elegidos)}` : 'Crear hábitos')
/** «Creado: 2 hábitos.» */
export const textoCreado = (elegidos: readonly DePlantilla[]): string => `Creado: ${cuantos(elegidos)}.`
