import { useRef } from 'react'
import { Cifras } from '../../componentes/Cifras'
import { FuegoAnimado } from '../../fuego/FuegoAnimado'
import { useAnimacion, type DeQuien } from '../../fuego/useAnimacion'
import type { FuegoVisto } from '../ayer'
import { nivelFuego } from '../racha'
import { tx } from '../../idioma'

export function RachaConFuego({ fuego, ...quien }: { fuego: FuegoVisto } & DeQuien) {
  const { racha, modo } = fuego
  const sitio = useRef<HTMLDivElement>(null)
  const { animacion, espera, rastro, rotulo, alAcabar } = useAnimacion(quien, fuego, sitio)
  return (
    <div ref={sitio} className={modo === 'encendido' ? 'racha' : 'racha racha-apagada'}>
      <span className="oculto">{tx.habitos.racha(racha, !racha || modo === 'encendido' ? 'encendida' : modo === 'pausa' ? 'pausa' : 'apagada')}</span>
      <FuegoAnimado nivel={espera ? espera.desde : nivelFuego(racha)} modo={modo} fase={quien.habito.id} animacion={animacion} rastro={rastro} alAcabar={alAcabar} />
      <span className="racha-numero" aria-hidden="true">
        <Cifras texto={String(racha)} escala={3} />
        {tx.comun.diasSolo(racha)}
      </span>
      {/* Encima del número, que completa la frase: «Nuevo fuego: 7 días». */}
      {rotulo && <span className="racha-nuevo" role="status"><span aria-hidden="true">{tx.habitos.nuevoFuego}</span><span className="oculto">{`${tx.habitos.nuevoFuego} ${tx.comun.dias(racha)}`}</span></span>}
    </div>
  )
}
