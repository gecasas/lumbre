import { Icono } from '../navegacion/Icono'
import { tx } from '../idioma'

/** De dónde se coge algo para cambiarlo de sitio. Quien escucha es la lista: `useReordenar`. */
export const Asa = ({ nombre }: { nombre: string }) => (
  <button type="button" className="asa" data-asa="" aria-label={tx.componentes.mover(nombre)} title={tx.componentes.arrastra}><Icono id="asa" /></button>
)
