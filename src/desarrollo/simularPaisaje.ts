/** Vive años enteros delante del paisaje, con el tiempo que hizo de verdad en Málaga. Lo usa `scripts/simular-paisaje.mjs`. */
import { alturaSol } from '../paisaje/astros'
import { CATALOGO } from '../paisaje/catalogo'
import { alEmpezar, alSalir, anotarSalida, elegirForma, elegirGrande, elegirPequeno, instante, type Rato, type Salida } from '../paisaje/cuando'
import { epocaDe } from '../paisaje/estacion'
import { azar } from '../paisaje/rejilla'
import { esGrande, type Momento, type Sorpresa } from '../paisaje/sorpresa'
import { tiempoDe, VENTOSO } from '../tiempo/parte'

/** Por horas, desde el primer día a las 00:00, en hora de Málaga. */
export interface TiempoReal { desde: string; codigos: number[]; viento: number[] }
const MALAGA = { latitud: 36.72, longitud: -4.42 }
const MINUTO = 60_000

/** Cuándo mira el paisaje. Son dos personas distintas: una se asoma y la otra lo tiene puesto al lado. */
export const PERFILES = {
  /** Falta un día de cada siete. Tres o cuatro ratos de 8 a 25 minutos, entre las ocho y las doce de la noche. */
  aratos: (rnd: () => number): [number, number][] => (rnd() < 1 / 7 ? [] : Array.from({ length: rnd() < 0.5 ? 3 : 4 }, () => [480 + Math.floor(rnd() * 940), 8 + Math.floor(rnd() * 18)] as [number, number])),
  /** Con Hoy abierto mientras estudia: dos horas por la mañana, dos por la tarde y una por la noche. */
  puesto: (rnd: () => number): [number, number][] => (rnd() < 1 / 7 ? [] : [[540 + Math.floor(rnd() * 60), 120], [1000 + Math.floor(rnd() * 60), 120], [1300 + Math.floor(rnd() * 60), 60]]),
}
export type Perfil = keyof typeof PERFILES

/** Días hasta ver cada cosa por primera vez y cuántas veces en total. Las formas van aparte, como `pescador:2`. */
export function vivir(real: TiempoReal, perfil: Perfil, semilla: number, dias: number): { primera: Record<string, number>; veces: Record<string, number>; dias: number } {
  const rnd = azar(semilla)
  const total = Math.floor(real.codigos.length / 24)
  // Cada persona empieza un día distinto, y al acabarse los datos vuelve al principio.
  const empieza = Math.floor(rnd() * total)
  const base = new Date(`${real.desde}T00:00:00`)
  const historial = new Map<string, Salida>()
  const primera: Record<string, number> = {}
  const veces: Record<string, number> = {}
  let desde = ''
  let vuelta = 0
  for (let d = 0; d < dias; d++) {
    const indice = (empieza + d) % total
    if (d && indice === 0) vuelta++
    // El calendario sigue corriendo aunque los datos vuelvan a empezar: son cuatro años, uno de ellos bisiesto.
    const dia = new Date(base.getFullYear() + vuelta * 4, base.getMonth(), base.getDate() + indice)
    const { principal, fiesta } = epocaDe(dia)
    const ratos = PERFILES[perfil](rnd).sort((a, b) => a[0] - b[0])
    let libre = 0
    for (const [empiezaRato, dura] of ratos) {
      let rato: Rato | null = null
      let enMarcha: { s: Sorpresa; hasta: number }[] = []
      for (let min = Math.max(empiezaRato, libre); min < Math.min(1440, empiezaRato + dura); min++) {
        libre = min + 1
        const h = Math.floor(min / 60)
        const ahora = new Date(dia.getFullYear(), dia.getMonth(), dia.getDate(), h, min % 60)
        desde ||= instante(ahora)
        const codigo = real.codigos[indice * 24 + h]!
        const cielo = tiempoDe(codigo)
        const tiempo = real.viento[indice * 24 + h]! >= VENTOSO && ['despejado', 'nuboso', 'cubierto'].includes(cielo) ? 'viento' : cielo
        const m: Momento = { mes: ahora.getMonth() + 1, dia: ahora.getDate(), hora: h, noche: alturaSol(ahora, MALAGA) < -5, tiempo, estacion: principal, fiesta, cienDias: false }
        const t = ahora.getTime()
        const ver = (s: Sorpresa) => {
          const forma = elegirForma(s, m, rnd)
          for (const id of [s.id, ...(s.tambien?.(forma) ?? [])]) {
            const de = CATALOGO.find((x) => x.id === id)!
            const valor = anotarSalida(de, historial.get(id), ahora)
            const [n, una, ultima] = valor?.split('|') ?? []
            if (valor) historial.set(id, { veces: Number(n), primera: una!, ultima: ultima! })
            veces[id] = (veces[id] ?? 0) + 1
            primera[id] ??= d
          }
          if (s.formas) {
            const cual = `${s.id}:${forma}`
            veces[cual] = (veces[cual] ?? 0) + 1
            primera[cual] ??= d
          }
          enMarcha.push({ s, hasta: t + MINUTO })
        }
        rato ??= alEmpezar(t, rnd)
        enMarcha = enMarcha.filter((x) => x.hasta > t)
        if (!enMarcha.some((x) => esGrande(x.s))) {
          const grande = elegirGrande(CATALOGO, historial, desde, m, ahora, rnd)
          if (grande) { enMarcha = []; ver(grande); continue }
        }
        const s = elegirPequeno(CATALOGO, enMarcha.map((x) => x.s), rato, historial, m, t, rnd)
        if (!s) continue
        rato = alSalir(rato, s, t, rnd)
        ver(s)
      }
    }
  }
  return { primera, veces, dias }
}

