import { memo, type CSSProperties } from 'react'
import { Asa } from '../../componentes/Asa'
import { Casilla } from '../../componentes/Casilla'
import type { Dialogo } from '../../estado/contexto'
import type { Tienda } from '../../estado/tienda'
import type { Fecha } from '../../reloj/fechas'
import { cambiarEstado, estadosDe, estadoVisible, igualSalvoOrden, usa } from '../campos'
import type { Elemento, Estado, Lista } from '../tipos'
import { ElegirNota, Nota } from './Nota'
import { Favorito } from './Favorito'
import { datosDe, nombreEstado } from './textos'
import { tx } from '../../idioma'

interface Props {
  lista: Lista
  elemento: Elemento
  hoy: Fecha
  tienda: Tienda
  abrir: (d: Dialogo) => void
  /** Solo con «Mi orden». */
  conAsa: boolean
  /** El turno al entrar, para que no aparezcan todos a la vez. */
  turno: number
  nuevo: boolean
}

/**
 * Cambiar de sitio una fila mueve el número de orden de muchas, y ese número no se ve: repintarlas todas daría un tirón
 * al soltar. Por eso el elemento que tiene una fila puede llevar un orden viejo, y para guardar se parte del de ahora.
 */
const iguales = ({ elemento: a, ...x }: Props, { elemento: b, ...y }: Props) =>
  igualSalvoOrden(a, b) && (Object.keys(x) as (keyof typeof x)[]).every((k) => x[k] === y[k])

function cambiar(tienda: Tienda, e: Elemento, cambio: (e: Elemento) => Elemento) {
  const estado = tienda.leer()
  const ahora = estado.clase === 'lista' ? estado.elementos.find((x) => x.id === e.id) : undefined
  if (ahora) tienda.cambiarElementos([cambio(ahora)])
}

/** El estado, a un toque: pasa al siguiente. */
export function BotonEstado({ lista, elemento: e, hoy, tienda }: Pick<Props, 'lista' | 'elemento' | 'hoy' | 'tienda'>) {
  const estados = estadosDe(lista)
  const ahora = estadoVisible(lista, e)
  const siguiente: Estado = estados[(estados.findIndex(([x]) => x === ahora) + 1) % estados.length]![0]
  const nombre = nombreEstado(lista, e)
  return (
    <button type="button" className="elemento-estado" data-estado={ahora} aria-label={tx.listas.cambiarEstado(e.nombre, nombre, estados.find(([x]) => x === siguiente)![1])} title={nombre} onClick={() => cambiar(tienda, e, (x) => cambiarEstado(x, siguiente, hoy))}>
      <Casilla chica hecho={ahora === 'hecho'} {...(ahora === 'curso' && { lleno: 0.5 })} />
    </button>
  )
}

const comun = ({ elemento: e, turno, nuevo }: Props) => ({
  'data-orden': e.id, 'data-nuevo': nuevo || undefined, style: { '--i': turno } as CSSProperties,
})

/** Un renglón. Lo que se cambia a menudo está a un toque; lo demás, al abrirlo. */
export const Renglon = memo(function Renglon(p: Props) {
  const { lista, elemento: e, hoy, tienda, abrir, conAsa } = p
  const datos = datosDe(lista, e, hoy)
  return (
    <li className="renglon" {...comun(p)}>
      {conAsa && <Asa nombre={e.nombre} />}
      {usa(lista, 'estado') && <BotonEstado {...p} />}
      <button type="button" className="elemento-abrir" data-coger="" onClick={() => abrir({ cual: 'elemento', id: e.id })}>
        <strong className="elemento-nombre">{e.nombre}</strong>
        {datos && <span className="elemento-datos">{datos}</span>}
      </button>
      {usa(lista, 'nota') && e.nota !== null && <Nota nota={e.nota} escala={lista.escala} />}
      {usa(lista, 'favorito') && <Favorito puesto={e.favorito} nombre={e.nombre} alCambiar={(favorito) => cambiar(tienda, e, (x) => ({ ...x, favorito }))} />}
    </li>
  )
}, iguales)

/** Con su comentario y la nota a mano: para mirar despacio. */
export const Ficha = memo(function Ficha(p: Props) {
  const { lista, elemento: e, hoy, tienda, abrir, conAsa } = p
  const datos = datosDe(lista, e, hoy)
  return (
    <li className="ficha" data-estado={usa(lista, 'estado') ? estadoVisible(lista, e) : undefined} {...comun(p)}>
      <span className="ficha-cabeza">
        {usa(lista, 'estado') && <><BotonEstado {...p} /><span className="ficha-estado">{nombreEstado(lista, e)}</span></>}
        {conAsa && <Asa nombre={e.nombre} />}
        {usa(lista, 'favorito') && <Favorito puesto={e.favorito} nombre={e.nombre} alCambiar={(favorito) => cambiar(tienda, e, (x) => ({ ...x, favorito }))} />}
      </span>
      <button type="button" className="elemento-abrir" data-coger="" onClick={() => abrir({ cual: 'elemento', id: e.id })}>
        <strong className="elemento-nombre">{e.nombre}</strong>
        {datos && <span className="elemento-datos">{datos}</span>}
        {usa(lista, 'comentario') && e.comentario && <span className="ficha-comentario">{e.comentario}</span>}
      </button>
      {usa(lista, 'nota') && <ElegirNota nota={e.nota} escala={lista.escala} etiqueta={tx.listas.notaDe(e.nombre)} alCambiar={(nota) => cambiar(tienda, e, (x) => ({ ...x, nota }))} />}
    </li>
  )
}, iguales)
