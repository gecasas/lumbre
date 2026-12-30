import { useState } from 'react'
import { useAccion } from '../componentes/useAccion'
import type { EstadoCopias } from '../datos/datos'
import { useApp } from '../estado/contexto'
import { plural } from '../reloj/textos'
import { cuandoCopia } from './textos'
import { useEstadoCopias } from './useCopias'

const CLASES: Record<EstadoCopias['segunda']['clase'], string> = {
  sin_elegir: '',
  copiando: 'Copiando…',
  al_dia: 'Al día',
  no_disponible: 'No está conectada',
  fallo: 'No se ha podido copiar',
}
const cuantas = (n: number, ultima: string | null) => (ultima ? `${plural(n, 'copia', 'copias')}. La última, ${cuandoCopia(ultima)}.` : 'Todavía no hay copias.')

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
      avisar({ texto: e.segunda.clase === 'al_dia' ? 'Copia hecha en las dos carpetas.' : e.segunda.ruta ? 'Copia hecha en la carpeta principal. En la segunda no se ha podido.' : 'Copia hecha.' })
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
          <span><strong>Carpeta principal</strong><small className="suave ruta">{estado.ruta}</small><small className="suave">{cuantas(estado.cuantas, estado.ultima)}</small></span>
          <span className="carpeta-estado">{estado.ultima ? 'Al día' : 'Vacía'}</span>
        </li>
        <li>
          <span>
            <strong>Segunda carpeta</strong>
            {segunda.ruta
              ? <><small className="suave ruta">{segunda.ruta}</small><small className="suave">{cuantas(segunda.cuantas, segunda.ultima)}</small></>
              : <small className="suave">{segunda.detalle ?? 'Sin elegir. Con un USB, otro disco o una carpeta sincronizada, tus datos sobreviven a una avería.'}</small>}
            {segunda.clase === 'no_disponible' && <small className="suave">Se pondrá al día sola cuando vuelva.</small>}
            {segunda.ruta && segunda.detalle && <small className="error">{segunda.detalle}</small>}
          </span>
          {segunda.ruta && <span className="carpeta-estado" data-mal={segunda.clase === 'fallo' || segunda.clase === 'no_disponible'}>{CLASES[segunda.clase]}</span>}
        </li>
      </ul>
      {elegida && (
        <div className="franja" role="alertdialog" aria-label="Confirmar">
          <p><strong>¿Guardar también las copias en <span className="ruta">{elegida}</span>?</strong><span className="suave">Las copias llevan todos tus datos sin cifrar: hábitos, notas, dinero. Quien pueda abrir esa carpeta podrá leerlos, también si se sincroniza con internet.</span></p>
          <span className="franja-botones">
            <button className="boton" disabled={ocupado} onClick={() => alPulsar('usar')}>Usar esta carpeta</button>
            <button className="boton" autoFocus onClick={() => alPulsar('cancelar')}>Cancelar</button>
          </span>
        </div>
      )}
      {error && <p role="alert" className="error">{error}</p>}
      <p className="linea">
        <button className="boton" disabled={ocupado} onClick={() => alPulsar('copiar')}>Copiar ahora</button>
        <button className="boton" disabled={ocupado} onClick={() => alPulsar('elegir')}>{segunda.ruta ? 'Cambiar la segunda carpeta' : 'Elegir una segunda carpeta'}</button>
        {segunda.ruta && <button className="boton boton-suave" disabled={ocupado} onClick={() => alPulsar('dejar')}>Dejar de usarla</button>}
      </p>
    </>
  )
}
