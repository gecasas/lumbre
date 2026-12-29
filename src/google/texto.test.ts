import { expect, it } from 'vitest'
import { problemaEnlace } from './enlace'
import { aTexto, enUnaLinea } from './texto'

it('quita las etiquetas y deja lo que solo lo parece', () => {
  expect(aTexto('si a < b y b > c')).toBe('si a < b y b > c')
  expect(aTexto('<ul><li>Uno</li><li>Dos</li></ul>')).toBe('- Uno\n\n- Dos')
  expect(aTexto('a<br>b<br/>c')).toBe('a\nb\nc')
  expect(aTexto('<a href="https://a.es">https://a.es</a>')).toBe('https://a.es')
  expect(aTexto('<a href="javascript:alert(1)">Pulsa</a>')).toBe('Pulsa')
  expect(aTexto('&#128512; &#x1F600; &#xD800; &nbsp;&copy;')).toBe('😀 😀 &#xD800;  &copy;')
})
it('quita lo invisible, que puede dar la vuelta al texto', () => {
  expect(enUnaLinea('\u202Efactura\u0000\n  de  luz\u2066', 50)).toBe('factura de luz')
  expect(enUnaLinea('👨‍👩‍👧', 50)).toBe('👨‍👩‍👧')
})
it('recorta lo enorme sin partir un emoji', () => {
  expect(enUnaLinea('ab😀cd', 3)).toBe('ab…')
  const antes = performance.now()
  expect(aTexto('<a '.repeat(500_000)).length).toBeLessThanOrEqual(10_001)
  expect(aTexto('<script>'.repeat(100_000)).length).toBeLessThanOrEqual(10_001)
  expect(performance.now() - antes).toBeLessThan(2000)
})

const SECRETO = 'https://calendar.google.com/calendar/ical/inventado%40group.calendar.google.com/private-0123456789abcdef0123456789abcdef/basic.ics'
it('solo vale el enlace secreto, y explica cuál es', () => {
  expect(problemaEnlace(SECRETO)).toBeNull()
  expect(problemaEnlace(`  ${SECRETO}\n`)).toBeNull()
  const casos: [string, RegExp][] = [
    ['', /Pega/],
    [SECRETO.replace(/private-\w+/, 'public'), /dirección pública/],
    ['https://calendar.google.com/calendar/u/0/r/settings/calendar/abc', /página web/],
    ['https://calendar.google.com/calendar/embed?src=x', /página web/],
    ['https://calendar.google.com/calendar/u/0?cid=abc', /página web/],
    [SECRETO.replace('https', 'http'), /https:\/\//],
    [SECRETO.replace('.ics', ''), /cortado/],
    [SECRETO.replace('calendar.google.com/', 'calendar.google.com.malo.es/'), /no es de Google/],
    [SECRETO.replace('https://', 'https://yo:clave@'), /no es de Google/],
    ['https://outlook.live.com/calendar/private-0123456789/basic.ics', /no es de Google/],
    ['calendar.google.com/calendar/ical', /enlace entero/],
    [`mira: ${SECRETO}`, /algo más/],
  ]
  for (const [enlace, dice] of casos) {
    const problema = problemaEnlace(enlace)
    expect(problema, enlace).toMatch(dice)
    expect(problema).not.toContain('0123456789')
  }
})
