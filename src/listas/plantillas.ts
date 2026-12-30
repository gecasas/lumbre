import type { Fecha } from '../reloj/fechas'
import { tx, type Textos } from '../idioma'
import type { Pistas } from '../idioma/formatos'
import type { CampoFijo, IconoLista, Lista, ListaGuardada, TipoCampo } from './tipos'

export interface Plantilla {
  /** Su nombre, sus estados y los de sus campos están en `src/idioma`. */
  id: keyof Textos['listas']['plantillas']
  icono: IconoLista
  color: string
  escala: Lista['escala']
  campos: readonly CampoFijo[]
  propios: readonly TipoCampo[]
}

export const PLANTILLAS: readonly Plantilla[] = [
  { id: 'peliculas', icono: 'cine', color: 'coral', escala: 'estrellas', campos: ['estado', 'nota', 'hecho', 'favorito', 'comentario', 'etiquetas'], propios: ['opciones'] },
  { id: 'series', icono: 'tele', color: 'azul', escala: 'estrellas', campos: ['estado', 'nota', 'hecho', 'favorito', 'comentario', 'etiquetas'], propios: ['numero'] },
  { id: 'libros', icono: 'libro', color: 'ambar', escala: 'estrellas', campos: ['estado', 'nota', 'hecho', 'favorito', 'comentario', 'etiquetas'], propios: ['texto'] },
  { id: 'videojuegos', icono: 'mando', color: 'menta', escala: 'diez', campos: ['estado', 'nota', 'hecho', 'favorito', 'comentario', 'precio'], propios: ['opciones'] },
  { id: 'comer', icono: 'cubiertos', color: 'lima', escala: 'diez', campos: ['estado', 'nota', 'hecho', 'favorito', 'comentario', 'ubicacion', 'precio', 'etiquetas'], propios: ['texto'] },
  { id: 'lugares', icono: 'maleta', color: 'cielo', escala: 'estrellas', campos: ['estado', 'nota', 'hecho', 'favorito', 'comentario', 'ubicacion', 'enlace', 'etiquetas'], propios: [] },
  { id: 'regalos', icono: 'regalo', color: 'rosa', escala: 'estrellas', campos: ['estado', 'hecho', 'comentario', 'precio', 'enlace'], propios: ['texto'] },
  { id: 'blanco', icono: 'papel', color: 'arena', escala: 'estrellas', campos: ['comentario'], propios: [] },
]

/** La lista que saldría de esa plantilla, aún sin guardar. Nace en el idioma de ahora y ya no cambia. */
export function dePlantilla(p: Plantilla, orden: number, hoy: Fecha): ListaGuardada {
  const { nombre, estados, propios, opciones } = tx.listas.plantillas[p.id]
  const [estadoPendiente, estadoCurso, estadoHecho] = estados
  return {
    id: null, nombre: p.id === 'blanco' ? '' : nombre, icono: p.icono, color: p.color, orden, archivada: false, creada: hoy,
    escala: p.escala, estadoPendiente, estadoCurso, estadoHecho, alAnadir: 'pendiente', vista: 'compacta', ordenar: 'apuntado', alReves: false,
    campos: [...p.campos], propios: p.propios.map((tipo, i) => ({ id: null, nombre: propios[i]!, tipo, opciones: tipo === 'opciones' ? [...opciones] : [], activo: true })),
  }
}

/** Qué se escribe en cada clase de lista. Lo dice su icono: vale también para las que no salieron de una plantilla. */
export const pistasDe = (icono: string): Pistas => (tx.listas.pistas as Readonly<Record<string, Pistas>>)[icono] ?? tx.listas.pistas.papel
