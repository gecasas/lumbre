import { useEffect } from 'react'
import type { Aviso as Datos } from '../estado/contexto'
import { Icono } from '../navegacion/Icono'

const SE_QUEDA = 10_000

/** Lo que se acaba de hacer, con «Deshacer». También con Ctrl+Z, salvo que se esté escribiendo. */
export function Aviso({ aviso, alQuitar }: { aviso: Datos; alQuitar: () => void }) {
  const { texto, deshacer } = aviso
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
    <div role="status" className="aviso-hecho">
      <span>{texto}</span>
      {deshacer && (
        <button className="boton" onClick={() => { alQuitar(); void deshacer() }}><Icono id="deshacer" />Deshacer</button>
      )}
    </div>
  )
}
