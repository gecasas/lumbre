/**
 * Calendarios inventados con el formato de Google. Nada es de nadie: ni nombres, ni sitios, ni correos.
 *
 * Sin `import`, para que `scripts/google-de-prueba.mjs` lo use tal cual desde Node.
 */
export interface CalendarioInventado {
  id: string
  nombre: string
  color: string
  ics: string
}

const DIA = 86_400_000
const dosCifras = (n: number) => String(n).padStart(2, '0')

/** Google corta las líneas a 75 bytes, aunque sea por la mitad de una palabra. */
function plegar(linea: string): string {
  const [codificar, trozos] = [new TextEncoder(), [] as string[]]
  let trozo = ''
  for (const letra of linea) {
    if (codificar.encode(trozo + letra).length > (trozos.length ? 74 : 75)) {
      trozos.push(trozo)
      trozo = ''
    }
    trozo += letra
  }
  return [...trozos, trozo].join('\r\n ')
}
const escapar = (t: string) => t.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n')

const ZONA = `BEGIN:VTIMEZONE
TZID:Europe/Madrid
X-LIC-LOCATION:Europe/Madrid
BEGIN:DAYLIGHT
TZOFFSETFROM:+0100
TZOFFSETTO:+0200
TZNAME:CEST
DTSTART:19700329T020000
RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU
END:DAYLIGHT
BEGIN:STANDARD
TZOFFSETFROM:+0200
TZOFFSETTO:+0100
TZNAME:CET
DTSTART:19701025T030000
RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU
END:STANDARD
END:VTIMEZONE`

interface Datos {
  uid: string
  titulo: string
  /** Días desde hoy. */
  dia: number
  hora?: string
  minutos?: number
  /** Si no lleva hora. */
  dias?: number
  zona?: string
  lugar?: string
  nota?: string
  mas?: string[]
}

/** `hoy` es `AAAA-MM-DD`. */
export function calendariosInventados(hoy: string, cuantos = 3000): CalendarioInventado[] {
  const base = Date.parse(`${hoy}T00:00:00Z`)
  const semana = (new Date(base).getUTCDay() + 6) % 7
  const fecha = (dia: number) => new Date(base + dia * DIA).toISOString().slice(0, 10).replaceAll('-', '')
  const momento = (dia: number, hora: string, minutos = 0) => {
    const [h, m] = hora.split(':').map(Number) as [number, number]
    const total = h * 60 + m + minutos
    return `${fecha(dia + Math.floor(total / 1440))}T${dosCifras(Math.floor(total / 60) % 24)}${dosCifras(total % 60)}00`
  }
  const evento = ({ uid, titulo, dia, hora, minutos = 60, dias = 1, zona = 'Europe/Madrid', lugar = '', nota = '', mas = [] }: Datos): string => [
    'BEGIN:VEVENT',
    ...(hora ? [`DTSTART;TZID=${zona}:${momento(dia, hora)}`, `DTEND;TZID=${zona}:${momento(dia, hora, minutos)}`] : [`DTSTART;VALUE=DATE:${fecha(dia)}`, `DTEND;VALUE=DATE:${fecha(dia + dias)}`]),
    ...mas, `DTSTAMP:${fecha(0)}T080000Z`, `UID:${uid}@prueba.invalid`, `DESCRIPTION:${escapar(nota)}`, `LOCATION:${escapar(lugar)}`, 'SEQUENCE:0', 'STATUS:CONFIRMED', `SUMMARY:${escapar(titulo)}`, 'TRANSP:OPAQUE', 'END:VEVENT',
  ].map(plegar).join('\n')
  const calendario = (nombre: string, eventos: string[]) => [
    'BEGIN:VCALENDAR', 'PRODID:-//Google Inc//Google Calendar 70.9054//EN', 'VERSION:2.0', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', `X-WR-CALNAME:${nombre}`, 'X-WR-TIMEZONE:Europe/Madrid', ZONA, ...eventos, 'END:VCALENDAR', '',
  ].join('\n').replace(/\r?\n/g, '\r\n')
  const excepcion = (dia: number, hora: string) => `RECURRENCE-ID;TZID=Europe/Madrid:${momento(dia, hora)}`

  const lunes = -semana
  const trabajo = [
    evento({ uid: 'diaria', titulo: 'Reunión diaria', dia: lunes - 70, hora: '09:15', minutos: 15, lugar: 'Sala azul', nota: '<b>Orden del día</b><ul><li>Ayer</li><li>Hoy</li></ul>', mas: ['RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR', `EXDATE;TZID=Europe/Madrid:${momento(lunes + 1, '09:15')}`] }),
    evento({ uid: 'equipo', titulo: 'Equipo, semanal', dia: lunes - 28 + 2, hora: '12:00', minutos: 60, mas: ['RRULE:FREQ=WEEKLY'] }),
    evento({ uid: 'equipo', titulo: 'Equipo, semanal (movida)', dia: lunes + 3, hora: '16:00', minutos: 90, mas: [excepcion(lunes + 2, '12:00')] }),
    evento({ uid: 'lejos', titulo: 'Llamada con Nueva York', dia: 1, hora: '10:00', minutos: 45, zona: 'America/New_York', nota: 'Allí son las diez de la mañana.\nSala: https://ejemplo.invalid/llamada' }),
    evento({ uid: 'congreso', titulo: 'Congreso en Bilbao', dia: 5, dias: 3, lugar: 'Palacio Euskalduna, Bilbao' }),
    evento({ uid: 'guardia', titulo: 'Guardia de noche', dia: 2, hora: '22:00', minutos: 480 }),
  ]
  const familia = [
    evento({ uid: 'cumple', titulo: 'Cumpleaños de la abuela 🎂', dia: 0, mas: ['RRULE:FREQ=YEARLY'] }),
    evento({ uid: 'cena', titulo: 'Cena con Íñigo y Begoña 👨‍👩‍👧', dia: 0, hora: '21:30', minutos: 150, lugar: 'Plaza Mayor, 4', nota: 'Llevar el postre.' }),
    evento({ uid: 'viaje', titulo: 'Viaje a la sierra', dia: 9, dias: 5 }),
    evento({ uid: 'piano', titulo: 'Clase de piano', dia: lunes - 14 + 1, hora: '17:30', minutos: 60, mas: ['RRULE:FREQ=WEEKLY;BYDAY=TU,TH'] }),
    // Lo que alguien podría mandar en una invitación con mala idea.
    evento({ uid: 'raro', titulo: '<img src=x onerror=alert(1)> Invitación rara', dia: 3, hora: '11:00', nota: '<script>alert(1)</script><a href="javascript:alert(1)">Pulsa aquí</a> & <i>nada más</i>' }),
  ]
  const curso = [
    ...['Cálculo', 'Física', 'Redes', 'Bases de datos', 'Estadística', 'Inglés', 'Tutoría'].map((titulo, i) =>
      evento({ uid: `clase-${i}`, titulo, dia: lunes - 21 + (i % 5), hora: ['08:30', '10:30', '12:30'][i % 3]!, minutos: 110, lugar: `Aula ${i + 1}`, mas: ['RRULE:FREQ=WEEKLY;COUNT=20'] })),
    // Un día a reventar, para ver que sigue legible.
    ...Array.from({ length: 14 }, (_, i) => evento({ uid: `jornada-${i}`, titulo: `Jornada abierta: charla ${i + 1}`, dia: 1, hora: `${dosCifras(10 + (i % 3))}:${i % 2 ? '30' : '00'}`, minutos: 60 })),
    ...Array.from({ length: 7 }, (_, i) => evento({ uid: `plazo-${i}`, titulo: `Plazo de matrícula ${i + 1}`, dia: 1 })),
  ]
  const muchos = Array.from({ length: cuantos }, (_, i) =>
    evento({ uid: `antiguo-${i}`, titulo: `Asunto número ${i + 1}`, dia: -Math.floor((i * 3650) / cuantos) - 3, hora: `${dosCifras(8 + (i % 11))}:00`, nota: 'Un texto cualquiera, para que ocupe lo suyo.' }))
  return [
    { id: 'trabajo', nombre: 'Trabajo', color: 'cielo', ics: calendario('Trabajo', trabajo) },
    { id: 'familia', nombre: 'Familia', color: 'rosa', ics: calendario('Familia', familia) },
    { id: 'curso', nombre: 'Universidad', color: 'menta', ics: calendario('Universidad', curso) },
    { id: 'muchos', nombre: 'Diez años de cosas', color: 'arena', ics: calendario('Diez años de cosas', muchos) },
  ]
}
