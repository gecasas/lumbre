/** El estilo que rodea a cada pieza. Lo que no se puede cambiar solo con CSS (iconos, marcas, caras) lo pregunta aquí. */
import { createContext, use } from 'react'
import type { ESTILOS } from './temas'

export type IdEstilo = (typeof ESTILOS)[number]['id']
export const ContextoEstilo = createContext<IdEstilo>('pixel')
export const useEstilo = (): IdEstilo => use(ContextoEstilo)
