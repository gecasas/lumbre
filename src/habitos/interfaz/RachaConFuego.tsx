import { Cifras } from '../../componentes/Cifras'
import { Fuego } from '../../fuego/Fuego'
import { plural } from '../../reloj/textos'
import type { FuegoVisto } from '../ayer'
import { nivelFuego } from '../racha'

export function RachaConFuego({ fuego, fase }: { fuego: FuegoVisto; fase: number }) {
  const { racha, encendido } = fuego
  return (
    <div className={encendido ? 'racha' : 'racha racha-apagada'} role="img" aria-label={`Racha de ${plural(racha, 'día', 'días')}${encendido || !racha ? '' : ', apagada'}`}>
      <Fuego nivel={nivelFuego(racha)} encendido={encendido} fase={fase} />
      <span className="racha-numero" aria-hidden="true">
        <Cifras texto={String(racha)} escala={3} />
        {racha === 1 ? 'día' : 'días'}
      </span>
    </div>
  )
}
