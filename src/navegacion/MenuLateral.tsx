import { useRef } from 'react'
import { Icono } from './Icono'
import { SECCIONES, type IdSeccion } from './secciones'

interface Props {
  actual: IdSeccion
  alElegir: (id: IdSeccion) => void
}

/** El `dialog` nativo ya da Escape, foco atrapado y vuelta del foco al engranaje. */
export function MenuLateral({ actual, alElegir }: Props) {
  const menu = useRef<HTMLDialogElement>(null)
  return (
    <>
      <button className="engranaje" aria-label="Abrir menú" aria-haspopup="dialog" onClick={() => menu.current?.showModal()}>
        <Icono id="engranaje" />
      </button>
      <dialog
        ref={menu}
        className="menu"
        aria-label="Menú"
        onClick={(e) => {
          // El contenido llena el menú: si el clic es del propio dialog, ha sido fuera.
          if (e.target === e.currentTarget) e.currentTarget.close()
        }}
      >
        <div className="menu-contenido">
          <p className="menu-marca">Lumbre</p>
          <nav aria-label="Secciones">
            {SECCIONES.map((s) => (
              <button
                key={s.id}
                className="menu-opcion"
                aria-current={s.id === actual ? 'page' : undefined}
                autoFocus={s.id === actual}
                onClick={() => {
                  menu.current?.close()
                  alElegir(s.id)
                }}
              >
                <Icono id={s.id} />
                {s.nombre}
              </button>
            ))}
          </nav>
        </div>
      </dialog>
    </>
  )
}
