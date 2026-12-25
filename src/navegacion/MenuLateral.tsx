import { useEffect, useRef, useState } from 'react'
import { despedir } from '../componentes/movimiento'
import { Icono } from './Icono'
import { Logo } from './Logo'
import { SECCIONES, type IdSeccion } from './secciones'

interface Props {
  actual: IdSeccion
  alElegir: (id: IdSeccion) => void
}

/** Al bajar por la página se aparta, porque taparía lo que pasa por debajo; al subir un poco, vuelve. */
function useApartado(): boolean {
  const [apartado, setApartado] = useState(false)
  useEffect(() => {
    let antes = scrollY
    const alDesplazar = () => {
      if (Math.abs(scrollY - antes) < 6 && scrollY > 0) return
      setApartado(scrollY > antes && scrollY > 60)
      antes = scrollY
    }
    addEventListener('scroll', alDesplazar, { passive: true })
    return () => removeEventListener('scroll', alDesplazar)
  }, [])
  return apartado
}

/** El `dialog` nativo ya da Escape, foco atrapado y vuelta del foco al botón. */
export function MenuLateral({ actual, alElegir }: Props) {
  const menu = useRef<HTMLDialogElement>(null)
  const apartado = useApartado()
  const cerrar = () => {
    if (menu.current?.open) despedir(menu.current)
    menu.current?.close()
  }
  return (
    <>
      <button className="boton-menu" data-apartado={apartado} aria-label="Abrir menú" aria-haspopup="dialog" onClick={() => menu.current?.showModal()}>
        <Logo />
      </button>
      <span className="boton-menu-nombre" aria-hidden="true">Menú</span>
      <dialog
        ref={menu}
        className="menu"
        aria-label="Menú"
        onClick={(e) => {
          // El contenido llena el menú: si el clic es del propio dialog, ha sido fuera.
          if (e.target === e.currentTarget) cerrar()
        }}
        onCancel={(e) => {
          e.preventDefault()
          cerrar()
        }}
      >
        <div className="menu-contenido">
          <p className="menu-marca"><span className="placa-logo"><Logo /></span>Lumbre</p>
          <nav aria-label="Secciones">
            {SECCIONES.map((s) => (
              <button
                key={s.id}
                className="menu-opcion"
                aria-current={s.id === actual ? 'page' : undefined}
                autoFocus={s.id === actual}
                onClick={() => {
                  cerrar()
                  alElegir(s.id)
                  scrollTo(0, 0)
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
