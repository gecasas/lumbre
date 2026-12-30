import { claveBloque, visible } from '../hoy/bloques'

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
  const textoRueda = 'La rueda enseña qué llevas mejor y qué te cuesta más.'
  const textoAno = 'En el año hay un cuadro por cada día: pulsa uno para abrirlo, verlo o corregirlo.'
  const pasos: (Paso | false)[] = [
    { id: 'cabecera', titulo: 'Tu día', texto: `Aquí ves la fecha, la hora y el tiempo que hace en ${ciudad}. Con las flechas pasas a otros días.`, zonas: ['.cabecera'], corte: 'final' },
    se('habitos') && {
      id: 'habitos', titulo: 'Tus hábitos',
      texto: `${hayHabitos ? 'Cuando cumplas un hábito, pulsa sobre él; si es algo que quieres dejar y caes, mantén pulsado «He caído».' : 'Aquí estarán tus hábitos: cuando cumplas uno, pulsa sobre él, y si caes en algo que quieres dejar, mantén pulsado «He caído».'} Los días seguidos son tu racha y hacen crecer el fuego; el margen de descanso te deja fallar algún día sin perderla.`,
      zonas: ['section.bloque[data-bloque="habitos"], .vacio-habitos'], corte: 'principio',
    },
    se('animo') && { id: 'animo', titulo: 'Cómo estás', texto: 'Pulsa una cara para el ánimo y una pila para la energía. Con los días verás en la gráfica cómo cambian.', zonas: ['section[aria-labelledby="t-animo"]'], corte: 'principio' },
    se('tarjetas') && {
      id: 'tarjetas', titulo: 'Seguimiento',
      texto: hayTarjetas ? 'Lo que se cuenta, como vasos de agua u horas de sueño, se apunta con los botones − y +. También puedes escribir el número.' : 'Aquí irá lo que se cuenta, como vasos de agua u horas de sueño. Se crea con «Añadir» y se apunta con los botones − y +.',
      zonas: ['section[aria-labelledby="t-tarjetas"]'], corte: 'principio',
    },
    se('pendientes') && { id: 'pendientes', titulo: 'Cuando pueda', texto: 'Apunta aquí lo que tengas que hacer sin prisa. Si escribes un día, como «dentista el jueves 16:30», va solo al calendario.', zonas: ['section[aria-labelledby="t-pendientes"]'], corte: 'principio' },
    (rueda || ano) && {
      id: 'ano', titulo: 'Cómo vas', texto: [rueda && textoRueda, ano && textoAno].filter(Boolean).join(' '),
      zonas: [...(rueda ? [RUEDA] : []), ...(ano ? [ANO] : [])], corte: ano ? 'final' : 'principio',
    },
    { id: 'menu', titulo: 'El menú', texto: 'Pulsa la llama para ir al resto: en Calendario salen también tu cumpleaños, tus vacaciones y las fiestas, y en Objetivos cada paso se completa manteniéndolo pulsado. En Ajustes eliges el estilo y los colores, pones esas fechas y puedes ver este tour otra vez.', zonas: ['.boton-menu'], corte: 'principio' },
    { id: 'farola', titulo: 'Un secreto', texto: '', zonas: [], corte: 'principio' },
  ]
  return pasos.filter((p) => p !== false)
}

/** En una ventana estrecha el faro no sale en el dibujo. */
export const textoSecreto = (cabeElFaro: boolean): string =>
  `${cabeElFaro ? 'Haz tres clics seguidos en el faro.' : 'Pulsa a la vez las teclas Ctrl, Mayús y F.'} Se abre un panel para lanzar sorpresas y cambiar la hora y el tiempo del paisaje, sin tocar tus datos.`
