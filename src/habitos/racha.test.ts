import { afterEach, describe, expect, it, vi } from 'vitest'
import { fechaLocal, sumarDias, type Fecha } from '../reloj/fechas'
import { cambiarConfig } from './cambios'
import { contarDia, evaluar, evaluarRango, nivelFuego, sePuedeMarcar, type Situacion } from './racha'
import { TODOS_LOS_DIAS, UNO, type Config, type Historial, type Margen, type Pausa, type TipoHabito } from './tipos'

const LABORABLES = 0b0011111

// Semana de referencia: el lunes es 5 de octubre de 2026. La anterior está entera hecha, de lunes a viernes.
const [LUN, MAR, MIE, JUE, VIE, SAB, DOM, LUN2] = Array.from({ length: 8 }, (_, i) => sumarDias('2026-10-05', i)) as [
  Fecha, Fecha, Fecha, Fecha, Fecha, Fecha, Fecha, Fecha,
]
const SEMANA_ANTERIOR = Array.from({ length: 5 }, (_, i) => sumarDias(LUN, i - 7))

const config = (desde: Fecha, dias: number, margen: Margen, otros: Partial<Config> = {}): Config => ({
  desde, dias, margen, activo: true, meta: UNO, ...otros,
})
function habito(configs: Config | Config[], hechos: readonly Fecha[], tipo: TipoHabito = 'si_no'): Historial {
  return { tipo, configs: [configs].flat(), registros: new Map(hechos.map((f) => [f, UNO])) }
}
const pausa = (desde: Fecha, hasta: Fecha | null, id = 1): Pausa => ({ id, desde, hasta, motivo: 'viaje', nota: '' })
const seguidos = (desde: Fecha, n: number): Fecha[] => Array.from({ length: n }, (_, i) => sumarDias(desde, i))
const racha = (h: Historial, hoy: Fecha, pausas: Pausa[] = []) => evaluar(h, pausas, hoy, hoy).racha

/** De lunes a viernes, margen 2, con cinco días de racha al empezar la semana. */
const laborable = (...hechos: Fecha[]) => habito(config(SEMANA_ANTERIOR[0]!, LABORABLES, 2), [...SEMANA_ANTERIOR, ...hechos])

describe('tabla de la especificación: lunes a viernes, margen 2', () => {
  it('viernes hecho, fin de semana sin ir, lunes hecho: sigue y el fin de semana no aparece', () => {
    const h = laborable(LUN, MAR, MIE, JUE, VIE, LUN2)
    expect(racha(h, LUN2)).toBe(11)
    for (const dia of [SAB, DOM]) expect(evaluar(h, [], dia, dia)).toMatchObject({ enHoy: false, aviso: false, estado: 'libre', racha: 10 })
  })

  it('lunes y martes fallados, miércoles hecho: sigue', () => {
    expect(racha(laborable(MIE), MIE)).toBe(6)
  })

  it('lunes, martes y miércoles fallados: se pierde al acabar el miércoles, no antes', () => {
    const h = laborable()
    expect(evaluar(h, [], MIE, MIE)).toMatchObject({ racha: 5, enHoy: true, aviso: true })
    expect(racha(h, JUE)).toBe(0)
  })

  it('viernes fallado, sábado sin ir: sigue y el domingo aparece con el aviso', () => {
    const h = laborable(LUN, MAR, MIE, JUE)
    expect(evaluar(h, [], SAB, SAB)).toMatchObject({ racha: 9, enHoy: false, aviso: false })
    expect(evaluar(h, [], DOM, DOM)).toMatchObject({ racha: 9, enHoy: true, aviso: true, estado: 'pendiente' })
  })

  it('viernes fallado, sábado y domingo sin ir: se pierde al acabar el domingo', () => {
    const h = laborable(LUN, MAR, MIE, JUE)
    expect(racha(h, DOM)).toBe(9)
    expect(racha(h, LUN2)).toBe(0)
  })

  it('viernes fallado, sábado hecho: sigue y el domingo no aparece', () => {
    const h = laborable(LUN, MAR, MIE, JUE, SAB)
    expect(racha(h, SAB)).toBe(10)
    expect(evaluar(h, [], DOM, DOM)).toMatchObject({ racha: 10, enHoy: false, aviso: false })
  })

  it('el domingo del aviso, una vez marcado, sigue en la lista sin aviso', () => {
    const h = laborable(LUN, MAR, MIE, JUE, DOM)
    expect(evaluar(h, [], DOM, DOM)).toMatchObject({ racha: 10, enHoy: true, aviso: false, estado: 'hecho' })
  })
})

describe('diario, margen 0', () => {
  const h = habito(config(LUN, TODOS_LOS_DIAS, 0), [LUN, MAR, JUE])
  it('hoy sin marcar no es un fallo', () => expect(evaluar(h, [], MIE, MIE)).toMatchObject({ racha: 2, estado: 'pendiente', aviso: false }))
  it('fallar un día la pierde', () => {
    expect(evaluar(h, [], MIE, JUE).racha).toBe(0)
    expect(racha(h, JUE)).toBe(1)
  })
  it('marcar tarde el día fallado recalcula la racha', () => {
    expect(racha(habito(h.configs[0]!, [LUN, MAR, MIE, JUE]), JUE)).toBe(4)
  })
})

describe('días que no tocan', () => {
  it('cumplir uno también suma', () => expect(racha(laborable(LUN, MAR, MIE, JUE, VIE, SAB), SAB)).toBe(11))
  it('se puede marcar aunque no salga en Hoy', () => {
    const s = evaluar(laborable(LUN, MAR, MIE, JUE, VIE), [], SAB, SAB)
    expect([s.enHoy, sePuedeMarcar(s, 'si_no')]).toEqual([false, true])
  })
  it('con la racha ya perdida no aparece ni se enseña como fallo', () => {
    const h = habito(config(LUN, LABORABLES, 1), [LUN])
    expect(evaluar(h, [], SAB, LUN2)).toMatchObject({ racha: 0, enHoy: false, estado: 'libre' })
  })
  it('margen 1: viernes fallado, el sábado ya avisa', () => {
    const h = habito(config(LUN, LABORABLES, 1), [LUN, MAR, MIE, JUE])
    expect(evaluar(h, [], SAB, SAB)).toMatchObject({ racha: 4, enHoy: true, aviso: true })
    expect(racha(h, DOM)).toBe(0)
  })
})

describe('contador, cantidad y «dejar algo»', () => {
  it('solo cumple al llegar a la meta', () => {
    const c = config(LUN, TODOS_LOS_DIAS, 0, { meta: 750 })
    const con = (v: number): Historial => ({ tipo: 'cantidad', configs: [c], registros: new Map([[LUN, v]]) })
    expect(racha(con(749), LUN)).toBe(0)
    expect(racha(con(750), LUN)).toBe(1)
  })
  it('«dejar algo» cuenta cada día, hoy incluido, y una recaída la pone a cero', () => {
    const c = config(LUN, TODOS_LOS_DIAS, 0)
    expect(racha(habito(c, [], 'dejar'), VIE)).toBe(5)
    expect(racha(habito(c, [MIE], 'dejar'), MIE)).toBe(0)
    expect(evaluar(habito(c, [MIE], 'dejar'), [], VIE, VIE)).toMatchObject({ racha: 2, mejor: 2 })
  })
})

describe('pausas', () => {
  it('sin hacer nada congela la racha: no suma ni se pierde', () => {
    const h = habito(config(LUN, TODOS_LOS_DIAS, 0), [LUN, MAR, LUN2])
    const p = [pausa(MIE, DOM)]
    expect(evaluar(h, p, SAB, LUN2)).toMatchObject({ estado: 'pausa', racha: 2 })
    expect(racha(h, LUN2, p)).toBe(3)
  })
  it('tampoco avanza la cuenta de fallos', () => {
    // Viernes fallado, pausa el fin de semana: el lunes sigue con un solo fallo a la espalda.
    const h = laborable(LUN, MAR, MIE, JUE)
    expect(evaluar(h, [pausa(SAB, DOM)], LUN2, LUN2)).toMatchObject({ racha: 9, fallos: 1, aviso: false })
  })
  it('hacia atrás: ponerla después recupera una racha perdida', () => {
    const h = habito(config(LUN, TODOS_LOS_DIAS, 0), [LUN, MAR, VIE])
    expect(racha(h, VIE)).toBe(1)
    expect(racha(h, VIE, [pausa(MIE, JUE)])).toBe(3)
  })
  it('hecho en pausa es un día hecho más; desmarcarlo lo deja como si nada', () => {
    const p = [pausa(MIE, VIE)]
    const sin = habito(config(LUN, TODOS_LOS_DIAS, 0), [LUN, MAR])
    const con = habito(config(LUN, TODOS_LOS_DIAS, 0), [LUN, MAR, JUE])
    expect(evaluar(sin, p, JUE, JUE)).toMatchObject({ estado: 'pausa', racha: 2, enPausa: true, enHoy: true })
    expect(evaluar(con, p, JUE, JUE)).toMatchObject({ estado: 'hecho', racha: 3, mejor: 3, enPausa: true, enHoy: true })
    for (const h of [sin, con]) expect(sePuedeMarcar(evaluar(h, p, JUE, JUE), 'si_no')).toBe(true)
    // Lo mismo si se apunta después, mirando un día pasado.
    expect(evaluar(con, p, JUE, VIE)).toMatchObject({ estado: 'hecho', racha: 3 })
    expect(sePuedeMarcar(evaluar(sin, p, MIE, VIE), 'si_no')).toBe(true)
  })
  it('al empezar y al acabar la pausa la racha sigue donde estaba, más lo hecho dentro', () => {
    const p = [pausa(MIE, VIE)]
    const rachas = (...dentro: Fecha[]) => evaluarRango(habito(config(LUN, TODOS_LOS_DIAS, 0), [LUN, MAR, ...dentro, SAB]), p, MAR, DOM, DOM).map((s) => s.racha)
    //                          mar mié jue vie sáb dom
    expect(rachas()).toEqual([2, 2, 2, 2, 3, 3])
    expect(rachas(MIE)).toEqual([2, 3, 3, 3, 4, 4])
    expect(rachas(VIE)).toEqual([2, 2, 2, 3, 4, 4])
    expect(rachas(MIE, JUE, VIE)).toEqual([2, 3, 4, 5, 6, 6])
    // Y fuera de la pausa, un fallo la rompe igual que siempre.
    expect(racha(habito(config(LUN, TODOS_LOS_DIAS, 0), [LUN, MAR, JUE]), DOM, p)).toBe(0)
  })
  it('un contador a medias en pausa se guarda sin contar como fallo, y al llegar a la meta suma', () => {
    const agua = (v: number): Historial => ({ tipo: 'contador', configs: [config(LUN, TODOS_LOS_DIAS, 0, { meta: 800 })], registros: new Map([[LUN, 800], [MAR, v]]) })
    const ver = (v: number) => evaluar(agua(v), [pausa(MAR, null)], MAR, MIE)
    expect(ver(300)).toMatchObject({ estado: 'pausa', racha: 1, fallos: 0, parte: 0.375 })
    expect(ver(800)).toMatchObject({ estado: 'hecho', racha: 2 })
    expect(sePuedeMarcar(ver(300), 'contador')).toBe(true)
  })
  it('hacerlo en pausa cierra los fallos de antes, y no hacerlo no gasta margen', () => {
    const p = [pausa(VIE, DOM)]
    expect(evaluar(laborable(LUN, MAR, MIE), p, DOM, DOM)).toMatchObject({ racha: 8, fallos: 1 })
    expect(evaluar(laborable(LUN, MAR, MIE, SAB), p, DOM, DOM)).toMatchObject({ racha: 9, fallos: 0 })
  })
  it('un día que no toca se puede marcar en pausa, y suma', () => {
    const h = laborable(LUN, MAR, MIE, JUE, VIE, SAB)
    const s = evaluar(h, [pausa(SAB, DOM)], SAB, SAB)
    expect(s).toMatchObject({ estado: 'hecho', racha: 11 })
    expect(sePuedeMarcar(evaluar(h, [pausa(SAB, DOM)], DOM, DOM), 'si_no')).toBe(true)
  })
  it('un día futuro sigue sin poder marcarse, y «dejar algo» en pausa tampoco', () => {
    const p = [pausa(MIE, null)]
    const h = habito(config(LUN, TODOS_LOS_DIAS, 0), [])
    expect(evaluar(h, p, VIE, JUE)).toMatchObject({ estado: 'futuro', enPausa: false })
    expect(sePuedeMarcar(evaluar(h, p, VIE, JUE), 'si_no')).toBe(false)
    const dejar = habito(config(LUN, TODOS_LOS_DIAS, 0), [], 'dejar')
    expect(sePuedeMarcar(evaluar(dejar, p, JUE, JUE), 'dejar')).toBe(false)
    expect(sePuedeMarcar(evaluar(dejar, p, MAR, JUE), 'dejar')).toBe(true)
  })
  it('en el contador del día, uno en pausa solo entra si está hecho', () => {
    const p = [pausa(MIE, null)]
    const [hecho, sin] = [[MIE], []].map((f) => evaluar(habito(config(LUN, TODOS_LOS_DIAS, 0), f), p, MIE, MIE)) as [Situacion, Situacion]
    expect(contarDia([sin, sin])).toEqual({ hechos: 0, cuentan: 0 })
    expect(contarDia([hecho, sin])).toEqual({ hechos: 1, cuentan: 1 })
    const [bien, mal] = [[MIE], []].map((f) => evaluar(habito(config(LUN, TODOS_LOS_DIAS, 0), f), [], MIE, MIE)) as [Situacion, Situacion]
    expect(contarDia([bien, mal])).toEqual({ hechos: 1, cuentan: 2 })
  })
  it('todo marcado y una pausa de los últimos cuatro días: lo hecho sigue sumando y «dejar algo» pierde lo de dentro', () => {
    // El caso de la captura: pausa abierta el domingo 20 de diciembre y mirando el miércoles 23.
    const [hoy, inicio] = ['2026-12-23', '2026-12-20']
    const p = [pausa(inicio, null)]
    const marcados = seguidos('2026-12-14', 9) // del 14 al 22
    const diario = habito(config('2026-12-14', TODOS_LOS_DIAS, 0), marcados)
    const laborables = habito(config('2026-12-14', LABORABLES, 2), marcados.filter((f) => f !== '2026-12-19' && f !== '2026-12-20'))
    const dejar = habito(config('2026-12-14', TODOS_LOS_DIAS, 0), [], 'dejar')
    expect([diario, laborables, dejar].map((h) => racha(h, hoy))).toEqual([9, 7, 10])
    expect([diario, laborables, dejar].map((h) => racha(h, hoy, p))).toEqual([9, 7, 6])
  })
  it('una recaída en pausa no rompe «dejar algo»', () => {
    expect(racha(habito(config(LUN, TODOS_LOS_DIAS, 0), [MIE], 'dejar'), VIE, [pausa(MIE, MIE)])).toBe(4)
  })
  it('abierta: congela hasta que se termine, por mucho que dure', () => {
    const h = habito(config(LUN, TODOS_LOS_DIAS, 0), [LUN, MAR])
    expect(racha(h, '2027-03-01', [pausa(MIE, null)])).toBe(2)
  })
  it('dos solapadas cuentan como una sola', () => {
    const h = habito(config(LUN, TODOS_LOS_DIAS, 0), [LUN, DOM])
    const juntas = [pausa(MAR, JUE), pausa(MIE, SAB, 2)]
    expect(evaluarRango(h, juntas, LUN, DOM, DOM)).toEqual(evaluarRango(h, [pausa(MAR, SAB)], LUN, DOM, DOM))
    expect(racha(h, DOM, juntas)).toBe(2)
  })
})

describe('calendario', () => {
  afterEach(() => vi.unstubAllEnvs())

  it('la racha cruza el cambio de año', () => {
    expect(racha(habito(config('2026-12-29', TODOS_LOS_DIAS, 0), seguidos('2026-12-29', 6)), '2027-01-03')).toBe(6)
  })
  it('y el 29 de febrero', () => {
    expect(racha(habito(config('2028-02-27', TODOS_LOS_DIAS, 0), seguidos('2028-02-27', 4)), '2028-03-01')).toBe(4)
  })
  it.each([
    ['Europe/Madrid, marzo', 'Europe/Madrid', '2026-03-27'],
    ['Europe/Madrid, octubre', 'Europe/Madrid', '2026-10-23'],
    // Allí el cambio es a medianoche: ese día no existen las 00:00.
    ['America/Santiago, septiembre', 'America/Santiago', '2026-09-04'],
  ])('un cambio de hora no salta ni repite días: %s', (_, zona, desde) => {
    vi.stubEnv('TZ', zona)
    // Se avanza hora a hora con el reloj real, como haría la app abierta cinco días.
    const [a, m, d] = desde.split('-').map(Number)
    const inicio = new Date(a!, m! - 1, d, 12)
    const vistos = new Set(Array.from({ length: 24 * 5 }, (_, h) => fechaLocal(new Date(inicio.getTime() + h * 3_600_000))))
    const desfases = new Set([0, 5].map((n) => new Date(inicio.getTime() + n * 86_400_000).getTimezoneOffset()))
    expect(desfases.size, 'la zona horaria no se ha aplicado').toBe(2)
    expect([...vistos]).toEqual(seguidos(desde, 6))
    expect(racha(habito(config(desde, TODOS_LOS_DIAS, 0), [...vistos]), sumarDias(desde, 5))).toBe(6)
  })
})

describe('cambio de configuración a mitad de racha', () => {
  it('quitar días que tocan no reescribe el pasado', () => {
    // Diario hasta el miércoles; desde el jueves, solo laborables.
    const base = habito(config(LUN, TODOS_LOS_DIAS, 0), [LUN, MAR, MIE, JUE, VIE, LUN2])
    const h = { ...base, configs: [...base.configs, cambiarConfig(base, { dias: LABORABLES }, JUE)!] }
    expect(racha(base, LUN2)).toBe(1)
    expect(racha(h, LUN2)).toBe(6)
  })
  it('ampliar el margen no perdona un fallo anterior', () => {
    const base = habito(config(LUN, TODOS_LOS_DIAS, 0), [LUN, MAR, JUE])
    const h = { ...base, configs: [...base.configs, cambiarConfig(base, { margen: 2 }, JUE)!] }
    expect(racha(h, JUE)).toBe(1)
    expect(racha(h, SAB)).toBe(1)
  })
  it('reducir el margen con fallos abiertos: se pierde solo si hoy tampoco se cumple', () => {
    const base = habito(config(LUN, TODOS_LOS_DIAS, 2), [LUN, MAR])
    const h = { ...base, configs: [...base.configs, cambiarConfig(base, { margen: 1 }, VIE)!] }
    expect(evaluar(h, [], VIE, VIE)).toMatchObject({ racha: 2, aviso: true })
    expect(racha(h, SAB)).toBe(0)
    expect(racha({ ...h, registros: new Map([...h.registros, [VIE, UNO]]) }, SAB)).toBe(3)
  })
  it('subir la meta no rompe los días que cumplían la anterior', () => {
    const base: Historial = {
      tipo: 'contador',
      configs: [config(LUN, TODOS_LOS_DIAS, 0, { meta: 600 })],
      registros: new Map([[LUN, 600], [MAR, 600], [MIE, 800]]),
    }
    expect(racha({ ...base, configs: [...base.configs, cambiarConfig(base, { meta: 800 }, MIE)!] }, MIE)).toBe(3)
  })
  it('archivar congela la racha y recuperar la sigue; lo hecho el día de archivar cuenta', () => {
    const base = habito(config(LUN, TODOS_LOS_DIAS, 0), [LUN, MAR, DOM])
    const archivado = { ...base, configs: [...base.configs, cambiarConfig(base, { activo: false }, MAR)!] }
    expect(evaluar(archivado, [], VIE, VIE)).toMatchObject({ estado: 'archivado', racha: 2, enHoy: false })
    const vuelto = { ...archivado, configs: [...archivado.configs, cambiarConfig(archivado, { activo: true }, DOM)!] }
    expect(racha(vuelto, DOM)).toBe(3)
  })
})

describe('otros días', () => {
  const h = habito(config(LUN, TODOS_LOS_DIAS, 0), [LUN, MAR, MIE])
  it('un día pasado enseña la racha de entonces', () => expect(evaluar(h, [], MAR, MIE).racha).toBe(2))
  it('un día futuro no se marca ni cambia la racha', () => {
    const s = evaluar(h, [], VIE, MIE)
    expect(s).toMatchObject({ estado: 'futuro', racha: 3 })
    expect(sePuedeMarcar(s, 'si_no')).toBe(false)
  })
  it('antes de empezar no hay nada que marcar', () => {
    const s = evaluar(h, [], SEMANA_ANTERIOR[0]!, MIE)
    expect([s.estado, s.enHoy, sePuedeMarcar(s, 'si_no')]).toEqual(['sin_empezar', false, false])
  })
})

it('los siete niveles del fuego', () => {
  expect([0, 1, 2, 3, 6, 7, 13, 14, 29, 30, 99, 100, 364, 365, 900].map(nivelFuego)).toEqual([0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7])
})
