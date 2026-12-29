/**
 * Lo que viene en un evento es texto y nada más. Google guarda las descripciones con etiquetas de página web: se cambian
 * por saltos de línea o se quitan. Lo que quede lo pinta React como texto, así que nunca puede ejecutarse.
 */
const LARGO = 10_000
const ENTIDADES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }
/** Solo etiquetas de verdad: «si a < b y b > c» se queda como está. */
const ETIQUETA = /<\/?(?:a|abbr|b|blockquote|br|button|center|code|div|em|font|form|h[1-6]|hr|html|html-blob|body|head|i|iframe|img|input|li|link|meta|object|ol|p|pre|s|script|small|span|strike|strong|style|sub|sup|svg|table|tbody|td|th|thead|tr|u|ul|wbr)(?:\s[^<>]*)?\/?>/gi

/** Lo que no se ve y puede descolocar lo de alrededor: controles y cambios de sentido de la escritura. */
// eslint-disable-next-line no-control-regex
const INVISIBLES = /[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g

export const enUnaLinea = (texto: string, largo: number): string => limpiar(texto.replace(/\s+/g, ' '), largo)

function limpiar(texto: string, largo: number): string {
  const limpio = texto.replace(/\r\n?/g, '\n').replace(INVISIBLES, '').trim()
  if (limpio.length <= largo) return limpio
  // Sin partir por la mitad un emoji.
  return `${limpio.slice(0, largo).replace(/[\ud800-\udbff]$/, '')}…`
}

export function aTexto(descripcion: string): string {
  // Más allá de esto no se va a enseñar: que una descripción enorme no cueste trabajo.
  const corta = descripcion.slice(0, LARGO * 4)
  const sinEtiquetas = !/<[a-z/]/i.test(corta) ? corta : corta
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '')
    // Lo que se lee de un enlace no siempre dice adónde lleva.
    .replace(/<a\s[^<>]*?href\s*=\s*["']?(https?:\/\/[^"'\s<>]+)[^<>]*>([^<]*)<\/a>/gi, (_, a: string, t: string) => (t.trim() && !a.includes(t.trim()) ? `${t} (${a})` : a))
    .replace(/<li\b[^<>]*>/gi, '\n- ')
    .replace(/<(?:br|hr)\b[^<>]*>|<\/(?:p|div|li|ul|ol|h[1-6]|tr|blockquote)\s*>/gi, '\n')
    .replace(ETIQUETA, '')
  const conLetras = sinEtiquetas.replace(/&(?:#(\d{1,7})|#x([\da-f]{1,6})|(amp|lt|gt|quot|apos|nbsp));/gi, (todo, d?: string, h?: string, n?: string) => {
    if (n) return ENTIDADES[n.toLowerCase()]!
    const codigo = d ? Number(d) : parseInt(h!, 16)
    return codigo > 0 && codigo <= 0x10ffff && (codigo < 0xd800 || codigo > 0xdfff) ? String.fromCodePoint(codigo) : todo
  })
  return limpiar(conLetras, LARGO).replace(/[ \u00a0]+\n/g, '\n').replace(/\n{3,}/g, '\n\n')
}
