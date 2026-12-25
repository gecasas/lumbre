import { useEffect, useState, type CSSProperties, type RefObject } from 'react'
import type { Fecha } from '../../reloj/fechas'
import { nombresDe, type DiaEspecial } from '../especiales'
import { Adorno } from './Adorno'

/** El nombre de la fecha, al momento y sin tapar el día. Escucha por su cuenta: pasar el ratón no repinta el calendario. */
export function Globo({ en, dias }: { en: RefObject<HTMLElement | null>; dias: ReadonlyMap<Fecha, DiaEspecial> }) {
  const [visto, setVisto] = useState<{ dia: Fecha; estilo: CSSProperties; abajo: boolean } | null>(null)
  useEffect(() => {
    const rejilla = en.current!
    const mirar = (e: PointerEvent) => {
      const casilla = (e.target as Element).closest<HTMLElement>('[data-dia]')
      const dia = casilla?.dataset.dia
      if (!casilla || !dia || !dias.has(dia) || document.documentElement.dataset.arrastrando) return setVisto(null)
      const { left, right, top, bottom } = casilla.getBoundingClientRect()
      // Encima del día; si no hay sitio, debajo. En las dos últimas columnas crece hacia la izquierda.
      const abajo = top < 150
      setVisto({ dia, abajo, estilo: { ...(left > innerWidth * 0.6 ? { right: document.documentElement.clientWidth - right } : { left }), ...(abajo ? { top: bottom + 6 } : { bottom: innerHeight - top + 6 }) } })
    }
    const quitar = () => setVisto(null)
    rejilla.addEventListener('pointerover', mirar)
    rejilla.addEventListener('pointerleave', quitar)
    rejilla.addEventListener('pointerdown', quitar)
    addEventListener('scroll', quitar, { passive: true })
    return () => {
      rejilla.removeEventListener('pointerover', mirar)
      rejilla.removeEventListener('pointerleave', quitar)
      rejilla.removeEventListener('pointerdown', quitar)
      removeEventListener('scroll', quitar)
    }
  }, [en, dias])
  const especial = visto ? dias.get(visto.dia) : undefined
  if (!visto || !especial) return null
  return (
    <div key={visto.dia} className="globo" data-abajo={visto.abajo} style={visto.estilo} aria-hidden="true">
      {nombresDe(especial).map((nombre, i) => <p key={nombre}><Adorno dibujo={especial.marcas[i]?.dibujo ?? 'sombrilla'} tinta />{nombre}</p>)}
    </div>
  )
}
