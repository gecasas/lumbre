import { Icono } from '../../navegacion/Icono'
import type { Asa as Mandos } from './useReordenar'

export const Asa = ({ id, nombre, mandos }: { id: number; nombre: string; mandos: Mandos }) => (
  <button type="button" className="asa" data-asa={id} aria-label={`Mover ${nombre}. Arrastra, o usa las flechas`} title="Arrastra para cambiar el orden" {...mandos}><Icono id="asa" /></button>
)
