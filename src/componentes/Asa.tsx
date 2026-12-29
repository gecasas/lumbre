import { Icono } from '../navegacion/Icono'

/** De dónde se coge algo para cambiarlo de sitio. Quien escucha es la lista: `useReordenar`. */
export const Asa = ({ nombre }: { nombre: string }) => (
  <button type="button" className="asa" data-asa="" aria-label={`Mover ${nombre}. Arrastra, o usa las flechas`} title="Arrastra para cambiar el orden"><Icono id="asa" /></button>
)
