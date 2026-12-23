/**
 * Solo en desarrollo y en la compilación `medir`. Los ejemplos viven en la memoria de la página: no
 * hay ningún camino que los lleve a una base de datos.
 *
 * `?ejemplo=normal|riesgo|ayer|pausa|fuegos` en el navegador, o lo mismo en `LUMBRE_ESCENA`.
 */
import type { Datos } from '../datos/datos'
import { crearDatosEnMemoria } from '../datos/memoria'
import { crearDatosTauri } from '../datos/tauri'
import { TODOS_LOS_DIAS, UNO, type Config, type Habito, type Pausa, type TipoHabito } from '../habitos/tipos'
import { aNumero, diaSemana, fechaLocal, sumarDias, type Fecha } from '../reloj/fechas'

const LABORABLES = 0b0011111

export async function elegirDatos(): Promise<Datos> {
  const enTauri = '__TAURI_INTERNALS__' in window
  let busqueda = location.search
  if (enTauri && import.meta.env.MODE === 'medir') {
    const { invoke } = await import('@tauri-apps/api/core')
    busqueda = await invoke<string>('escena')
  }
  const p = new URLSearchParams(busqueda)
  const ejemplo = p.get('ejemplo')
  if (enTauri && !ejemplo) return crearDatosTauri()
  if (ejemplo === 'vacio') return crearDatosEnMemoria()
  const hoy = p.get('fecha') ?? p.get('reloj')?.slice(0, 10) ?? fechaLocal(new Date())
  return crearDatosEnMemoria(...crearEjemplo(ejemplo ?? 'normal', hoy))
}

interface Receta {
  nombre: string
  tipo?: TipoHabito
  color: string
  /** Días de racha hasta ayer. */
  racha: number
  dias?: number
  margen?: Config['margen']
  meta?: number
  paso?: number
  unidad?: string
  /** Valor de hoy, si ya hay. */
  hoy?: number
  /** Días seguidos sin hacer justo antes de hoy. */
  fallos?: number
  /** Ya se contestó «No lo hice» por ayer. */
  contestado?: boolean
}

function crearEjemplo(ejemplo: string, hoy: Fecha): [Habito[], Pausa[]] {
  const receta = (r: Receta, i: number): Habito => {
    const { tipo = 'si_no', dias = TODOS_LOS_DIAS, margen = 0, meta = UNO, fallos = 0 } = r
    const registros = new Map<Fecha, number>()
    const toca = (f: Fecha) => ((dias >> diaSemana(aNumero(f))) & 1) === 1
    let dia = sumarDias(hoy, -1 - fallos)
    if (tipo === 'dejar') registros.set(sumarDias(hoy, -r.racha - (r.hoy ? 0 : 1)), UNO)
    else {
      for (let n = 0; n < r.racha; dia = sumarDias(dia, -1)) if (toca(dia)) registros.set(dia, meta + (n++ % 4 === 3 ? (r.paso ?? 0) : 0))
      // Antes de la racha, tres días sueltos y un hueco: así «Mejor» no coincide siempre.
      for (let n = 0; n < 12; n++) if (n % 5 > 1) registros.set(sumarDias(dia, -4 - n), meta)
      if (r.hoy) registros.set(hoy, r.hoy)
    }
    return {
      id: i + 1, orden: i, tipo, nombre: r.nombre, color: r.color, unidad: r.unidad ?? '', paso: r.paso ?? UNO, enRueda: true,
      configs: [{ desde: sumarDias(dia, tipo === 'dejar' ? -r.racha - 60 : -30), activo: true, dias, margen, meta }],
      registros, noHechos: new Set(r.contestado ? [sumarDias(hoy, -1)] : []),
    }
  }
  const agua: Receta = { nombre: 'Beber agua', tipo: 'contador', color: 'cielo', racha: 8, meta: 800, unidad: 'vasos', hoy: 500 }
  const sueno: Receta = { nombre: 'Dormir', tipo: 'cantidad', color: 'azul', racha: 3, meta: 750, paso: 50, unidad: 'h', hoy: 800, margen: 1 }
  const lectura: Receta = { nombre: 'Leer', tipo: 'cantidad', color: 'arena', racha: 41, meta: 2000, paso: 500, unidad: 'páginas', hoy: 1000 }
  const bolleria: Receta = { nombre: 'Bollería', tipo: 'dejar', color: 'ambar', racha: 112 }
  const pantalla: Receta = { nombre: 'Móvil en la cama', tipo: 'dejar', color: 'rosa', racha: 5 }
  const gimnasio: Receta = { nombre: 'Gimnasio', color: 'coral', racha: 16, dias: LABORABLES, margen: 2, hoy: UNO }
  const estudiar: Receta = { nombre: 'Estudiar una hora', color: 'menta', racha: 34, dias: LABORABLES, margen: 1, hoy: UNO }
  const estirar: Receta = { nombre: 'Estirar al despertar', color: 'lima', racha: 6 }
  const base = [gimnasio, estudiar, estirar, agua, sueno, lectura, bolleria, pantalla]
  const pausa = (desde: number, hasta: number | null, motivo: Pausa['motivo'], nota = ''): Pausa => ({
    id: 100 - desde, desde: sumarDias(hoy, desde), hasta: hasta === null ? null : sumarDias(hoy, hasta), motivo, nota,
  })
  const crear = (lista: Receta[]) => lista.map(receta)
  switch (ejemplo) {
    case 'riesgo':
      return [crear([{ ...gimnasio, hoy: 0, fallos: 2, dias: TODOS_LOS_DIAS, racha: 48, contestado: true }, { ...estudiar, dias: TODOS_LOS_DIAS, hoy: 0, fallos: 1, contestado: true }, estirar, agua, sueno, lectura, bolleria]), []]
    case 'ayer':
      return [crear([{ ...gimnasio, dias: TODOS_LOS_DIAS, margen: 0, racha: 32, fallos: 1, hoy: 0 }, estudiar, estirar, { ...agua, racha: 15, fallos: 1 }, sueno, lectura, bolleria]), []]
    case 'pausa':
      // El mismo historial que un día normal: lo marcado desde que empezó la pausa se conserva, pero no suma.
      return [crear(base.map((r) => ({ ...r, hoy: 0 }))), [pausa(-3, null, 'viaje', 'Viaje a Granada'), pausa(-90, -80, 'vacaciones')]]
    case 'fuegos':
      return [crear([1, 3, 7, 14, 30, 100, 365].flatMap((n, i) => [
        { nombre: `${n} ${n === 1 ? 'día' : 'días'}, hecho`, color: ['ambar', 'coral', 'arena', 'rosa', 'coral', 'menta', 'cielo'][i]!, racha: n - 1, hoy: UNO, contestado: true },
        { nombre: `${n} ${n === 1 ? 'día' : 'días'}, sin marcar hoy`, color: 'arena', racha: n },
      ])), []]
    default:
      return [crear(base), [pausa(-90, -80, 'vacaciones')]]
  }
}
