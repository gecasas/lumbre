import { mostrarEuros } from '../../dinero/euros'
import type { Fecha } from '../../reloj/fechas'
import { diaYMes, diaYMesCorto } from '../../reloj/textos'
import { estadosDe, estadoVisible, fechaHecho, mostrarValor, propiosActivos, usa } from '../campos'
import type { Elemento, Lista } from '../tipos'
import { tx } from '../../idioma'

/** «3 mar», o «3 mar 2024» si es de otro año. */
export const corta = (f: Fecha, hoy: Fecha): string => (f.slice(0, 4) === hoy.slice(0, 4) ? diaYMesCorto(f) : `${diaYMesCorto(f)} ${f.slice(0, 4)}`)
/** «3 de marzo de 2026» */
export const entera = (f: Fecha): string => tx.reloj.conAno(diaYMes(f), f.slice(0, 4))

export const nombreEstado = (l: Lista, e: Elemento): string => estadosDe(l).find(([x]) => x === estadoVisible(l, e))?.[1] ?? ''

/** Lo que cabe en un renglón debajo del nombre, sin repetir lo que ya se ve al lado. */
export function datosDe(l: Lista, e: Elemento, hoy: Fecha): string {
  const hecho = fechaHecho(l, e)
  return [
    usa(l, 'estado') && estadoVisible(l, e) === 'curso' && l.estadoCurso,
    hecho && corta(hecho, hoy),
    usa(l, 'ubicacion') && e.ubicacion,
    usa(l, 'precio') && e.precio !== null && mostrarEuros(e.precio),
    ...propiosActivos(l).slice(0, 2).map((c) => {
      const v = e.valores[c.id]
      return v && (c.tipo === 'texto' || c.tipo === 'opciones' ? v : `${c.nombre}: ${c.tipo === 'si_no' ? mostrarValor(c.tipo, v, entera).toLowerCase() : mostrarValor(c.tipo, v, (f) => corta(f, hoy))}`)
    }),
    usa(l, 'etiquetas') && e.etiquetas.slice(0, 3).join(', '),
  ].filter(Boolean).join(' · ')
}
