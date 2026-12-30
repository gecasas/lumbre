/** Los eventos de Google que hay en la memoria, y cuándo toca pedir otra vez los calendarios. */
import type { Datos } from '../datos/datos'
import type { Fecha } from '../reloj/fechas'
import type { Rango } from './leer'
import type { Lector } from './lector'
import type { CalendarioGoogle, EventoGoogle, MotivoGoogle, OcultoGoogle, Ocurrencia } from './tipos'
import { eventosDe, rangosPara } from './ver'

export const CADA = 15 * 60_000

export interface EstadoCalendario {
  /** Cuándo se descargó lo que se ve. `null` si no hay nada descargado. */
  actualizado: number | null
  /** Por qué falló el último intento. Lo que había se sigue viendo. */
  fallo: MotivoGoogle | null
}
export interface VistaGoogle {
  eventos: readonly EventoGoogle[]
  /** Por el número del calendario. */
  estados: ReadonlyMap<number, EstadoCalendario>
  actualizando: boolean
}
export const SIN_GOOGLE: VistaGoogle = { eventos: [], estados: new Map(), actualizando: false }

type Fuente = Pick<Datos, 'actualizarGoogle' | 'leerGoogle' | 'estadoGoogle'>

export interface Google {
  leer: () => VistaGoogle
  suscribir: (f: () => void) => () => void
  /** Qué calendarios hay ahora. Lo guardado de los nuevos se lee enseguida, sin red. */
  seguir: (calendarios: readonly CalendarioGoogle[], ocultos: readonly OcultoGoogle[], hoy: Fecha) => void
  /** Los días que se están mirando en el calendario. */
  mirar: (rango: Rango | null) => void
  /** Los que lleven más de un cuarto de hora sin intentarse; con `todos`, todos. */
  actualizar: (todos: boolean) => Promise<void>
  /** Ha vuelto la conexión: lo que falló por eso se puede intentar ya. */
  hayRed: () => void
  /** Tras cambiar su enlace: lo suyo se lee de nuevo. */
  releer: (id: number) => Promise<void>
}

export function crearGoogle(datos: Fuente, lector: Lector, ahora: () => number = Date.now): Google {
  let vista = SIN_GOOGLE
  let calendarios: readonly CalendarioGoogle[] = []
  let ocultos: readonly OcultoGoogle[] = []
  let hoy: Fecha = ''
  let viendo: Rango | null = null
  let rangos: Rango[] = []
  let enMarcha: Promise<void> | null = null
  const leidos = new Map<string, readonly Ocurrencia[]>()
  const intentos = new Map<string, number>()
  const oyentes = new Set<() => void>()

  const poner = (cambio: Partial<VistaGoogle>) => {
    vista = { ...vista, ...cambio }
    oyentes.forEach((f) => f())
  }
  const repasar = () => poner({ eventos: eventosDe(calendarios, leidos, ocultos, rangos) })
  const sigue = (c: CalendarioGoogle) => calendarios.some((x) => x.clave === c.clave)
  const anotar = (c: CalendarioGoogle, cambio: Partial<EstadoCalendario>) => {
    if (sigue(c)) poner({ estados: new Map(vista.estados).set(c.id, { actualizado: null, fallo: null, ...vista.estados.get(c.id), ...cambio }) })
  }

  async function expandir(c: CalendarioGoogle, texto: ArrayBuffer | null): Promise<boolean> {
    const r = await lector.pedir({ clave: c.clave, texto, rangos, zona: Intl.DateTimeFormat().resolvedOptions().timeZone })
    if (!sigue(c)) return true
    if ('fallo' in r) return false
    if ('ocurrencias' in r) {
      leidos.set(c.clave, r.ocurrencias)
      repasar()
    }
    return true
  }
  /** Lo último descargado, del disco. */
  async function leerGuardado(c: CalendarioGoogle): Promise<void> {
    const texto = await datos.leerGoogle(c.id).catch(() => null)
    if (!texto?.byteLength) return
    if (!(await expandir(c, texto))) anotar(c, { fallo: 'ilegible' })
  }
  async function ponerFechas(): Promise<void> {
    const fechas = await datos.estadoGoogle().catch(() => [])
    for (const c of calendarios) {
      const cuando = fechas.find(([id]) => id === c.id)?.[1]
      if (cuando != null) anotar(c, { actualizado: cuando })
    }
  }
  /** Ha cambiado de qué días hace falta saber. */
  const alCambiarRangos = () => {
    const nuevos = rangosPara(hoy, viendo)
    if (JSON.stringify(nuevos) === JSON.stringify(rangos)) return
    rangos = nuevos
    for (const c of calendarios) if (leidos.has(c.clave)) void expandir(c, null).then((bien) => (bien ? undefined : leerGuardado(c)))
  }

  async function descargar(cuales: CalendarioGoogle[]): Promise<void> {
    poner({ actualizando: true })
    try {
      for (const c of cuales) {
        if (!sigue(c)) continue
        intentos.set(c.clave, ahora())
        const r = await datos.actualizarGoogle(c.id).catch((): { fallo: MotivoGoogle } => ({ fallo: 'raro' }))
        if ('fallo' in r) anotar(c, { fallo: r.fallo })
        else {
          anotar(c, { actualizado: r.actualizado, fallo: null })
          await leerGuardado(c)
        }
      }
    } finally {
      enMarcha = null
      poner({ actualizando: false })
    }
  }

  return {
    leer: () => vista,
    suscribir(f) {
      oyentes.add(f)
      return () => oyentes.delete(f)
    },
    seguir(nuevos, nuevosOcultos, nuevoHoy) {
      if (!nuevos.length && !calendarios.length) return
      const antes = calendarios
      ;[calendarios, ocultos, hoy] = [nuevos, nuevosOcultos, nuevoHoy]
      for (const c of antes) {
        if (sigue(c)) continue
        leidos.delete(c.clave)
        intentos.delete(c.clave)
        lector.olvidar(c.clave)
      }
      const ids = new Set(nuevos.map((c) => c.id))
      vista = { ...vista, estados: new Map([...vista.estados].filter(([id]) => ids.has(id) && antes.find((c) => c.id === id)?.clave === nuevos.find((c) => c.id === id)?.clave)) }
      alCambiarRangos()
      const porLeer = nuevos.filter((c) => c.visible && !leidos.has(c.clave))
      for (const c of porLeer) leidos.set(c.clave, [])
      repasar()
      if (nuevos.some((c) => !vista.estados.has(c.id))) void ponerFechas()
      for (const c of porLeer) void leerGuardado(c)
    },
    mirar(rango) {
      viendo = rango
      if (calendarios.length) alCambiarRangos()
    },
    actualizar(todos) {
      if (enMarcha) return enMarcha
      const tocan = calendarios.filter((c) => {
        if (!c.visible || todos) return c.visible
        // Insistir con un llavero cerrado sacaría su ventana de la contraseña cada cuarto de hora.
        if (vista.estados.get(c.id)?.fallo === 'llavero') return false
        return ahora() - Math.max(intentos.get(c.clave) ?? 0, vista.estados.get(c.id)?.actualizado ?? 0) >= CADA
      })
      if (!tocan.length) return Promise.resolve()
      return (enMarcha = descargar(tocan))
    },
    hayRed() {
      for (const c of calendarios) if (vista.estados.get(c.id)?.fallo === 'red') intentos.delete(c.clave)
    },
    async releer(id) {
      const c = calendarios.find((x) => x.id === id)
      if (!c) return
      anotar(c, { fallo: null })
      await Promise.all([ponerFechas(), leerGuardado(c)])
    },
  }
}
