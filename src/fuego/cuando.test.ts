import { describe, expect, it } from 'vitest'
import { verHabito } from '../habitos/ayer'
import { NIVELES_FUEGO } from '../habitos/racha'
import { TODOS_LOS_DIAS, UNO, type Habito, type Pausa } from '../habitos/tipos'
import { sumarDias, type Fecha } from '../reloj/fechas'
import { duracion } from './animacion'
import { anotarEstreno, nivelEstrenado, queAnimar, yaEstrenado, type Instante } from './cuando'

const HOY = '2026-12-24'
/** Un hábito con `racha` días seguidos hasta ayer. */
function habito(racha: number, cambios: Partial<Habito> = {}, meta = UNO): Habito {
  const registros = new Map<Fecha, number>()
  for (let i = 1; i <= racha; i++) registros.set(sumarDias(HOY, -i), meta)
  return {
    id: 1, nombre: 'Leer', color: 'coral', tipo: 'si_no', unidad: '', paso: UNO, orden: 1, enTarjeta: false, sitio: null, enRueda: true,
    configs: [{ desde: sumarDias(HOY, -500), dias: TODOS_LOS_DIAS, meta, margen: 0, activo: true }],
    registros: registros, noHechos: new Set(), ...cambios,
  }
}
const con = (h: Habito, dia: Fecha, valor: number): Habito => ({ ...h, registros: new Map(h.registros).set(dia, valor) })
const ver = (h: Habito, dia: Fecha = HOY, hoy: Fecha = HOY, pausas: Pausa[] = []): Instante => ({ dia, hoy, valor: h.registros.get(hoy) ?? 0, fuego: verHabito(h, pausas, dia, hoy).fuego })
const escena = (antes: Instante | null, ahora: Instante, h: Habito, guardado?: string) => {
  const n = nivelEstrenado(ahora.fuego)
  const a = queAnimar(antes, ahora, h.tipo, n > 0 && yaEstrenado(guardado, n, h, [], ahora.hoy))
  return a && `${a.escena} ${a.desde}-${a.hasta}`
}

describe('al marcar', () => {
  it('enciende con la animación de su nivel, y al desmarcar apaga', () => {
    for (const [racha, nivel] of [[1, 1], [4, 2], [9, 3], [20, 4], [50, 5], [200, 6], [400, 7]] as const) {
      const h = habito(racha)
      const hecho = con(h, HOY, UNO)
      expect(escena(ver(h), ver(hecho), hecho)).toBe(`encender ${nivel}-${nivel}`)
      expect(escena(ver(hecho), ver(h), h)).toBe(`apagar ${nivel}-${nivel}`)
    }
  })

  it('el primer día se enciende sin más: no hay fuego anterior que transformar', () => {
    const hecho = con(habito(0), HOY, UNO)
    expect(escena(ver(habito(0)), ver(hecho), hecho)).toBe('encender 0-1')
  })

  it('el día que se alcanza otro nivel sale la forma nueva en vez de encender, una vez por racha', () => {
    NIVELES_FUEGO.slice(1).forEach((dias, i) => {
      const h = habito(dias - 1)
      const hecho = con(h, HOY, UNO)
      expect(escena(ver(h), ver(hecho), hecho)).toBe(`nuevo ${i + 1}-${i + 2}`)
      const visto = anotarEstreno(i + 2, HOY)
      expect(escena(ver(hecho), ver(h), h, visto)).toBe(`apagar ${i + 2}-${i + 1}`)
      expect(escena(ver(h), ver(hecho), hecho, visto)).toBe(`encender ${i + 1}-${i + 2}`)
    })
  })

  it('en otra racha vuelve a salir; en la misma, no, aunque se llegue otro día', () => {
    const h = con(habito(6), HOY, UNO)
    // La semana de hace un mes fue otra racha.
    expect(yaEstrenado(anotarEstreno(3, sumarDias(HOY, -30)), 3, h, [], HOY)).toBe(false)
    expect(yaEstrenado(anotarEstreno(3, sumarDias(HOY, -1)), 3, h, [], HOY)).toBe(true)
    // Haber visto uno mayor también vale; uno menor, no.
    expect(yaEstrenado(anotarEstreno(4, HOY), 3, h, [], HOY)).toBe(true)
    expect(yaEstrenado(anotarEstreno(2, HOY), 3, h, [], HOY)).toBe(false)
    for (const mal of [undefined, '', 'x|y', '3', '3|ayer']) expect(yaEstrenado(mal, 3, h, [], HOY)).toBe(false)
  })

  it('en contadores y cantidades, solo al cruzar la meta', () => {
    const h = habito(9, { tipo: 'contador' }, 800)
    const [medio, justo, mas] = [con(h, HOY, 400), con(h, HOY, 800), con(h, HOY, 900)]
    expect(escena(ver(h), ver(medio), medio)).toBeNull()
    expect(escena(ver(medio), ver(justo), justo)).toBe('encender 3-3')
    expect(escena(ver(justo), ver(mas), mas)).toBeNull()
    expect(escena(ver(mas), ver(medio), medio)).toBe('apagar 3-3')
  })
})

describe('al marcar en pausa', () => {
  const pausa: Pausa[] = [{ id: 1, desde: sumarDias(HOY, -1), hasta: null, motivo: 'viaje', nota: '' }]
  const en = (h: Habito) => ver(h, HOY, HOY, pausa)
  it('enciende, estrena y apaga como cualquier otro día', () => {
    const h = habito(9)
    const hecho = con(h, HOY, UNO)
    expect([en(h).fuego.modo, en(hecho).fuego.modo]).toEqual(['pausa', 'encendido'])
    expect(escena(en(h), en(hecho), hecho)).toBe('encender 3-3')
    expect(escena(en(hecho), en(h), h)).toBe('apagar 3-3')
    const seis = habito(6)
    expect(escena(en(seis), en(con(seis, HOY, UNO)), con(seis, HOY, UNO))).toBe('nuevo 2-3')
  })
  it('un contador a medias no anima nada', () => {
    const h = habito(9, { tipo: 'contador' }, 800)
    expect(escena(en(h), en(con(h, HOY, 400)), con(h, HOY, 400))).toBeNull()
    expect(escena(en(con(h, HOY, 400)), en(con(h, HOY, 800)), con(h, HOY, 800))).toBe('encender 3-3')
  })
})

describe('no sale', () => {
  const h = habito(6)
  const hecho = con(h, HOY, UNO)
  const AYER = sumarDias(HOY, -1)
  it('al abrir la app', () => expect(escena(null, ver(hecho), hecho)).toBeNull())
  it('al cambiar de día, ni a la ida ni a la vuelta', () => {
    expect(escena(ver(hecho), ver(hecho, AYER), hecho)).toBeNull()
    expect(escena(ver(hecho, AYER), ver(hecho), hecho)).toBeNull()
  })
  it('al pasar la medianoche', () => expect(escena(ver(hecho), ver(hecho, sumarDias(HOY, 1), sumarDias(HOY, 1)), hecho)).toBeNull())
  it('al editar un día pasado, aunque cambie el fuego de hoy', () => {
    const hueco = con(hecho, AYER, 0)
    expect(escena(ver(hueco), ver(hecho), hecho)).toBeNull()
    expect(escena(ver(hueco, AYER), ver(hecho, AYER), hecho)).toBeNull()
  })
  it('al empezar una pausa ni al terminarla', () => {
    const pausa: Pausa[] = [{ id: 1, desde: AYER, hasta: null, motivo: 'viaje' } as unknown as Pausa]
    for (const x of [h, hecho]) {
      expect(escena(ver(x), ver(x, HOY, HOY, pausa), x)).toBeNull()
      expect(escena(ver(x, HOY, HOY, pausa), ver(x), x)).toBeNull()
    }
  })
})

describe('en «dejar algo»', () => {
  const desde = (dias: number): Habito => ({ ...habito(0, { tipo: 'dejar' }), configs: [{ ...habito(0).configs[0]!, desde: sumarDias(HOY, 1 - dias) }] })
  it('la forma nueva sale al abrir la app el día que toca, y no se repite', () => {
    expect(escena(null, ver(desde(7)), desde(7))).toBe('nuevo 2-3')
    expect(escena(null, ver(desde(7)), desde(7), anotarEstreno(3, HOY))).toBeNull()
    for (const dias of [1, 6, 8]) expect(escena(null, ver(desde(dias)), desde(dias))).toBeNull()
  })
  it('con la app abierta, sale al pasar la medianoche', () => {
    const h = { ...desde(6) }
    const manana = sumarDias(HOY, 1)
    expect(escena(ver(h), ver(h, manana, manana), h)).toBe('nuevo 2-3')
  })
  it('una recaída lo apaga y deshacerla lo enciende', () => {
    const caido = con(desde(7), HOY, UNO)
    expect(escena(ver(desde(7)), ver(caido), caido)).toBe('apagar 3-0')
    expect(escena(ver(caido), ver(desde(7)), desde(7), anotarEstreno(3, HOY))).toBe('encender 0-3')
  })
})

it('duran de medio segundo a dos segundos, y más cuanto mayor es el nivel', () => {
  for (const cual of ['encender', 'nuevo'] as const) {
    const duran = [1, 2, 3, 4, 5, 6, 7].slice(cual === 'nuevo' ? 1 : 0).map((hasta) => duracion({ escena: cual, desde: hasta - 1, hasta }) / 24)
    expect(duran).toEqual([...duran].sort((a, b) => a - b))
    expect(Math.min(...duran)).toBeGreaterThanOrEqual(0.5)
    expect(Math.max(...duran)).toBeLessThanOrEqual(2)
  }
  for (let n = 1; n <= 7; n++) expect(duracion({ escena: 'apagar', desde: n, hasta: n }) / 24).toBeLessThan(0.7)
})
