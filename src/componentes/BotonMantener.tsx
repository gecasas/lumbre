import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { crearMantener, SENTIR, type Fase, type Mantener } from './mantener'
import { tx } from '../idioma'

/** Solo para los tests y las capturas: con qué fase nace el botón. */
export const FaseInicial = createContext<Fase>('quieta')

interface Props extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'> {
  /** Milisegundos que hay que aguantar, o `null` si ahora basta un clic, como al deshacer. */
  dura: number | null
  /** `caida`: serio. `logro` y `meta`: de celebrar, y la meta pega más fuerte. */
  tono: 'caida' | 'logro' | 'meta'
  alLlenar: () => void
  alPulsar: () => void
}

export const Pista = ({ estilo }: { estilo?: CSSProperties }) => <div role="status" className="globo" style={estilo}>{tx.componentes.manten}</div>

/** Un botón que hay que mantener pulsado. Las reglas están en `mantener.ts`, y su aspecto en cada estilo, en `mantener.css`. */
export function BotonMantener({ dura, tono, alLlenar, alPulsar, style, children, ...resto }: Props) {
  const inicial = useContext(FaseInicial)
  const [{ fase, parte }, setBarra] = useState({ fase: inicial, parte: 0 })
  const [pista, setPista] = useState<CSSProperties | null>(null)
  const boton = useRef<HTMLButtonElement>(null)
  const reglas = useRef<Mantener>(null)
  const actual = useRef({ dura, alLlenar, alPulsar })
  useLayoutEffect(() => { actual.current = { dura, alLlenar, alPulsar } })
  useLayoutEffect(() => {
    const m = crearMantener({
      ventana: window,
      dura: () => actual.current.dura,
      alCambiar: (nueva, hasta) => {
        setBarra({ fase: nueva, parte: hasta })
        if (nueva === 'llena') setPista(null)
      },
      alLlenar: () => actual.current.alLlenar(),
      alPulsar: () => actual.current.alPulsar(),
      alPista: () => {
        const { left, top, bottom } = boton.current!.getBoundingClientRect()
        setPista({ left: Math.max(6, Math.min(left, innerWidth - 180)), ...(top < 90 ? { top: bottom + 6 } : { bottom: innerHeight - top + 6 }) })
      },
    })
    reglas.current = m
    return m.quitar
  }, [])
  useEffect(() => {
    if (!pista) return
    const quitar = () => setPista(null)
    const espera = setTimeout(quitar, SENTIR.pista)
    addEventListener('scroll', quitar, { passive: true, capture: true })
    return () => {
      clearTimeout(espera)
      removeEventListener('scroll', quitar, { capture: true })
    }
  }, [pista])
  return (
    <button
      {...resto}
      ref={boton}
      data-mantener={tono}
      data-fase={fase === 'quieta' ? undefined : fase}
      aria-description={dura === null ? undefined : tx.componentes.manten}
      style={{ ...style, '--dura': `${dura ?? 0}ms`, '--desde': parte, '--vaciar': `${SENTIR.vaciar}ms`, '--golpe': `${SENTIR.golpe}ms` } as CSSProperties}
      onPointerDown={(e) => reglas.current!.alBajar(e)}
      onKeyDown={(e) => reglas.current!.alTeclear(e)}
      onClick={(e) => reglas.current!.alClic(e)}
    >
      {fase !== 'quieta' && <span className="mantener" aria-hidden="true"><span className="mantener-tinte" /><span className="mantener-barra" /></span>}
      {children}
      {pista && createPortal(<Pista estilo={pista} />, document.body)}
    </button>
  )
}
