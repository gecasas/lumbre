import { expect, it, vi } from 'vitest'
import { CATALOGO } from './catalogo'
import { alEmpezar, alSalir, anotarSalida, claveSorpresa, elegirForma, elegirGrande, elegirPequeno, instante, leerHistorial, type Rato } from './cuando'
import { TIEMPOS, type Tiempo } from './escena'
import { epocaDe } from './estacion'
import { CALMA, COTIDIANO, GRANDES, PESO, PESO_FORMA } from './frecuencias'
import { azar } from './rejilla'
import { esGrande, NIVELES, type Momento, type Nivel, type Sorpresa } from './sorpresa'

// Simulan meses enteros: solas tardan menos de dos segundos, pero con toda la batería a la vez pasaban de cinco.
vi.setConfig({ testTimeout: 30_000 })

const MINUTO = 60_000
const epocas = new Map<string, ReturnType<typeof epocaDe>>()
const momento = (ahora: Date, tiempo: Tiempo = 'despejado', cienDias = false): Momento => {
  // La época es la misma todo el día.
  const dia = ahora.toDateString()
  const { principal, fiesta } = epocas.get(dia) ?? epocas.set(dia, epocaDe(ahora)).get(dia)!
  const hora = ahora.getHours()
  return { mes: ahora.getMonth() + 1, dia: ahora.getDate(), hora, noche: hora >= 20 || hora < 7, tiempo, estacion: principal, fiesta, cienDias }
}
interface Vista { s: Sorpresa; cuando: number; m: Momento }
const de = (id: string) => CATALOGO.find((s) => s.id === id)!

/** Alguien con la app abierta en esas horas de cada día. Todo dura un minuto. */
function vivir(desde: Date, dias: number, semilla: number, abierta: (hora: number, min: number) => boolean, cien = -1): Vista[] {
  const rnd = azar(semilla)
  const ajustes = new Map<string, string>()
  const vistas: Vista[] = []
  let rato: Rato | null = null
  let historial = leerHistorial(ajustes)
  for (let d = 0; d < dias; d++) {
    // Cada día hace un tiempo.
    const tiempo = TIEMPOS[Math.floor(rnd() * TIEMPOS.length)]!
    for (let minuto = 0; minuto < 1440; minuto++) {
      const [hora, min] = [Math.floor(minuto / 60), minuto % 60]
      if (!abierta(hora, min)) {
        rato = null
        continue
      }
      const ahora = new Date(desde.getFullYear(), desde.getMonth(), desde.getDate() + d, hora, min)
      const m = momento(ahora, cien < 0 ? tiempo : 'despejado', d === cien)
      rato ??= alEmpezar(ahora.getTime(), rnd)
      const s = elegirGrande(CATALOGO, historial, instante(desde), m, ahora, rnd) ?? elegirPequeno(CATALOGO, [], rato, historial, m, ahora.getTime(), rnd)
      if (!s) continue
      expect(s.puede?.(m) ?? true, s.id).toBe(true)
      if (!esGrande(s)) rato = alSalir(rato, s, ahora.getTime(), rnd)
      const valor = anotarSalida(s, historial.get(s.id), ahora)
      if (valor) {
        ajustes.set(claveSorpresa(s.id), valor)
        historial = leerHistorial(ajustes)
      }
      vistas.push({ s, cuando: ahora.getTime(), m })
    }
  }
  return vistas
}
const TODO_EL_DIA = (h: number) => h >= 8
const cuantos = (v: Vista[], nivel: Nivel) => v.filter(({ s }) => s.nivel === nivel).length

it('en 30 días con la app abierta de ocho a doce, cada nivel sale con su frecuencia', () => {
  const muyRaros: number[] = []
  for (const [i, desde] of [new Date(2026, 1, 1), new Date(2026, 4, 1), new Date(2026, 6, 1), new Date(2026, 9, 1)].entries()) {
    const vistas = vivir(desde, 30, i + 1, TODO_EL_DIA)
    // Lo cotidiano, cada pocos minutos: de media, entre dos y medio y siete.
    const cada = (30 * 16 * 60) / cuantos(vistas, 'cotidiano')
    expect(cada).toBeGreaterThan(2.5)
    expect(cada).toBeLessThan(7)
    // Lo raro, unos pocos al día y nunca más del tope.
    expect(cuantos(vistas, 'raro') / 30).toBeGreaterThan(1)
    const porDia = new Map<string, number>()
    for (const v of vistas) if (v.s.nivel === 'raro') porDia.set(instante(new Date(v.cuando)).slice(0, 10), (porDia.get(instante(new Date(v.cuando)).slice(0, 10)) ?? 0) + 1)
    expect(Math.max(...porDia.values())).toBeLessThanOrEqual(GRANDES.raro.alDia)
    muyRaros.push(cuantos(vistas, 'muy-raro'))

    const grandes = vistas.filter((v) => esGrande(v.s))
    grandes.forEach((v, k) => {
      const antes = grandes[k - 1]
      if (!antes) return
      // Quien acude a su señal llega un rato después; lo demás espera a que pase la calma.
      const acude = v.s.trasDe === antes.s.id
      if (v.s.nivel === 'raro' || v.s.nivel === 'muy-raro') expect(v.cuando - antes.cuando, `${antes.s.id} → ${v.s.id}`).toBeGreaterThanOrEqual(acude ? 3 * MINUTO : CALMA)
      const otra = grandes.slice(0, k).filter((o) => o.s === v.s).at(-1)
      if (otra && v.s.nivel === 'raro') expect(v.cuando - otra.cuando).toBeGreaterThanOrEqual(GRANDES.raro.descanso - MINUTO)
    })
    const pequenos = vistas.filter((v) => !esGrande(v.s))
    const ultimo = new Map<string, number>()
    for (const v of pequenos) {
      expect(v.cuando - (ultimo.get(v.s.id) ?? -Infinity), v.s.id).toBeGreaterThanOrEqual(COTIDIANO.descanso)
      ultimo.set(v.s.id, v.cuando)
    }
    // Y hay variedad.
    expect(new Set(pequenos.map((v) => v.s.id)).size).toBeGreaterThanOrEqual(15)
  }
  // Uno cada diez días, más o menos.
  expect(Math.min(...muyRaros)).toBeGreaterThanOrEqual(1)
  expect(Math.max(...muyRaros)).toBeLessThanOrEqual(5)
})

it('mirándola tres ratos al día también se ven cosas raras, sin agobiar', () => {
  const vistas = vivir(new Date(2026, 8, 1), 30, 9, (h, min) => [8, 14, 22].includes(h) && min < 20)
  expect(cuantos(vistas, 'raro')).toBeGreaterThan(15)
  expect(cuantos(vistas, 'raro')).toBeLessThan(75)
  expect(cuantos(vistas, 'cotidiano') / 90).toBeGreaterThan(2)
})

it('cada cosa sale en su estación, su hora y su tiempo', () => {
  const vistas = [0, 3, 6, 9].flatMap((mes) => vivir(new Date(2026, mes, 25), 30, mes + 20, TODO_EL_DIA))
  const donde = (id: string) => vistas.filter((v) => v.s.id === id).map((v) => v.m)
  expect(donde('castillo-arena').every((m) => m.estacion === 'verano' && !m.noche)).toBe(true)
  // En invierno, o si está nevando de verdad en cualquier otra fecha.
  expect(donde('muneco-nieve').every((m) => (m.estacion === 'invierno' || m.tiempo === 'nieve') && m.tiempo !== 'lluvia' && m.tiempo !== 'tormenta')).toBe(true)
  expect(donde('barrendero').every((m) => m.estacion === 'otono')).toBe(true)
  expect(donde('mariposas').every((m) => m.estacion === 'primavera')).toBe(true)
  for (const id of ['castillo-arena', 'muneco-nieve', 'barrendero', 'mariposas']) expect(donde(id).length, id).toBeGreaterThan(0)
})

it('dos pequeños a la vez, nunca en el mismo sitio ni durante algo grande', () => {
  const ahora = new Date(2026, 6, 1, 12)
  const m = momento(ahora)
  const rato: Rato = { siguiente: 0, vistos: new Map() }
  for (let i = 0; i < 300; i++) {
    const otro = elegirPequeno(CATALOGO, [de('peces')], rato, new Map(), m, ahora.getTime(), azar(i))
    expect(otro && otro.zona !== de('peces').zona).toBe(true)
  }
  expect(elegirPequeno(CATALOGO, [de('peces'), de('musico')], rato, new Map(), m, ahora.getTime(), azar(1))).toBeNull()
  expect(elegirPequeno(CATALOGO, [de('dragon')], rato, new Map(), m, ahora.getTime(), azar(1))).toBeNull()
})

it('las fechas señaladas, en su día y en ningún otro', () => {
  const dias = (desde: Date, id: string) => [...new Set(vivir(desde, 12, 4, (h) => h >= 17).filter((v) => v.s.id === id).map((v) => instante(new Date(v.cuando)).slice(5, 10)))]
  expect(dias(new Date(2026, 11, 30), 'reyes')).toEqual(['01-05'])
  expect(dias(new Date(2026, 5, 18), 'san-juan')).toEqual(['06-23'])
  expect(dias(new Date(2026, 11, 22), 'verdiales')).toEqual(['12-28'])
})

it('los fuegos celebran los 100 días una vez, de noche', () => {
  const fuegos = vivir(new Date(2026, 8, 1), 40, 5, (h, min) => [8, 14, 22].includes(h) && min < 20, 30).filter((v) => v.s.id === 'fuegos')
  expect(fuegos.map((v) => instante(new Date(v.cuando)).slice(0, 13))).toEqual(['2026-10-01T22'])
})

it.each([['foco', 'enmascarado'], ['senal-biznaga', 'biznaga']])('tras «%s» acude «%s» algunas veces, un rato después', (senal, heroe) => {
  let acude = 0
  for (let i = 0; i < 200; i++) {
    const foco = new Date(2026, 2, 1 + (i % 28), 22, i % 60)
    const historial = new Map([[senal, { veces: 1, primera: instante(foco), ultima: instante(foco) }]])
    const rnd = azar(i)
    for (let min = 0; min <= 40; min++) {
      const s = elegirGrande(CATALOGO, historial, instante(foco), momento(foco), new Date(foco.getTime() + min * MINUTO), rnd)
      if (!s) continue
      expect([s.id, min >= 3 && min <= 20]).toEqual([heroe, true])
      acude++
      break
    }
  }
  expect(acude).toBeGreaterThan(50)
  expect(acude).toBeLessThan(150)
})

it('nada grande nada más empezar, y si se atrasa el reloj no sale nada de golpe', () => {
  const ahora = new Date(2026, 2, 10, 12)
  for (let i = 0; i < 40; i++) expect(elegirGrande(CATALOGO, new Map(), instante(ahora), momento(ahora), ahora, azar(i))).toBeNull()
  const manana = instante(new Date(2026, 2, 11, 12))
  expect(elegirGrande(CATALOGO, new Map([['ovni', { veces: 1, primera: manana, ultima: manana }]]), '2026-01-01T00:00', momento(ahora), ahora, () => 0)).toBeNull()
})

it('lo que solo sale cuando se pide no entra en el reparto', () => {
  const vistas = vivir(new Date(2026, 6, 1), 30, 3, TODO_EL_DIA)
  expect(vistas.filter((v) => v.s.aPeticion)).toEqual([])
  expect(CATALOGO.filter((s) => s.aPeticion).map((s) => s.id).sort()).toEqual(['globos', 'objetivo'])
})

it('las formas: el dragón va con el tiempo, y el pescador casi nunca saca un pez dorado', () => {
  const ahora = new Date(2026, 6, 1, 12)
  const colores = TIEMPOS.map((t) => elegirForma(de('dragon'), momento(ahora, t), Math.random))
  expect(new Set(colores).size).toBe(TIEMPOS.length)
  const rnd = azar(3)
  const veces = [0, 0, 0, 0]
  for (let i = 0; i < 2000; i++) veces[elegirForma(de('pescador'), momento(ahora), rnd)]!++
  expect(veces[3]).toBeGreaterThan(20)
  expect(veces[3]).toBeLessThan(160)
  expect(veces[2]).toBeGreaterThan(veces[1]!)
})

it('el historial estropeado no se usa, y lo cotidiano se apunta una vez al día', () => {
  const ajustes = new Map([['sorpresa.gato', '2|2026-01-01T10:00|2026-01-05T10:00'], ['sorpresa.ovni', 'x|y'], ['bloque.rueda', 'no'], ['sorpresas.desde', '2026-01-01T10:00']])
  const h = leerHistorial(ajustes)
  expect([...h.keys()]).toEqual(['gato'])
  expect(anotarSalida(de('gato'), h.get('gato'), new Date(2026, 1, 1, 9, 5))).toBe('3|2026-01-01T10:00|2026-02-01T09:05')
  expect(anotarSalida(de('gato'), h.get('gato'), new Date(2026, 0, 5, 19, 5))).toBeNull()
  expect(anotarSalida(de('ovni'), { veces: 1, primera: '2026-01-05T10:00', ultima: '2026-01-05T10:00' }, new Date(2026, 0, 5, 19, 5))).toBe('2|2026-01-05T10:00|2026-01-05T19:05')
})

it('el catálogo está bien formado: nada que añadir a mano y ningún dibujo roto', () => {
  expect(new Set(CATALOGO.map((s) => s.id)).size).toBe(CATALOGO.length)
  for (const nivel of NIVELES) expect(CATALOGO.some((s) => s.nivel === nivel), nivel).toBe(true)
  for (const id of [...Object.keys(PESO), ...Object.keys(PESO_FORMA)]) expect(de(id), id).toBeTruthy()
  const fechas = [[3, 25], [6, 23], [8, 15], [10, 20], [12, 28], [1, 5]].flatMap(([mes, dia]) => [12, 18, 22].map((hora) => new Date(2026, mes! - 1, dia, hora)))
  for (const s of CATALOGO) {
    expect(claveSorpresa(s.id).length, s.id).toBeLessThanOrEqual(60)
    expect(s.zona !== undefined, `${s.id}: la zona es de los cotidianos`).toBe(!esGrande(s))
    if (PESO_FORMA[s.id]) expect(PESO_FORMA[s.id]!.length, s.id).toBe(s.formas?.length)
    for (const id of s.formas?.flatMap((_, i) => s.tambien?.(i) ?? []) ?? []) expect(de(id), id).toBeTruthy()
    for (const f of s.retrato.filas) for (const letra of f) expect(letra === '.' || s.retrato.colores[letra], `${s.id}: «${letra}»`).toBeTruthy()
    // Tiene que poder salir alguna vez.
    expect(fechas.some((f) => TIEMPOS.some((t) => s.puede?.(momento(f, t, true)) ?? true)), s.id).toBe(true)
  }
})
