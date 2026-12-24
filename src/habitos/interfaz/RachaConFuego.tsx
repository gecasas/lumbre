import { useRef } from 'react'
import { Cifras } from '../../componentes/Cifras'
import { FuegoAnimado } from '../../fuego/FuegoAnimado'
import { useAnimacion, type DeQuien } from '../../fuego/useAnimacion'
import { plural } from '../../reloj/textos'
import type { FuegoVisto } from '../ayer'
import { nivelFuego } from '../racha'

export function RachaConFuego({ fuego, ...quien }: { fuego: FuegoVisto } & DeQuien) {
  const { racha, modo } = fuego
  const sitio = useRef<HTMLDivElement>(null)
  const { animacion, espera, rastro, rotulo, alAcabar } = useAnimacion(quien, fuego, sitio)
  const dias = plural(racha, 'día', 'días')
  return (
    <div ref={sitio} className={modo === 'encendido' ? 'racha' : 'racha racha-apagada'}>
      <span className="oculto">{`Racha de ${dias}${!racha || modo === 'encendido' ? '' : modo === 'pausa' ? ', en pausa' : ', apagada'}`}</span>
      <FuegoAnimado nivel={espera ? espera.desde : nivelFuego(racha)} modo={modo} fase={quien.habito.id} animacion={animacion} rastro={rastro} alAcabar={alAcabar} />
      <span className="racha-numero" aria-hidden="true">
        <Cifras texto={String(racha)} escala={3} />
        {racha === 1 ? 'día' : 'días'}
      </span>
      {/* Encima del número, que completa la frase: «Nuevo fuego: 7 días». */}
      {rotulo && <span className="racha-nuevo" role="status"><span aria-hidden="true">Nuevo fuego:</span><span className="oculto">Nuevo fuego: {dias}</span></span>}
    </div>
  )
}
