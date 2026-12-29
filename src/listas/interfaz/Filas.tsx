import { memo, type CSSProperties } from 'react'
import { Casilla } from '../../componentes/Casilla'
import type { Dialogo } from '../../estado/contexto'
import type { Tienda } from '../../estado/tienda'
import type { Fecha } from '../../reloj/fechas'
import { cambiarEstado, estadosDe, estadoVisible, usa } from '../campos'
import type { Elemento, Estado, Lista } from '../tipos'
import { Asa } from './Asa'
import { ElegirNota, Nota } from './Nota'
import { Favorito } from './Favorito'
import { datosDe, nombreEstado } from './textos'
import type { Asa as Mandos } from './useReordenar'

interface Props {
  lista: Lista
  elemento: Elemento
  hoy: Fecha
  tienda: Tienda
  abrir: (d: Dialogo) => void
  /** Solo con «Mi orden». */
  mandos?: Mandos | undefined
  llevando?: boolean
  /** El turno al entrar, para que no aparezcan todos a la vez. */
  turno: number
  nuevo: boolean
}

/** El estado, a un toque: pasa al siguiente. */
export function BotonEstado({ lista, elemento: e, hoy, tienda }: Pick<Props, 'lista' | 'elemento' | 'hoy' | 'tienda'>) {
  const estados = estadosDe(lista)
  const ahora = estadoVisible(lista, e)
  const siguiente: Estado = estados[(estados.findIndex(([x]) => x === ahora) + 1) % estados.length]![0]
  const nombre = nombreEstado(lista, e)
  return (
    <button type="button" className="elemento-estado" data-estado={ahora} aria-label={`${e.nombre}: ${nombre}. Cambiar a ${estados.find(([x]) => x === siguiente)![1]}`} title={nombre} onClick={() => tienda.cambiarElementos([cambiarEstado(e, siguiente, hoy)])}>
      <Casilla chica hecho={ahora === 'hecho'} {...(ahora === 'curso' && { lleno: 0.5 })} />
    </button>
  )
}

const comun = ({ elemento: e, llevando, turno, nuevo }: Props) => ({
  'data-orden': e.id, 'data-llevando': llevando || undefined, 'data-nuevo': nuevo || undefined, style: { '--i': turno } as CSSProperties,
})

/** Un renglón. Lo que se cambia a menudo está a un toque; lo demás, al abrirlo. */
export const Renglon = memo(function Renglon(p: Props) {
  const { lista, elemento: e, hoy, tienda, abrir, mandos } = p
  const datos = datosDe(lista, e, hoy)
  return (
    <li className="renglon" {...comun(p)}>
      {mandos && <Asa id={e.id} nombre={e.nombre} mandos={mandos} />}
      {usa(lista, 'estado') && <BotonEstado {...p} />}
      <button type="button" className="elemento-abrir" onClick={() => abrir({ cual: 'elemento', id: e.id })}>
        <strong className="elemento-nombre">{e.nombre}</strong>
        {datos && <span className="elemento-datos">{datos}</span>}
      </button>
      {usa(lista, 'nota') && e.nota !== null && <Nota nota={e.nota} escala={lista.escala} />}
      {usa(lista, 'favorito') && <Favorito puesto={e.favorito} nombre={e.nombre} alCambiar={(favorito) => tienda.cambiarElementos([{ ...e, favorito }])} />}
    </li>
  )
}, iguales)

/** Con su comentario y la nota a mano: para mirar despacio. */
export const Ficha = memo(function Ficha(p: Props) {
  const { lista, elemento: e, hoy, tienda, abrir, mandos } = p
  const datos = datosDe(lista, e, hoy)
  return (
    <li className="ficha" data-estado={usa(lista, 'estado') ? estadoVisible(lista, e) : undefined} {...comun(p)}>
      <span className="ficha-cabeza">
        {usa(lista, 'estado') && <><BotonEstado {...p} /><span className="ficha-estado">{nombreEstado(lista, e)}</span></>}
        {mandos && <Asa id={e.id} nombre={e.nombre} mandos={mandos} />}
        {usa(lista, 'favorito') && <Favorito puesto={e.favorito} nombre={e.nombre} alCambiar={(favorito) => tienda.cambiarElementos([{ ...e, favorito }])} />}
      </span>
      <button type="button" className="elemento-abrir" onClick={() => abrir({ cual: 'elemento', id: e.id })}>
        <strong className="elemento-nombre">{e.nombre}</strong>
        {datos && <span className="elemento-datos">{datos}</span>}
        {usa(lista, 'comentario') && e.comentario && <span className="ficha-comentario">{e.comentario}</span>}
      </button>
      {usa(lista, 'nota') && <ElegirNota nota={e.nota} escala={lista.escala} etiqueta={`Nota de ${e.nombre}`} alCambiar={(nota) => tienda.cambiarElementos([{ ...e, nota }])} />}
    </li>
  )
}, iguales)

/** Los mandos del asa cambian en cada pintado: solo importan mientras se puede reordenar. */
function iguales(a: Props, b: Props): boolean {
  return a.lista === b.lista && a.elemento === b.elemento && a.hoy === b.hoy && a.llevando === b.llevando && a.nuevo === b.nuevo && a.turno === b.turno && !a.mandos && !b.mandos
}
