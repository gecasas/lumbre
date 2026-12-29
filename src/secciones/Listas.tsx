import { useApp } from '../estado/contexto'
import { PaginaLista } from '../listas/interfaz/PaginaLista'
import { Portada } from '../listas/interfaz/Portada'

/** La portada, o una lista abierta. Si la que estaba abierta se borra, se vuelve a la portada. */
export function Listas({ abierta }: { abierta: number | null }) {
  const lista = useApp().listas.find((l) => l.id === abierta)
  return lista ? <PaginaLista key={lista.id} lista={lista} /> : <Portada />
}
