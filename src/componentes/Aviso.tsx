import { useEffect, useRef } from 'react'
import type { Aviso as Datos } from '../estado/contexto'
import { Icono } from '../navegacion/Icono'
import { BotonCopiar } from './abrirFuera'
import { useDespedida } from './movimiento'
import { tx } from '../idioma'

const SE_QUEDA = 10_000

/** Lo que se acaba de hacer, con «Deshacer». También con Ctrl+Z, salvo que se esté escribiendo. */
export function Aviso({ aviso, alQuitar }: { aviso: Datos; alQuitar: () => void }) {
  const { texto, deshacer, enlace } = aviso
  const caja = useRef<HTMLDivElement>(null)
  useDespedida(caja)
  useEffect(() => {
    const espera = setTimeout(alQuitar, SE_QUEDA)
    const tecla = (e: KeyboardEvent) => {
      if (!deshacer || e.key.toLowerCase() !== 'z' || !(e.ctrlKey || e.metaKey) || e.shiftKey) return
      if (document.querySelector('dialog[open]') || (e.target as HTMLElement).matches?.('input, textarea')) return
      e.preventDefault()
      alQuitar()
      void deshacer()
    }
    addEventListener('keydown', tecla)
    return () => {
      clearTimeout(espera)
      removeEventListener('keydown', tecla)
    }
  }, [aviso, deshacer, alQuitar])
  return (
    <div ref={caja} role="status" className="aviso-hecho">
      <span>{texto}</span>
      {deshacer && (
        <button className="boton" onClick={() => { alQuitar(); void deshacer() }}><Icono id="deshacer" />{tx.componentes.deshacer}</button>
      )}
      {enlace && <BotonCopiar texto={enlace} />}
    </div>
  )
}

/** Algo no se ha podido guardar: se queda hasta que se lea. */
export function AvisoGuardar({ texto, alQuitar }: { texto: string; alQuitar: () => void }) {
  const caja = useRef<HTMLDivElement>(null)
  useDespedida(caja)
  return (
    <div ref={caja} role="alert" className="aviso-guardar">
      {texto}
      <button className="boton" onClick={alQuitar}>{tx.comun.entendido}</button>
    </div>
  )
}
