/**
 * Cuándo se reconoce cada evento: los píxeles del dibujo que tienen que verse y desde qué fotograma (12 por segundo).
 * Los números salen de medir cada uno a cuatro anchos; `trofeos.test.ts` comprueba que ninguno se adelanta ni se pierde.
 */
import type { Senal } from '../paisaje/mirada'
import type { Sorpresa } from '../paisaje/sorpresa'
import { FUERA } from '../paisaje/sorpresas/pescador'
import { fichasDe } from './fichas'

type Cuando = readonly [pixeles: number, desde?: number]
const EVENTO: Readonly<Record<string, Cuando>> = {
  autobus: [240], avion: [80], ballena: [450], 'barco-fantasma': [200], barrendero: [26, 36], biznaga: [36], calamar: [800, 236], cangrejo: [16],
  carrera: [300, 70], castanas: [45], 'castillo-arena': [70, 130], charcos: [45], ciclistas: [50], cometa: [90], corredores: [26], crucero: [450],
  delfines: [110], dragon: [1400], enmascarado: [25], 'estrellas-fugaces': [12], fenix: [450], feria: [600], foco: [600], fuegos: [120], gato: [45],
  gaviotas: [22, 60], 'globo-aerostatico': [400], 'globo-perdido': [36], globos: [250], helicoptero: [90], jabega: [90], mariposas: [20], 'moto-agua': [70],
  'muneco-nieve': [70, 200], murcielagos: [40], musico: [55], objetivo: [350], ovni: [240, 76], paraguas: [22], peces: [14], pelea: [900], perro: [26],
  persecucion: [150, 40], pescador: [45, 36], reyes: [450], ropa: [80], 'san-juan': [400], 'senal-biznaga': [600], tiburon: [180, 256], verdiales: [400],
  villancicos: [100], zambullida: [24, 40],
}
/** Quien sale en el evento de otro, o lo que saca el pescador, no se ve desde el principio. */
const DENTRO: Readonly<Record<string, Cuando>> = {
  'pescador>pescador.bota': [48, FUERA], 'pescador>pescador.pez': [44, FUERA], 'pescador>pescador.dorado': [50, FUERA],
  'tiburon>pescador': [45, 36], 'calamar>pescador': [45, 36], 'calamar>helicoptero': [800, 270],
  'carrera>helicoptero': [300, 90], 'persecucion>helicoptero': [150, 60], 'biznaga>enmascarado': [60, 24], 'pelea>enmascarado': [900, 130],
}

export function senalesDe(s: Sorpresa, forma: number): Senal[] {
  return fichasDe(s, forma).map((id) => {
    const suyo = id === s.id ? EVENTO[id] : DENTRO[`${s.id}>${id}`]
    if (!suyo) throw new Error(`Falta en reconocer.ts cuándo se reconoce «${id}» dentro de «${s.id}»`)
    return { id, pixeles: suyo[0], desde: suyo[1] ?? 0 }
  })
}
