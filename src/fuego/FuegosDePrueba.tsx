import { useCallback, useRef, useState } from 'react'
import type { ModoFuego } from '../habitos/ayer'
import { NIVELES_FUEGO } from '../habitos/racha'
import { plural } from '../reloj/textos'
import type { Animacion, Escena } from './cuando'
import { FuegoAnimado, type Rastro } from './FuegoAnimado'

const ESCENAS: readonly (readonly [Escena, string])[] = [['encender', 'Encender'], ['apagar', 'Apagar'], ['nuevo', 'Forma nueva']]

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
    <section className="secreto-fuegos" aria-label="Fuegos">
      <h3>Fuegos</h3>
      <div className="secreto-escena"><FuegoAnimado nivel={nivel} modo={modo} fase={0} animacion={animacion} rastro={rastro} alAcabar={alAcabar} /></div>
      <div className="secreto-grupo" role="group" aria-label="Nivel">
        {NIVELES_FUEGO.map((dias, i) => <button key={dias} aria-pressed={nivel === i + 1} onClick={() => elegir(i + 1)}>{plural(dias, 'día', 'días')}</button>)}
      </div>
      <div className="secreto-grupo" role="group" aria-label="Animación">
        {/* El fuego de un día no sustituye a ninguno: no tiene forma nueva. */}
        {ESCENAS.map(([escena, nombre]) => <button key={escena} disabled={escena === 'nuevo' && nivel === 1} onClick={() => ver(escena)}>{nombre}</button>)}
      </div>
    </section>
  )
}
