import type { ReactNode } from 'react'
import { useApp } from '../estado/contexto'
import { Miniatura } from './Miniatura'
import { CLAVE_COLORES, CLAVE_ESTILO, COLORES, ESTILOS, temaDe, type Tema } from './temas'
import { tx } from '../idioma'

/** Dos listas independientes. Cada miniatura lleva lo elegido en la otra: se ve justo lo que va a quedar. */
export function ElegirTema() {
  const { tienda, ajustes } = useApp()
  const { colores, estilo } = temaDe(ajustes)
  const poner = (clave: string, temas: readonly Tema[]) => (id: string) => tienda.ajustar(clave, id === temas[0]!.id ? null : id)
  return (
    <>
      <h2 className="subtitulo">{tx.temas.titulos.colores}</h2>
      <Lista nombre="colores" temas={COLORES.map(({ id }) => ({ id, ...tx.temas.colores[id] }))} elegido={colores} alElegir={poner(CLAVE_COLORES, COLORES)} mini={(id) => <Miniatura colores={id} estilo={estilo} />} />
      <h2 className="subtitulo">{tx.temas.titulos.estilo}</h2>
      <Lista nombre="estilo" temas={ESTILOS.map(({ id }) => ({ id, ...tx.temas.estilos[id] }))} elegido={estilo} alElegir={poner(CLAVE_ESTILO, ESTILOS)} mini={(id) => <Miniatura colores={colores} estilo={id} />} />
      <p className="suave tema-nota">{tx.temas.ayuda}</p>
    </>
  )
}

interface PropsLista {
  nombre: string
  temas: readonly (Tema & { nombre: string; nota: string })[]
  elegido: string
  alElegir: (id: string) => void
  mini: (id: string) => ReactNode
}
function Lista({ nombre, temas, elegido, alElegir, mini }: PropsLista) {
  return (
    <div className="temas" data-lista={nombre} role="radiogroup" aria-label={nombre === 'colores' ? tx.temas.titulos.colores : tx.temas.titulos.estilo}>
      {temas.map((t) => (
        <label key={t.id} className="tema">
          <input type="radio" name={`tema-${nombre}`} checked={t.id === elegido} onChange={() => alElegir(t.id)} />
          {mini(t.id)}
          <span className="tema-nombre" data-puesto={tx.temas.puesto}>{t.nombre}</span>
          <small className="suave">{t.nota}</small>
        </label>
      ))}
    </div>
  )
}
