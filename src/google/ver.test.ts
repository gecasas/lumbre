import { describe, expect, it } from 'vitest'
import { comparar, colocar } from '../calendario/agenda'
import type { Datos } from '../datos/datos'
import { calendariosInventados } from '../desarrollo/googleDePrueba'
import { CADA, crearGoogle } from './estado'
import { expandirVarios, leer } from './leer'
import type { Lector } from './lector'
import type { CalendarioGoogle, Ocurrencia } from './tipos'
import { crearTaller } from './trabajador'
import { eventosDe, horasDe, paginaDe, paraOcultar, rangosPara, unaVezCadaSerie } from './ver'

const HOY = '2026-12-30'
const cal = (id: number, mas: Partial<CalendarioGoogle> = {}): CalendarioGoogle => ({ id, clave: `c${id}`, nombre: `Cal ${id}`, color: 'cielo', visible: true, ...mas })
const oc = (o: Partial<Ocurrencia>, uid = 'a', repite = false): Ocurrencia => ({ ficha: { uid, titulo: 'Algo', lugar: '', descripcion: '', repite }, clave: '2026-12-30', desde: HOY, hora: null, hasta: HOY, horaFin: null, minutos: null, ...o })
const de = (...os: Ocurrencia[]) => eventosDe([cal(1)], new Map([['c1', os]]), [], rangosPara(HOY, null))

describe('qué se enseña cada día', () => {
  it('lo de varios días sale en cada uno, y el que cruza la medianoche, una vez', () => {
    expect(de(oc({ hasta: '2027-01-01' })).map((e) => [e.fecha, e.hora, e.google.parte, e.google.partes])).toEqual([[HOY, null, 1, 3], ['2026-12-31', null, 2, 3], ['2027-01-01', null, 3, 3]])
    expect(de(oc({ hora: '23:00', hasta: '2026-12-31', horaFin: '02:00', minutos: 180 }))).toMatchObject([{ fecha: HOY, hora: '23:00', minutos: 180 }])
    expect(de(oc({ hora: '10:00', hasta: '2026-12-31', horaFin: '18:00', minutos: 1920 })).map((e) => e.hora)).toEqual([null, null])
    expect(de(oc({ hora: '10:00', horaFin: '10:00', minutos: 0 }))[0]!.minutos).toBe(15)
  })
  it('uno de cien años solo ocupa los días leídos', () => {
    expect(de(oc({ desde: '1950-01-01', hasta: '2050-01-01' }))).toHaveLength(433)
  })
  it('cada uno conserva su número al volver a leer, y nunca se confunde con uno de Lumbre', () => {
    const [a, b] = [de(oc({}), oc({ clave: 'x' })), de(oc({ clave: 'x' }), oc({}))]
    expect(a.map((e) => e.id)).toEqual(b.map((e) => e.id).reverse())
    expect(a.every((e) => e.id < -1)).toBe(true)
    const repetido = de(oc({}), oc({}))
    expect(new Set(repetido.map((e) => e.id)).size).toBe(2)
  })
  it('oculta un día o la serie entera, y solo en su calendario', () => {
    const dias = ['2026-12-30', '2026-12-31'].map((d) => oc({ clave: d, desde: d, hasta: d }, 'serie', true))
    const ver = (ocurrencia: string | null, calendarioId = 1) => eventosDe([cal(1)], new Map([['c1', dias]]), [{ id: 1, calendarioId, uid: 'serie', ocurrencia, titulo: '', fecha: HOY }], rangosPara(HOY, null)).map((e) => e.fecha)
    expect(ver('2026-12-30')).toEqual(['2026-12-31'])
    expect(ver(null)).toEqual([])
    expect(ver(null, 2)).toHaveLength(2)
    expect(paraOcultar(de(dias[0]!)[0]!, false)).toEqual({ calendarioId: 1, uid: 'serie', ocurrencia: '2026-12-30', titulo: 'Algo', fecha: HOY })
    expect(paraOcultar(de(dias[0]!)[0]!, true).ocurrencia).toBeNull()
  })
  it('un calendario que no se ve no enseña nada', () => {
    expect(eventosDe([cal(1, { visible: false })], new Map([['c1', [oc({})]]]), [], rangosPara(HOY, null))).toEqual([])
  })
  it('de cada serie, solo lo próximo', () => {
    const lista = de(oc({ clave: '1' }, 's'), oc({ clave: '2', desde: '2026-12-31', hasta: '2026-12-31' }, 's'), oc({}, 'otro')).sort(comparar)
    expect(unaVezCadaSerie(lista).map((e) => e.google.ocurrencia.ficha.uid)).toEqual(['s', 'otro'])
  })
  it('textos y página', () => {
    expect(paginaDe('2026-01-05')).toBe('https://calendar.google.com/calendar/r/day/2026/1/5')
    expect(horasDe(oc({}))).toBe('Todo el día')
    expect(horasDe(oc({ hora: '10:00', horaFin: '10:00', minutos: 0 }))).toBe('A las 10:00')
  })
  it('se leen los días de alrededor y, si se mira otra época, también esos', () => {
    expect(rangosPara(HOY, null)).toEqual([['2026-10-29', '2028-01-04']])
    expect(rangosPara(HOY, ['2027-01-01', '2027-01-31'])).toHaveLength(1)
    expect(rangosPara(HOY, ['2028-01-01', '2028-01-31'])).toEqual([['2026-10-29', '2028-04-02']])
    expect(rangosPara(HOY, ['2040-01-01', '2040-01-31'])).toHaveLength(2)
  })
})

it('los calendarios inventados se leen enteros', () => {
  for (const c of calendariosInventados(HOY, 200)) {
    const leido = leer(c.ics)
    expect(leido.saltados, c.nombre).toBe(0)
    const eventos = eventosDe([cal(1)], new Map([['c1', expandirVarios(leido, rangosPara(HOY, null), 'Europe/Madrid')]]), [], rangosPara(HOY, null))
    expect(eventos.length, c.nombre).toBeGreaterThan(3)
    if (c.id === 'curso') expect(colocar(eventos, '2026-12-31').length).toBeGreaterThan(13)
  }
})

describe('estar al día', () => {
  const texto = (titulo: string) => new TextEncoder().encode(`BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nUID:a\r\nDTSTART;VALUE=DATE:20261230\r\nSUMMARY:${titulo}\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n`).buffer
  const esperar = () => new Promise((r) => setTimeout(r, 5))
  function montar() {
    const taller = crearTaller()
    const lector: Lector = { pedir: (e) => Promise.resolve(taller.atender(e)), olvidar: (clave) => taller.olvidar(clave) }
    const s = { reloj: 1_000_000_000, disco: new Map<number, ArrayBuffer>(), pedidos: [] as number[], responde: (() => ({ actualizado: 0 })) as (id: number) => Awaited<ReturnType<Datos['actualizarGoogle']>> }
    const google = crearGoogle({
      actualizarGoogle: (id) => { s.pedidos.push(id); return Promise.resolve(s.responde(id)) },
      leerGoogle: (id) => Promise.resolve(s.disco.get(id)?.slice(0) ?? new ArrayBuffer(0)),
      estadoGoogle: () => Promise.resolve([...s.disco.keys()].map((id) => [id, s.reloj - 3_600_000])),
    }, lector, () => s.reloj)
    return { s, google, titulos: () => google.leer().eventos.map((e) => e.titulo) }
  }

  it('sin calendarios no hace nada', async () => {
    const { s, google } = montar()
    google.seguir([], [], HOY)
    await google.actualizar(true)
    expect(s.pedidos).toEqual([])
    expect(google.leer().eventos).toEqual([])
  })
  it('enseña lo guardado sin red y no lo pierde si falla', async () => {
    const { s, google, titulos } = montar()
    s.disco.set(1, texto('Viejo'))
    google.seguir([cal(1)], [], HOY)
    await esperar()
    expect(titulos()).toEqual(['Viejo'])
    expect(s.pedidos).toEqual([])
    const actualizado = google.leer().estados.get(1)!.actualizado
    for (const fallo of ['red', 'enlace', 'raro'] as const) {
      s.responde = () => ({ fallo })
      await google.actualizar(true)
      expect(titulos()).toEqual(['Viejo'])
      expect(google.leer().estados.get(1)).toEqual({ actualizado, fallo })
    }
    s.responde = () => { s.disco.set(1, texto('Nuevo')); return { actualizado: s.reloj } }
    await google.actualizar(true)
    expect(titulos()).toEqual(['Nuevo'])
    expect(google.leer().estados.get(1)).toEqual({ actualizado: s.reloj, fallo: null })
  })
  it('pide cada cuarto de hora, y antes solo si se pulsa o vuelve la red', async () => {
    const { s, google } = montar()
    s.responde = () => ({ actualizado: s.reloj })
    google.seguir([cal(1), cal(2, { visible: false })], [], HOY)
    await esperar()
    await google.actualizar(false)
    await google.actualizar(false)
    expect(s.pedidos).toEqual([1])
    s.reloj += CADA - 1
    await google.actualizar(false)
    expect(s.pedidos).toHaveLength(1)
    s.reloj += 1
    s.responde = () => ({ fallo: 'red' })
    await google.actualizar(false)
    await google.actualizar(false)
    expect(s.pedidos).toHaveLength(2)
    google.hayRed()
    await google.actualizar(false)
    expect(s.pedidos).toHaveLength(3)
    await google.actualizar(true)
    expect(s.pedidos).toHaveLength(4)
  })
  it('con el llavero cerrado no insiste solo', async () => {
    const { s, google } = montar()
    s.responde = () => ({ fallo: 'llavero' })
    google.seguir([cal(1)], [], HOY)
    await google.actualizar(false)
    s.reloj += CADA * 10
    await google.actualizar(false)
    expect(s.pedidos).toHaveLength(1)
    await google.actualizar(true)
    expect(s.pedidos).toHaveLength(2)
  })
  it('lo ilegible se dice sin perder lo anterior', async () => {
    const { s, google, titulos } = montar()
    s.disco.set(1, texto('Viejo'))
    google.seguir([cal(1)], [], HOY)
    await esperar()
    s.responde = () => { s.disco.set(1, new TextEncoder().encode('nada').buffer); return { actualizado: s.reloj } }
    await google.actualizar(true)
    expect(titulos()).toEqual(['Viejo'])
    expect(google.leer().estados.get(1)!.fallo).toBe('ilegible')
  })
  it('al quitar un calendario se va lo suyo, y otro con el mismo número no lo hereda', async () => {
    const { s, google, titulos } = montar()
    s.disco.set(1, texto('Uno'))
    google.seguir([cal(1)], [], HOY)
    await esperar()
    s.disco.clear()
    google.seguir([cal(1, { clave: 'otra' })], [], HOY)
    await esperar()
    expect(titulos()).toEqual([])
    google.seguir([], [], HOY)
    expect(google.leer().estados.size).toBe(0)
  })
  it('ocultar y mirar otra época se ven al momento', async () => {
    const { s, google, titulos } = montar()
    s.disco.set(1, texto('Uno'))
    google.seguir([cal(1)], [], HOY)
    await esperar()
    google.mirar(['2040-01-01', '2040-01-31'])
    await esperar()
    expect(titulos()).toEqual(['Uno'])
    google.seguir([cal(1)], [{ id: 1, calendarioId: 1, uid: 'a', ocurrencia: null, titulo: '', fecha: HOY }], HOY)
    expect(titulos()).toEqual([])
  })
})
