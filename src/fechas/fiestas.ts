/**
 * Las fiestas de cada año, calculadas sin internet. Es la fecha propia de cada una: aquí no se dice si un día es
 * laborable ni a qué lunes se pasa, porque eso cambia cada año y lo decide cada comunidad.
 */
import { aFecha, aNumero, diaSemana, sumarDias, type Fecha } from '../reloj/fechas'
import type { Dibujo } from './dibujos'
import { tx, type Textos } from '../idioma'

export interface Fiesta {
  fecha: Fecha
  nombre: string
  dibujo: Dibujo
  /** Un día de una semana de fiesta: cede el sitio a la que solo dura uno. */
  periodo?: true
}
export interface Sitio { andalucia: boolean; malaga: boolean }

/**
 * El detalle de la ciudad es «región, país»: hay una Málaga en Colombia y otra en Estados Unidos. Se guarda en el idioma
 * en que se buscó, así que vale en los dos.
 */
export function sitioDe({ nombre, detalle }: { nombre: string; detalle: string }): Sitio {
  const andalucia = /(^|, )(Andaluc[ií]a, España|Andalusia, Spain)$/i.test(detalle)
  return { andalucia, malaga: andalucia && nombre === 'Málaga' }
}

/** Domingo de Resurrección en el calendario gregoriano, con el método de Meeus. */
export function pascua(ano: number): Fecha {
  const a = ano % 19
  const [b, c] = [Math.floor(ano / 100), ano % 100]
  const [d, e] = [Math.floor(b / 4), b % 4]
  const g = Math.floor((8 * b + 13) / 25)
  const h = (19 * a + b - d - g + 15) % 30
  const [i, k] = [Math.floor(c / 4), c % 4]
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const n = h + l - 7 * m + 114
  return `${ano}-${String(Math.floor(n / 31)).padStart(2, '0')}-${String((n % 31) + 1).padStart(2, '0')}`
}

const FIJAS: readonly (readonly [mesDia: string, id: keyof Textos['fiestas']['fijas'], dibujo: Dibujo])[] = [
  ['01-01', 'anoNuevo', 'cohete'],
  ['01-06', 'reyes', 'corona'],
  ['05-01', 'trabajo', 'engranaje'],
  ['06-24', 'sanJuan', 'hoguera'],
  ['08-15', 'asuncion', 'lirio'],
  ['10-12', 'nacional', 'bandera'],
  ['11-01', 'santos', 'flor'],
  ['12-06', 'constitucion', 'libro'],
  ['12-08', 'inmaculada', 'estrella'],
  ['12-24', 'nochebuena', 'campana'],
  ['12-25', 'navidad', 'arbol'],
  ['12-31', 'nochevieja', 'uvas'],
]

/** Los años en que se ha comprobado con lo que publicó el Ayuntamiento que la regla de abajo acierta. */
const FERIA_COMPROBADA: readonly number[] = [2024, 2025, 2026]
/** De sábado a sábado, con el 19 de agosto dentro. Si ese día cae en sábado, es el último. */
export function feria(ano: number): readonly [Fecha, Fecha] {
  const n = aNumero(`${ano}-08-18`)
  const sabado = n - ((diaSemana(n) + 2) % 7)
  return [aFecha(sabado), aFecha(sabado + 7)]
}

export function fiestasDe(ano: number, { andalucia, malaga }: Sitio): Fiesta[] {
  const domingo = pascua(ano)
  const lista: Fiesta[] = FIJAS.map(([mesDia, id, dibujo]) => ({ fecha: `${ano}-${mesDia}`, nombre: tx.fiestas.fijas[id], dibujo }))
  tx.fiestas.santa.forEach((nombre, i) => lista.push({ fecha: sumarDias(domingo, i - 7), nombre: tx.fiestas.semanaSanta(nombre), dibujo: i === 0 ? 'palma' : 'cirio', periodo: true }))
  if (andalucia) lista.push({ fecha: `${ano}-02-28`, nombre: tx.fiestas.andalucia, dibujo: 'andalucia' })
  if (malaga) {
    lista.push({ fecha: `${ano}-08-19`, nombre: tx.fiestas.castilla, dibujo: 'torre' })
    lista.push({ fecha: `${ano}-09-08`, nombre: tx.fiestas.victoria, dibujo: 'biznaga' })
    const nombre = FERIA_COMPROBADA.includes(ano) ? tx.fiestas.feria : tx.fiestas.feriaAproximada
    for (let i = 0; i < 8; i++) lista.push({ fecha: sumarDias(feria(ano)[0], i), nombre, dibujo: 'farolillo', periodo: true })
  }
  // Las que duran un día van delante de las que duran una semana.
  return lista.sort((a, b) => (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : Number(a.periodo ?? false) - Number(b.periodo ?? false)))
}
