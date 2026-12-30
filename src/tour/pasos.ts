import { claveBloque, visible } from '../hoy/bloques'
import { tx } from '../idioma'

export interface Paso {
  id: 'cabecera' | 'habitos' | 'animo' | 'tarjetas' | 'pendientes' | 'ano' | 'menu' | 'farola'
  titulo: string
  texto: string
  /** Lo que se resalta: si son varias zonas, desde la primera hasta la última. */
  zonas: readonly string[]
  /** Si no cabe entera, qué parte se enseña. */
  corte: 'principio' | 'final'
}

interface Situacion {
  ajustes: ReadonlyMap<string, string>
  ciudad: string
  hayHabitos: boolean
  hayTarjetas: boolean
}

const RUEDA = 'section[aria-labelledby="t-rueda"]'
const ANO = 'section[aria-labelledby="t-ano"]'

/** Los pasos de lo que de verdad se ve: lo oculto se salta, y de lo vacío se cuenta qué habrá. */
export function pasosDelTour({ ajustes, ciudad, hayHabitos, hayTarjetas }: Situacion): Paso[] {
  const se = (id: Parameters<typeof claveBloque>[0]) => visible(ajustes, claveBloque(id))
  // Sin hábitos, la rueda y el año no están.
  const [rueda, ano] = [se('rueda') && hayHabitos, se('ano') && hayHabitos]
  const textoRueda = tx.tour.rueda
  const textoAno = tx.tour.ano
  const pasos: (Paso | false)[] = [
    { id: 'cabecera', titulo: tx.tour.cabecera.titulo, texto: tx.tour.cabecera.texto(ciudad), zonas: ['.cabecera'], corte: 'final' },
    se('habitos') && {
      id: 'habitos', titulo: tx.tour.habitos.titulo,
      texto: tx.tour.habitos.texto(hayHabitos),
      zonas: ['section.bloque[data-bloque="habitos"], .vacio-habitos'], corte: 'principio',
    },
    se('animo') && { id: 'animo', titulo: tx.tour.animo.titulo, texto: tx.tour.animo.texto, zonas: ['section[aria-labelledby="t-animo"]'], corte: 'principio' },
    se('tarjetas') && {
      id: 'tarjetas', titulo: tx.tarjetas.titulo,
      texto: hayTarjetas ? tx.tour.tarjetas.texto : tx.tour.tarjetas.vacio,
      zonas: ['section[aria-labelledby="t-tarjetas"]'], corte: 'principio',
    },
    se('pendientes') && { id: 'pendientes', titulo: tx.bloques.pendientes, texto: tx.tour.pendientes.texto, zonas: ['section[aria-labelledby="t-pendientes"]'], corte: 'principio' },
    (rueda || ano) && {
      id: 'ano', titulo: tx.tour.comoVas, texto: [rueda && textoRueda, ano && textoAno].filter(Boolean).join(' '),
      zonas: [...(rueda ? [RUEDA] : []), ...(ano ? [ANO] : [])], corte: ano ? 'final' : 'principio',
    },
    { id: 'menu', titulo: tx.tour.menu.titulo, texto: tx.tour.menu.texto, zonas: ['.boton-menu'], corte: 'principio' },
    { id: 'farola', titulo: tx.tour.secreto.titulo, texto: '', zonas: [], corte: 'principio' },
  ]
  return pasos.filter((p) => p !== false)
}

/** En una ventana estrecha el faro no sale en el dibujo. */
export const textoSecreto = (cabeElFaro: boolean): string => tx.tour.secreto.texto(cabeElFaro)
