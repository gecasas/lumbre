import { estadosDe, estadoVisible, fechaHecho, mostrarNota, paraEditarValor, propiosActivos, usa } from './campos'
import { CAMPOS, type CampoFijo, type Elemento, type Lista } from './tipos'
import { tx } from '../idioma'
import { marcas } from '../idioma/numeros'

/** Un texto que empieza como una fórmula se ejecutaría al abrirlo: con el apóstrofo delante, la hoja lo lee como texto. */
const NUMERO = { ',': /^-?\d+(,\d+)?$/, '.': /^-?\d+(\.\d+)?$/ }
const celda = (texto: string, separador: string): string => {
  const t = /^[=+\-@\t\r]/.test(texto) && !NUMERO[marcas().decimal as ',' | '.'].test(texto) ? `'${texto}` : texto
  return /["\n\r]/.test(t) || t.includes(separador) ? `"${t.replaceAll('"', '""')}"` : t
}

/**
 * Con punto y coma, coma decimal y la marca de UTF-8: así lo abren bien Excel y LibreOffice en español. En inglés,
 * con comas y punto decimal, que es lo que esperan allí. Van los campos que se ven.
 */
export function aCsv(l: Lista, elementos: readonly Elemento[]): string {
  const { decimal } = marcas()
  const separador = decimal === '.' ? ',' : ';'
  const estados = new Map(estadosDe(l))
  const de: Record<CampoFijo, (e: Elemento) => string> = {
    estado: (e) => estados.get(estadoVisible(l, e)) ?? '',
    nota: (e) => (e.nota === null ? '' : mostrarNota(e.nota, l.escala)),
    hecho: (e) => fechaHecho(l, e) ?? '',
    favorito: (e) => (e.favorito ? tx.comun.si : tx.comun.no),
    comentario: (e) => e.comentario,
    ubicacion: (e) => e.ubicacion,
    precio: (e) => (e.precio === null ? '' : (e.precio / 100).toFixed(2).replace('.', decimal)),
    enlace: (e) => e.enlace,
    etiquetas: (e) => e.etiquetas.join(', '),
  }
  const fijos = CAMPOS.filter((c) => usa(l, c))
  const propios = propiosActivos(l)
  const filas = [
    [tx.comun.nombre, ...fijos.map((c) => tx.listas.campos[c]), ...propios.map((c) => c.nombre), tx.listas.apuntado],
    ...elementos.map((e) => [e.nombre, ...fijos.map((c) => de[c](e)), ...propios.map((c) => (c.tipo === 'si_no' ? { si: tx.comun.si, no: tx.comun.no }[e.valores[c.id] ?? ''] ?? '' : paraEditarValor(c.tipo, e.valores[c.id] ?? ''))), e.apuntado]),
  ]
  return `\uFEFF${filas.map((f) => f.map((c) => celda(c, separador)).join(separador)).join('\r\n')}\r\n`
}
