import { describe, expect, it } from 'vitest'
import { expandir, leer } from './leer'

const MADRID = 'Europe/Madrid'
const evento = (...lineas: string[]) => ['BEGIN:VEVENT', ...lineas, 'END:VEVENT'].join('\r\n')
const calendario = (...trozos: string[]) => ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Google Inc//Google Calendar 70.9054//EN', ...trozos, 'END:VCALENDAR', ''].join('\r\n')
const ver = (texto: string, desde = '2026-01-01', hasta = '2026-12-31', zona = MADRID) =>
  expandir(leer(texto), desde, hasta, zona).sort((a, b) => (a.desde + (a.hora ?? '')).localeCompare(b.desde + (b.hora ?? '')))
/** «fecha hora-hora», o «fecha» si dura el día. */
const cuando = (...args: Parameters<typeof ver>) =>
  ver(...args).map((o) => o.desde + (o.hasta === o.desde ? '' : `>${o.hasta}`) + (o.hora ? ` ${o.hora}-${o.horaFin}` : ''))

describe('eventos sueltos', () => {
  it('de todo el día y de varios: el último día de Google no cuenta', () => {
    expect(cuando(calendario(
      evento('UID:a', 'DTSTART;VALUE=DATE:20260314', 'DTEND;VALUE=DATE:20260315'),
      evento('UID:b', 'DTSTART;VALUE=DATE:20260401', 'DTEND;VALUE=DATE:20260406'),
      evento('UID:c', 'DTSTART;VALUE=DATE:20260501'),
      evento('UID:d', 'DTSTART;VALUE=DATE:20260601', 'DURATION:P2D'),
    ))).toEqual(['2026-03-14', '2026-04-01>2026-04-05', '2026-05-01', '2026-06-01>2026-06-02'])
  })
  it('con hora, de una noche a otra y sin duración', () => {
    expect(cuando(calendario(
      evento('UID:a', 'DTSTART;TZID=Europe/Madrid:20260310T090000', 'DTEND;TZID=Europe/Madrid:20260310T103000'),
      evento('UID:b', 'DTSTART;TZID=Europe/Madrid:20260311T230000', 'DTEND;TZID=Europe/Madrid:20260312T020000'),
      evento('UID:c', 'DTSTART;TZID=Europe/Madrid:20260313T220000', 'DTEND;TZID=Europe/Madrid:20260314T000000'),
      evento('UID:d', 'DTSTART:20260315T100000Z'),
      evento('UID:e', 'DTSTART:20260316T100000', 'DURATION:PT45M'),
    ))).toEqual(['2026-03-10 09:00-10:30', '2026-03-11>2026-03-12 23:00-02:00', '2026-03-13 22:00-00:00', '2026-03-15 11:00-11:00', '2026-03-16 10:00-10:45'])
  })
  it('entra lo que toca la ventana, aunque empiece antes o acabe después', () => {
    const c = calendario(evento('UID:a', 'DTSTART;VALUE=DATE:20260101', 'DTEND;VALUE=DATE:20270101'), evento('UID:b', 'DTSTART:20260309T230000Z', 'DTEND:20260310T000000Z'))
    expect(cuando(c, '2026-03-10', '2026-03-10', 'UTC')).toEqual(['2026-01-01>2026-12-31'])
    expect(cuando(c, '2026-03-09', '2026-03-09', 'UTC')).toHaveLength(2)
  })
  it('los cancelados no salen', () => {
    expect(ver(calendario(evento('UID:a', 'DTSTART:20260310T090000Z', 'STATUS:CANCELLED')))).toEqual([])
  })
})

describe('zonas horarias y cambio de hora', () => {
  it('lo de otra zona sale a la hora de aquí, y puede caer en otro día', () => {
    const c = calendario(
      evento('UID:ny', 'DTSTART;TZID=America/New_York:20260320T190000', 'DTEND;TZID=America/New_York:20260320T200000'),
      evento('UID:tokio', 'DTSTART;TZID=Asia/Tokyo:20260321T080000', 'DTEND;TZID=Asia/Tokyo:20260321T090000'),
      evento('UID:india', 'DTSTART;TZID=Asia/Kolkata:20260322T100000', 'DTEND;TZID=Asia/Kolkata:20260322T110000'),
    )
    // Entre el 8 y el 29 de marzo, Nueva York ya ha cambiado la hora y Madrid todavía no.
    expect(cuando(c)).toEqual(['2026-03-21 00:00-01:00', '2026-03-21 00:00-01:00', '2026-03-22 05:30-06:30'])
    expect(cuando(c, '2026-01-01', '2026-12-31', 'America/New_York')[0]).toBe('2026-03-20 19:00-20:00')
  })
  it('una serie sigue a su hora al cambiar el reloj, y la de otra zona se mueve lo que toca', () => {
    const c = (zona: string) => calendario(evento('UID:a', `DTSTART;TZID=${zona}:20260322T090000`, `DTEND;TZID=${zona}:20260322T100000`, 'RRULE:FREQ=WEEKLY;COUNT=3'))
    expect(cuando(c(MADRID))).toEqual(['2026-03-22 09:00-10:00', '2026-03-29 09:00-10:00', '2026-04-05 09:00-10:00'])
    expect(cuando(c('UTC'))).toEqual(['2026-03-22 10:00-11:00', '2026-03-29 11:00-12:00', '2026-04-05 11:00-12:00'])
    expect(cuando(c('America/New_York'))).toEqual(['2026-03-22 14:00-15:00', '2026-03-29 15:00-16:00', '2026-04-05 15:00-16:00'])
  })
  it('la hora que no existe se adelanta y de la que se repite vale la primera', () => {
    expect(cuando(calendario(
      evento('UID:a', 'DTSTART;TZID=Europe/Madrid:20260329T023000', 'DURATION:PT30M'),
      evento('UID:b', 'DTSTART;TZID=Europe/Madrid:20261025T023000', 'DURATION:PT1H'),
    ))).toEqual(['2026-03-29 03:30-04:00', '2026-10-25 02:30-02:30'])
    expect(ver(calendario(evento('UID:b', 'DTSTART;TZID=Europe/Madrid:20261025T023000', 'DURATION:PT1H')))[0]!.clave).toBe('2026-10-25T00:30:00')
  })
  it('una zona sin nombre conocido usa la que trae el archivo', () => {
    const zona = ['BEGIN:VTIMEZONE', 'TZID:Hora de la oficina', 'BEGIN:STANDARD', 'DTSTART:19701025T030000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'TZOFFSETFROM:-0300', 'TZOFFSETTO:-0400', 'END:STANDARD',
      'BEGIN:DAYLIGHT', 'DTSTART:19700329T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'TZOFFSETFROM:-0400', 'TZOFFSETTO:-0300', 'END:DAYLIGHT', 'END:VTIMEZONE'].join('\r\n')
    const uno = (dia: string) => evento(`UID:${dia}`, `DTSTART;TZID="Hora de la oficina":${dia}T120000`, 'DURATION:PT1H')
    expect(cuando(calendario(zona, uno('20260115'), uno('20260715')))).toEqual(['2026-01-15 17:00-18:00', '2026-07-15 17:00-18:00'])
    // Sin la definición, al menos sale a esa hora.
    expect(cuando(calendario(uno('20260115')))).toEqual(['2026-01-15 12:00-13:00'])
  })
})

describe('repeticiones', () => {
  const serie = (...mas: string[]) => evento('UID:s', 'SUMMARY:Clase', 'DTSTART;TZID=Europe/Madrid:20260302T100000', 'DTEND;TZID=Europe/Madrid:20260302T110000', ...mas)
  const cambio = (dia: string, ...mas: string[]) => evento('UID:s', `RECURRENCE-ID;TZID=Europe/Madrid:${dia}T100000`, ...mas)

  it('las reglas de siempre', () => {
    const con = (regla: string, hasta?: string) => cuando(calendario(serie(`RRULE:${regla}`)), '2026-01-01', hasta).map((c) => c.slice(5, 10))
    expect(con('FREQ=WEEKLY;BYDAY=MO,WE;COUNT=4')).toEqual(['03-02', '03-04', '03-09', '03-11'])
    expect(con('FREQ=WEEKLY;INTERVAL=2;COUNT=3')).toEqual(['03-02', '03-16', '03-30'])
    expect(con('FREQ=MONTHLY;BYDAY=1MO;COUNT=3')).toEqual(['03-02', '04-06', '05-04'])
    expect(con('FREQ=MONTHLY;BYDAY=-1FR;COUNT=3')).toEqual(['03-02', '03-27', '04-24', '05-29'])
    expect(con('FREQ=MONTHLY;BYMONTHDAY=31;COUNT=2')).toEqual(['03-02', '03-31', '05-31'])
    expect(con('FREQ=DAILY', '2026-03-04')).toEqual(['03-02', '03-03', '03-04'])
  })
  it('el límite cuenta en la hora de la serie, con y sin hora', () => {
    const hasta = (u: string) => cuando(calendario(serie(`RRULE:FREQ=DAILY;UNTIL=${u}`))).length
    expect(hasta('20260304T090000Z')).toBe(3)
    expect(hasta('20260304T085959Z')).toBe(2)
    expect(hasta('20260304')).toBe(3)
    expect(cuando(calendario(evento('UID:d', 'DTSTART;VALUE=DATE:20260302', 'RRULE:FREQ=DAILY;UNTIL=20260304')))).toHaveLength(3)
  })
  it('una serie de hace muchos años llega hasta hoy', () => {
    const c = calendario(evento('UID:s', 'DTSTART;TZID=Europe/Madrid:19990104T100000', 'DTEND;TZID=Europe/Madrid:19990104T110000', 'RRULE:FREQ=DAILY'))
    expect(cuando(c, '2026-07-01', '2026-07-02')).toEqual(['2026-07-01 10:00-11:00', '2026-07-02 10:00-11:00'])
    expect(cuando(calendario(evento('UID:c', 'DTSTART;VALUE=DATE:19600229', 'RRULE:FREQ=YEARLY')), '2024-01-01', '2028-12-31')).toEqual(['2024-02-29', '2028-02-29'])
    expect(cuando(calendario(evento('UID:c', 'DTSTART;VALUE=DATE:20260131', 'RRULE:FREQ=MONTHLY;COUNT=3')))).toEqual(['2026-01-31', '2026-03-31', '2026-05-31'])
  })
  it('días quitados, vengan en la zona que vengan', () => {
    expect(cuando(calendario(serie('RRULE:FREQ=DAILY;COUNT=5', 'EXDATE;TZID=Europe/Madrid:20260303T100000', 'EXDATE:20260304T090000Z', 'EXDATE;VALUE=DATE:20260305')))).toEqual(['2026-03-02 10:00-11:00', '2026-03-06 10:00-11:00'])
  })
  it('días añadidos, también desde otra zona', () => {
    expect(cuando(calendario(serie('RDATE;TZID=Europe/Madrid:20260310T100000,20260312T100000', 'RDATE:20260701T080000Z')))).toEqual(['2026-03-02 10:00-11:00', '2026-03-10 10:00-11:00', '2026-03-12 10:00-11:00', '2026-07-01 10:00-11:00'])
  })
  it('un día movido, otro cambiado y otro cancelado', () => {
    const c = calendario(serie('RRULE:FREQ=WEEKLY;COUNT=4'),
      cambio('20260309', 'SUMMARY:Clase (movida)', 'DTSTART;TZID=Europe/Madrid:20260311T170000', 'DTEND;TZID=Europe/Madrid:20260311T183000'),
      cambio('20260316', 'STATUS:CANCELLED', 'DTSTART;TZID=Europe/Madrid:20260316T100000'))
    expect(cuando(c)).toEqual(['2026-03-02 10:00-11:00', '2026-03-11 17:00-18:30', '2026-03-23 10:00-11:00'])
    expect(ver(c)[1]).toMatchObject({ clave: '2026-03-09T09:00:00', ficha: { titulo: 'Clase (movida)', uid: 's', repite: true } })
  })
  it('un día movido muy lejos entra y sale de la ventana como debe', () => {
    const c = calendario(serie('RRULE:FREQ=WEEKLY;COUNT=4'), cambio('20260309', 'DTSTART;TZID=Europe/Madrid:20260901T100000', 'DTEND;TZID=Europe/Madrid:20260901T110000'))
    expect(cuando(c, '2026-09-01', '2026-09-30')).toEqual(['2026-09-01 10:00-11:00'])
    expect(cuando(c, '2026-03-08', '2026-03-10')).toEqual([])
  })
  it('un cambio sin su serie sale igual', () => {
    expect(cuando(calendario(cambio('20260309', 'DTSTART:20260309T100000Z', 'DURATION:PT1H')))).toEqual(['2026-03-09 11:00-12:00'])
  })
  it('cada día se llama igual aunque el ordenador cambie de zona', () => {
    const c = calendario(serie('RRULE:FREQ=WEEKLY;COUNT=2'))
    const claves = (zona: string) => ver(c, '2026-01-01', '2026-12-31', zona).map((o) => o.clave)
    expect(claves('Asia/Tokyo')).toEqual(claves(MADRID))
    expect(claves(MADRID)).toEqual(['2026-03-02T09:00:00', '2026-03-09T09:00:00'])
  })
})

describe('contenido', () => {
  it('tildes, emojis y líneas partidas por la mitad', () => {
    // Google corta a 75 bytes y sigue en la línea de abajo con un espacio.
    const texto = calendario(evento('UID:a', 'DTSTART:20260310T090000Z', 'SUMMARY:Cumpleaños de Íñigo 🎂👨‍👩‍👧 en la pe', ' ña\\, a las nueve', 'LOCATION:Calle Mayor\\, 3\\; bajo', 'DESCRIPTION:Una\\nDos'))
    expect(ver(texto)[0]!.ficha).toMatchObject({ titulo: 'Cumpleaños de Íñigo 🎂👨‍👩‍👧 en la peña, a las nueve', lugar: 'Calle Mayor, 3; bajo', descripcion: 'Una\nDos' })
  })
  it('nada de lo que venga deja de ser texto', () => {
    const { titulo, descripcion } = ver(calendario(evento('UID:a', 'DTSTART:20260310T090000Z', 'SUMMARY:<img src=x onerror=alert(1)>',
      'DESCRIPTION:<script>alert(1)</script><p>Hola &amp; <b>adiós</b></p><a href="https://ejemplo.es/x">Sala</a>&lt;script&gt;')))[0]!.ficha
    expect(titulo).toBe('<img src=x onerror=alert(1)>')
    expect(descripcion).toBe('Hola & adiós\nSala (https://ejemplo.es/x)<script>')
  })
  it('los avisos de dentro no cuentan como evento', () => {
    const c = calendario(evento('UID:a', 'SUMMARY:Bueno', 'DTSTART:20260310T090000Z', 'BEGIN:VALARM', 'DESCRIPTION:Aviso', 'TRIGGER:-PT10M', 'END:VALARM', 'LOCATION:Sala'))
    expect(ver(c)[0]!.ficha).toMatchObject({ titulo: 'Bueno', descripcion: '', lugar: 'Sala' })
  })
  it('uno roto no se lleva a los demás', () => {
    const leido = leer(calendario(evento('UID:a', 'SUMMARY:sin fecha'), evento('UID:b', 'DTSTART:ayer'), 'BEGIN:VTIMEZONE\r\nTZID:rota\r\nBEGIN:STANDARD\r\nEND:STANDARD\r\nEND:VTIMEZONE',
      evento('UID:r', 'DTSTART:20260310T090000Z', 'RRULE:FREQ=CADA_RATO'), evento('UID:c', 'DTSTART:20260310T090000Z')))
    const vistos = expandir(leido, '2026-01-01', '2026-12-31', MADRID).map((o) => o.ficha.uid)
    expect(vistos).toContain('c')
    expect(leido.saltados).toBeGreaterThanOrEqual(2)
  })
  it('lo que no es un calendario se dice', () => {
    for (const malo of ['', '<html></html>', 'BEGIN:VCARD']) expect(() => leer(malo)).toThrow()
    expect(ver(calendario())).toEqual([])
  })
})

describe('mucho', () => {
  it('miles de eventos y series largas, sin atascarse', () => {
    const muchos = Array.from({ length: 6000 }, (_, i) => {
      const dia = new Date(Date.UTC(2015, 0, 1 + (i % 4300))).toISOString().slice(0, 10).replaceAll('-', '')
      return evento(`UID:n${i}`, `SUMMARY:Evento número ${i}`, `DTSTART;TZID=Europe/Madrid:${dia}T100000`, `DTEND;TZID=Europe/Madrid:${dia}T110000`, 'DESCRIPTION:Un texto cualquiera')
    })
    const series = Array.from({ length: 150 }, (_, i) => evento(`UID:s${i}`, `DTSTART;TZID=Europe/Madrid:2016010${1 + (i % 9)}T100000`, 'DURATION:PT1H', `RRULE:FREQ=${i % 2 ? 'DAILY' : 'WEEKLY'}`))
    const antes = performance.now()
    const vistos = ver(calendario(...muchos, ...series))
    expect(vistos.length).toBeGreaterThan(30_000)
    expect(performance.now() - antes).toBeLessThan(15_000)
  }, 20_000)
  it('una regla abusiva para sola', () => {
    const c = calendario(evento('UID:a', 'DTSTART:20000101T000000Z', 'RRULE:FREQ=SECONDLY'), evento('UID:b', 'DTSTART:20260301T000000Z', 'RRULE:FREQ=MINUTELY'), evento('UID:c', 'DTSTART:20260301T000000Z', 'RRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=30'))
    const antes = performance.now()
    expect(ver(c).length).toBeLessThan(6000)
    expect(performance.now() - antes).toBeLessThan(5000)
  }, 20_000)
})
