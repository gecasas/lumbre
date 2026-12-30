import { useState } from 'react'
import { useAccion } from '../componentes/useAccion'
import type { EstadoCopias } from '../datos/datos'
import { useApp } from '../estado/contexto'
import { cuandoCopia } from './textos'
import { useEstadoCopias } from './useCopias'
import { tx } from '../idioma'

const cuantas = (n: number, ultima: string | null) => (ultima ? tx.copias.cuantas(n, cuandoCopia(ultima)) : tx.copias.ninguna)

/** Las dos carpetas, «Copiar ahora» y elegir la segunda. */
export function CarpetasCopias({ alCopiar }: { alCopiar: () => void }) {
  const { tienda, avisar } = useApp()
  const { estado, setEstado } = useEstadoCopias(tienda)
  const [elegida, setElegida] = useState<string | null>(null)
  const { ocupado, error, ejecutar } = useAccion()
  if (!estado) return null
  const usar = (ruta: string | null) => ejecutar(async () => {
    setEstado(await tienda.copias.usarSegunda(ruta))
    setElegida(null)
    alCopiar()
  })
  const alPulsar = (que: Pulsado) => {
    if (que === 'usar') void usar(elegida)
    else if (que === 'dejar') void usar(null)
    else if (que === 'cancelar') setElegida(null)
    else if (que === 'elegir') void ejecutar(async () => { const ruta = await tienda.copias.elegirSegunda(); if (ruta) setElegida(ruta) })
    else void ejecutar(async () => {
      const e = await tienda.copias.copiarAhora()
      setEstado(e)
      alCopiar()
      avisar({ texto: e.segunda.clase === 'al_dia' ? tx.copias.enLasDos : e.segunda.ruta ? tx.copias.soloPrincipal : tx.copias.hecha })
    })
  }
  return <Carpetas estado={estado} elegida={elegida} ocupado={ocupado} error={error} alPulsar={alPulsar} />
}

type Pulsado = 'copiar' | 'elegir' | 'usar' | 'cancelar' | 'dejar'
/** Lo que se ve, sin pedir nada. */
export function Carpetas({ estado, elegida, ocupado, error, alPulsar }: { estado: EstadoCopias; elegida: string | null; ocupado: boolean; error: string | null; alPulsar: (que: Pulsado) => void }) {
  const { segunda } = estado
  return (
    <>
      <ul className="lista carpetas">
        <li>
          <span><strong>{tx.copias.principal}</strong><small className="suave ruta">{estado.ruta}</small><small className="suave">{cuantas(estado.cuantas, estado.ultima)}</small></span>
          <span className="carpeta-estado">{estado.ultima ? tx.copias.clases.al_dia : tx.copias.vacia}</span>
        </li>
        <li>
          <span>
            <strong>{tx.copias.segunda}</strong>
            {segunda.ruta
              ? <><small className="suave ruta">{segunda.ruta}</small><small className="suave">{cuantas(segunda.cuantas, segunda.ultima)}</small></>
              : <small className="suave">{segunda.detalle ?? tx.copias.sinElegir}</small>}
            {segunda.clase === 'no_disponible' && <small className="suave">{tx.copias.sePondra}</small>}
            {segunda.ruta && segunda.detalle && <small className="error">{segunda.detalle}</small>}
          </span>
          {segunda.ruta && <span className="carpeta-estado" data-mal={segunda.clase === 'fallo' || segunda.clase === 'no_disponible'}>{tx.copias.clases[segunda.clase]}</span>}
        </li>
      </ul>
      {elegida && (
        <div className="franja" role="alertdialog" aria-label={tx.comun.confirmar}>
          <p><strong>{tx.copias.guardarTambien} <span className="ruta">{elegida}</span>?</strong><span className="suave">{tx.copias.sinCifrar}</span></p>
          <span className="franja-botones">
            <button className="boton" disabled={ocupado} onClick={() => alPulsar('usar')}>{tx.copias.usarEsta}</button>
            <button className="boton" autoFocus onClick={() => alPulsar('cancelar')}>{tx.comun.cancelar}</button>
          </span>
        </div>
      )}
      {error && <p role="alert" className="error">{error}</p>}
      <p className="linea">
        <button className="boton" disabled={ocupado} onClick={() => alPulsar('copiar')}>{tx.copias.tipos['a-mano']}</button>
        <button className="boton" disabled={ocupado} onClick={() => alPulsar('elegir')}>{segunda.ruta ? tx.copias.cambiarSegunda : tx.copias.elegirSegunda}</button>
        {segunda.ruta && <button className="boton boton-suave" disabled={ocupado} onClick={() => alPulsar('dejar')}>{tx.copias.dejarDeUsarla}</button>}
      </p>
    </>
  )
}
