import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { Icono } from '../navegacion/Icono'
import { useDespedida } from './movimiento'
import { tx } from '../idioma'

interface Props {
  titulo: string
  /** Para una lista con varias columnas. */
  ancho?: boolean
  alCerrar: () => void
  children: ReactNode
}

/** El `dialog` nativo ya da Escape, foco atrapado y vuelta del foco. Un clic fuera no cierra: se perdería lo escrito. */
export function Dialogo({ titulo, ancho = false, alCerrar, children }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null)
  // Antes que el efecto de abajo: al desmontar, la copia se hace con el diálogo aún abierto.
  useDespedida(dialogo)
  // De maquetación, y no `useEffect`: al cerrar, el diálogo tiene que seguir en la página para devolver el foco.
  useLayoutEffect(() => {
    const d = dialogo.current!
    d.showModal()
    // `showModal` lleva el foco a la X, y ahí un espacio al empezar a escribir cerraría el formulario.
    const campo = d.querySelector<HTMLElement>('[data-foco]') ?? d.querySelector<HTMLElement>('input:not(:disabled)')
    campo?.focus()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={dialogo}
      className={ancho ? 'dialogo dialogo-ancho' : 'dialogo'}
      aria-label={titulo}
      onCancel={(e) => {
        e.preventDefault()
        alCerrar()
      }}
    >
      <header className="dialogo-titulo">
        <h2>{titulo}</h2>
        <button type="button" className="boton-icono" aria-label={tx.componentes.cerrar} onClick={alCerrar}>
          <Icono id="cerrar" />
        </button>
      </header>
      {children}
    </dialog>
  )
}
