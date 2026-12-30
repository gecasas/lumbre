import { evaluarRango } from '../habitos/racha'
import type { Habito, Pausa } from '../habitos/tipos'
import { pausasDe } from '../habitos/pausas'
import { sumarDias, type Fecha } from '../reloj/fechas'
import { claveEje, visible } from './bloques'
import type { Animo } from './tipos'
import { tx } from '../idioma'

export const DIAS_RUEDA = 30
/** Menos de una semana, o menos de tres días de los que tocan, no dice nada. */
const MINIMO_DIAS = 7
const MINIMO_TOCABAN = 3

export interface Eje {
  /** `habito.3`, `animo`, `energia`… Sirve también para quitarlo. */
  id: string
  nombre: string
  color: string
  /** De 0 a 1, o `null` si aún hay pocos datos. */
  valor: number | null
  /** Cuántos días lo respaldan. */
  dias: number
  quitado: boolean
  /** Su sitio en la figura: siempre el mismo, vaya como vaya. */
  orden: number
}

interface Entrada {
  habitos: readonly Habito[]
  pausas: readonly Pausa[]
  animos: ReadonlyMap<Fecha, Animo>
  ajustes: ReadonlyMap<string, string>
  /** Sin límite de gasto no hay nota, y el eje no existe. */
  dinero?: { valor: number; dias: number } | null
}

type EjeSuelto = Omit<Eje, 'orden'>

function ejeHabito(h: Habito, pausas: readonly Pausa[], hoy: Fecha): EjeSuelto {
  let transcurridos = 0
  let tocaban = 0
  let suma = 0
  for (const s of evaluarRango(h, pausas, sumarDias(hoy, 1 - DIAS_RUEDA), hoy, hoy)) {
    // Hoy, mientras falte por cumplir, todavía no cuenta en contra.
    // Lo que no se hizo en pausa, tampoco; lo hecho llega aquí como `hecho` y entra.
    if (['sin_empezar', 'archivado', 'pausa', 'pendiente'].includes(s.estado)) continue
    transcurridos++
    if (s.toca) {
      tocaban++
      suma += s.parte
    } else if (s.estado === 'hecho') suma++ // Hecho en un día libre: compensa otro que se falló.
  }
  const basta = transcurridos >= MINIMO_DIAS && tocaban >= MINIMO_TOCABAN
  return {
    id: `habito.${h.id}`, color: h.color, dias: transcurridos, quitado: !h.enRueda,
    nombre: h.tipo === 'dejar' ? tx.rueda.sin(h.nombre) : h.nombre,
    valor: basta ? Math.min(1, suma / tocaban) : null,
  }
}

function ejeEscala(id: 'animo' | 'energia', nombre: string, color: string, { animos, pausas, ajustes }: Entrada, hoy: Fecha): EjeSuelto {
  const niveles: number[] = []
  for (let i = 0; i < DIAS_RUEDA; i++) {
    const dia = sumarDias(hoy, -i)
    const nivel = animos.get(dia)?.[id]
    if (nivel && !pausasDe(pausas, dia).length) niveles.push(nivel)
  }
  const media = niveles.reduce((a, n) => a + n, 0) / niveles.length
  // Un 1 es lo peor que se puede marcar: vale cero, no un quinto.
  return { id, nombre, color, quitado: !visible(ajustes, claveEje(id)), dias: niveles.length, valor: niveles.length >= MINIMO_DIAS ? (media - 1) / 4 : null }
}

/** Todos los ejes, estén quitados o no. Un hábito se quita en él mismo; lo demás, en los ajustes. */
export function todosLosEjes(e: Entrada, hoy: Fecha): Eje[] {
  const ejes: EjeSuelto[] = e.habitos.filter((h) => h.configs.at(-1)!.activo).map((h) => ejeHabito(h, e.pausas, hoy))
  ejes.push(ejeEscala('animo', tx.animo.animo, 'ambar', e, hoy), ejeEscala('energia', tx.animo.energia, 'cielo', e, hoy))
  if (e.dinero) ejes.push({ id: 'dinero', nombre: tx.secciones.dinero, color: 'lima', dias: e.dinero.dias, valor: e.dinero.dias >= MINIMO_DIAS ? e.dinero.valor : null, quitado: !visible(e.ajustes, claveEje('dinero')) })
  return ejes.map((eje, orden) => ({ ...eje, orden }))
}

export interface Rueda {
  /** De mejor a peor. */
  conDatos: (Eje & { valor: number })[]
  /** Todavía no se puede decir nada de ellos. Ánimo y energía no se enseñan si no se usan. */
  pocosDatos: Eje[]
  quitados: Eje[]
}

export function calcularRueda(e: Entrada, hoy: Fecha): Rueda {
  const r: Rueda = { conDatos: [], pocosDatos: [], quitados: [] }
  for (const eje of todosLosEjes(e, hoy)) {
    if (eje.quitado) r.quitados.push(eje)
    else if (eje.valor !== null) r.conDatos.push({ ...eje, valor: eje.valor })
    else if (eje.dias > 0 || eje.id.startsWith('habito')) r.pocosDatos.push(eje)
  }
  r.conDatos.sort((a, b) => b.valor - a.valor)
  return r
}

/** Con menos ejes no hay figura: se enseñan barras. */
export const EJES_MINIMOS = 3
