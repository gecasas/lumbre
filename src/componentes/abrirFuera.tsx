import { useRef, useState } from 'react'
import { Icono } from '../navegacion/Icono'
import { tx } from '../idioma'

/**
 * Lo que se dice al abrir una página. También cuando parece que ha ido bien: el sistema da por abierto un navegador que
 * luego se cae, y sin esto parecería que el botón no hace nada.
 */
type Abriendo = 'abierto' | 'fallo'

interface Pagina { como: Abriendo; direccion: string }

/** Para dentro de un diálogo, donde los avisos de abajo quedan tapados. */
export function useAbrirFuera(abrirEnlace: (direccion: string) => Promise<void>) {
  const [abierto, setAbierto] = useState<(Pagina & { key: number }) | null>(null)
  const vez = useRef(0)
  const abrir = (direccion: string) => {
    const key = ++vez.current
    setAbierto({ como: 'abierto', direccion, key })
    abrirEnlace(direccion).catch(() => key === vez.current && setAbierto({ como: 'fallo', direccion, key: ++vez.current }))
  }
  return [abierto, abrir] as const
}

export const Abierto = ({ como, direccion }: Pagina) => (
  <p className="abierto" role={como === 'fallo' ? 'alert' : 'status'}>
    <span className={como === 'fallo' ? 'error' : 'suave'}>{tx.componentes.abriendo[como]}</span>
    <BotonCopiar texto={direccion} />
  </p>
)

export function BotonCopiar({ texto, rotulo = tx.componentes.copiarEnlace }: { texto: string; rotulo?: string }) {
  const [estado, setEstado] = useState<'' | 'si' | 'no'>('')
  const campo = useRef<HTMLInputElement>(null)
  const copiar = async () => {
    const c = campo.current!
    // Si el sistema no deja copiar, la dirección queda a la vista y elegida para hacerlo a mano.
    const bien = await navigator.clipboard.writeText(texto).then(() => true, () => { c.hidden = false; c.select(); return document.execCommand('copy') })
    c.hidden = bien
    setEstado(bien ? 'si' : 'no')
  }
  return (
    <>
      <input ref={campo} className="copiar-a-mano" hidden={estado !== 'no'} readOnly value={texto} aria-label={tx.componentes.direccion} />
      <button type="button" className="boton" onClick={() => void copiar()}><Icono id={estado === 'si' ? 'hecho' : 'enlace'} />{estado === 'si' ? tx.componentes.copiado : rotulo}</button>
    </>
  )
}
