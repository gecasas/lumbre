import { useRef, useState } from 'react'
import { Icono } from '../navegacion/Icono'

/**
 * Lo que se dice al abrir una página. También cuando parece que ha ido bien: el sistema da por abierto un navegador que
 * luego se cae, y sin esto parecería que el botón no hace nada.
 */
export const ABRIENDO = { abierto: 'Abierto en tu navegador. ¿No lo ves?', fallo: 'No se ha podido abrir el navegador.' }

interface Pagina { como: keyof typeof ABRIENDO; direccion: string }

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
    <span className={como === 'fallo' ? 'error' : 'suave'}>{ABRIENDO[como]}</span>
    <BotonCopiar texto={direccion} />
  </p>
)

export function BotonCopiar({ texto }: { texto: string }) {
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
      <input ref={campo} className="copiar-a-mano" hidden={estado !== 'no'} readOnly value={texto} aria-label="Dirección" />
      <button type="button" className="boton" onClick={() => void copiar()}><Icono id={estado === 'si' ? 'hecho' : 'enlace'} />{estado === 'si' ? 'Copiado' : 'Copiar enlace'}</button>
    </>
  )
}
