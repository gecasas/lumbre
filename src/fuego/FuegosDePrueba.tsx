import { useCallback, useRef, useState } from 'react'
import type { ModoFuego } from '../habitos/ayer'
import { NIVELES_FUEGO } from '../habitos/racha'
import type { Animacion, Escena } from './cuando'
import { FuegoAnimado, type Rastro } from './FuegoAnimado'
import { tx } from '../idioma'

const ESCENAS = ['encender', 'apagar', 'nuevo'] as const satisfies readonly Escena[]

/** Las animaciones de cada nivel, en un fuego de mentira: no pasa por ningún hábito. */
export function FuegosDePrueba() {
  const [nivel, setNivel] = useState(1)
  const [modo, setModo] = useState<ModoFuego>('encendido')
  const [animacion, setAnimacion] = useState<Animacion | null>(null)
  const rastro = useRef<Rastro | null>(null)
  const alAcabar = useCallback(() => setAnimacion(null), [])
  const elegir = (n: number) => {
    rastro.current = null
    setNivel(n)
    setModo('encendido')
    setAnimacion(null)
  }
  const ver = (escena: Escena) => {
    setModo(escena === 'apagar' ? 'apagado' : 'encendido')
    setAnimacion({ escena, desde: escena === 'nuevo' ? nivel - 1 : nivel, hasta: nivel, prendido: escena === 'apagar' })
  }
  return (
    <section className="secreto-fuegos" aria-label={tx.secreto.fuegos.titulo}>
      <h3>{tx.secreto.fuegos.titulo}</h3>
      <div className="secreto-escena"><FuegoAnimado nivel={nivel} modo={modo} fase={0} animacion={animacion} rastro={rastro} alAcabar={alAcabar} /></div>
      <div className="secreto-grupo" role="group" aria-label={tx.secreto.fuegos.nivel}>
        {NIVELES_FUEGO.map((dias, i) => <button key={dias} aria-pressed={nivel === i + 1} onClick={() => elegir(i + 1)}>{tx.comun.dias(dias)}</button>)}
      </div>
      <div className="secreto-grupo" role="group" aria-label={tx.secreto.fuegos.animacion}>
        {/* El fuego de un día no sustituye a ninguno: no tiene forma nueva. */}
        {ESCENAS.map((escena) => <button key={escena} disabled={escena === 'nuevo' && nivel === 1} onClick={() => ver(escena)}>{tx.secreto.fuegos[escena]}</button>)}
      </div>
    </section>
  )
}
