/** Las fichas del álbum: una por evento, y una más por cada cosa que saca el pescador. Funciones puras. */
import { CATALOGO } from '../paisaje/catalogo'
import { apuntar, leerHistorial, type Salida } from '../paisaje/cuando'
import type { Dibujo } from '../paisaje/dibujos'
import { TIEMPOS, type Tiempo } from '../paisaje/escena'
import { esGrande, type Sorpresa } from '../paisaje/sorpresa'
import { CAPTURAS } from '../paisaje/sorpresas/pescador'
import { tx } from '../idioma'
import type { TextosEvento } from '../idioma/formatos'
import { CLASIFICACION, RAREZAS, type Rareza } from './rareza'

export interface Ficha {
  id: string
  /** Como los demás textos, se lee cada vez, en el idioma de ese momento. */
  readonly titulo: string
  rareza: Rareza
  retrato: Dibujo
  /** Lo que se lee cuando ya se ha visto. */
  readonly cuento: string
  /** Lo que se lee mientras falta: intriga y no lo dice. */
  readonly pista: string
  sorpresa: Sorpresa
  /** Solo en las capturas: qué forma del pescador es. */
  forma?: number
}

const rarezaDe = new Map(RAREZAS.flatMap((r) => CLASIFICACION[r].map((id) => [id, r] as const)))
const textosDe = (id: string): TextosEvento | undefined => (tx.eventos as Readonly<Record<string, TextosEvento>>)[id]
const crear = (id: string, retrato: Dibujo, sorpresa: Sorpresa, forma?: number): Ficha => {
  const rareza = rarezaDe.get(id)
  if (!rareza || !textosDe(id)) throw new Error(`A «${id}» le falta ${rareza ? 'el texto en src/idioma' : 'la rareza en rareza.ts'}`)
  return {
    id, rareza, retrato, sorpresa, ...(forma !== undefined && { forma }),
    get titulo() { return textosDe(id)!.titulo },
    get cuento() { return textosDe(id)!.cuento },
    get pista() { return textosDe(id)!.pista },
  }
}
/** Cómo se llama cada manera de salir. */
export const formasDe = (s: Sorpresa): readonly string[] | undefined => textosDe(s.id)?.formas

/** En cada trofeo, por el orden en que están escritas en `rareza.ts`. */
export const FICHAS: readonly Ficha[] = (() => {
  const todas = CATALOGO.flatMap((s) => [
    crear(s.id, s.retrato, s),
    ...(s.id === 'pescador' ? CAPTURAS.map((c) => crear(c.id, c.retrato, s, c.forma)) : []),
  ])
  const puesto = [...rarezaDe.keys()]
  return todas.sort((a, b) => puesto.indexOf(a.id) - puesto.indexOf(b.id))
})()
export const FICHA: ReadonlyMap<string, Ficha> = new Map(FICHAS.map((f) => [f.id, f]))

/** El dragón colecciona colores: cada uno se apunta aparte, sin ser otra ficha. */
export const claveColor = (t: Tiempo): string => `dragon.${t}`

/** Qué se consigue al ver un evento con esa forma: él, lo que saque el pescador y quien salga con él. */
export function fichasDe(s: Sorpresa, forma: number): string[] {
  const captura = s.id === 'pescador' ? CAPTURAS.find((c) => c.forma === forma)?.id : undefined
  return [s.id, ...(captura ? [captura] : []), ...(s.tambien?.(forma) ?? [])]
}

export type Visto = ReadonlyMap<string, Salida>
export const leerVisto = (ajustes: ReadonlyMap<string, string>): Visto => leerHistorial(ajustes)
export const coloresVistos = (visto: Visto): Tiempo[] => TIEMPOS.filter((t) => visto.has(claveColor(t)))

/** Lo grande se cuenta cada vez; lo de todos los días, una vez al día. */
export const cuentaVeces = (f: Ficha): boolean => f.forma === undefined && esGrande(f.sorpresa)

export interface Cuenta { hay: number; de: number; completa: boolean }
export function cuentaDe(visto: Visto, rareza?: Rareza): Cuenta {
  const suyas = FICHAS.filter((f) => !rareza || f.rareza === rareza)
  const hay = suyas.filter((f) => visto.has(f.id)).length
  return { hay, de: suyas.length, completa: hay === suyas.length }
}

/** Lo que se guarda al ver esa ficha, o ese color del dragón, una vez más. */
export function anotar(id: string, antes: Salida | undefined, ahora: Date): string | null {
  const f = FICHA.get(id)
  return apuntar(!f || cuentaVeces(f), antes, ahora)
}
