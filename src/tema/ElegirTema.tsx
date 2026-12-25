import type { ReactNode } from 'react'
import { useApp } from '../estado/contexto'
import { Miniatura } from './Miniatura'
import { CLAVE_COLORES, CLAVE_ESTILO, COLORES, ESTILOS, temaDe, type Tema } from './temas'

/** Dos listas independientes. Cada miniatura lleva lo elegido en la otra: se ve justo lo que va a quedar. */
export function ElegirTema() {
  const { tienda, ajustes } = useApp()
  const { colores, estilo } = temaDe(ajustes)
  const poner = (clave: string, temas: readonly Tema[]) => (id: string) => tienda.ajustar(clave, id === temas[0]!.id ? null : id)
  return (
    <>
      <h2 className="subtitulo">Colores</h2>
      <Lista nombre="colores" temas={COLORES} elegido={colores} alElegir={poner(CLAVE_COLORES, COLORES)} mini={(id) => <Miniatura colores={id} estilo={estilo} />} />
      <h2 className="subtitulo">Estilo</h2>
      <Lista nombre="estilo" temas={ESTILOS} elegido={estilo} alElegir={poner(CLAVE_ESTILO, ESTILOS)} mini={(id) => <Miniatura colores={colores} estilo={id} />} />
      <p className="suave tema-nota">Cualquier color va con cualquier estilo. El paisaje y los fuegos no cambian.</p>
    </>
  )
}

interface PropsLista {
  nombre: string
  temas: readonly Tema[]
  elegido: string
  alElegir: (id: string) => void
  mini: (id: string) => ReactNode
}
function Lista({ nombre, temas, elegido, alElegir, mini }: PropsLista) {
  return (
    <div className="temas" role="radiogroup" aria-label={nombre === 'colores' ? 'Colores' : 'Estilo'}>
      {temas.map((t) => (
        <label key={t.id} className="tema">
          <input type="radio" name={`tema-${nombre}`} checked={t.id === elegido} onChange={() => alElegir(t.id)} />
          {mini(t.id)}
          <span className="tema-nombre">{t.nombre}</span>
          <small className="suave">{t.nota}</small>
        </label>
      ))}
    </div>
  )
}
