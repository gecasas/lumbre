import { useState } from 'react'
import type { Copia, OrigenDatos } from '../datos/datos'
import { Opciones } from '../componentes/Opciones'
import { useAccion } from '../componentes/useAccion'
import type { Tienda } from '../estado/tienda'
import { textoReconectar } from '../google/textos'
import { cuandoCopia as cuando } from './textos'
import { tx } from '../idioma'

/** Restaurar una copia o importar un archivo. Las dos cosas sustituyen todo, así que piden confirmación. */
export function Copias({ tienda, copias, segunda, alAcabar }: { tienda: Tienda; copias: readonly Copia[]; segunda: readonly Copia[]; alAcabar: () => void }) {
  const [donde, setDonde] = useState<'principal' | 'segunda'>('principal')
  // Si se quita el USB, se vuelve a la que hay.
  const enSegunda = segunda.length > 0 && (donde === 'segunda' || !copias.length)
  const lista = enSegunda ? segunda : copias
  const [elegida, setElegida] = useState<{ texto: string; google: string; hacer: () => Promise<unknown> } | null>(null)
  const { ocupado, error, ejecutar } = useAccion()
  /** Antes de preguntar se lee lo que va a entrar: si no sirve, se dice ya; y si deja calendarios sin enlace, también. */
  const preguntar = (texto: string, leer: () => OrigenDatos | Promise<OrigenDatos>, hacer: () => Promise<unknown>) => ejecutar(async () => {
    setElegida(null)
    const google = textoReconectar(await tienda.copias.porReconectar(await leer()))
    setElegida({ texto, google, hacer })
  })
  return (
    <>
      {elegida && (
        <div className="franja" role="alertdialog" aria-label={tx.comun.confirmar}>
          <p><strong>{elegida.texto}</strong><span className="suave">{tx.copias.sustituye}</span>{elegida.google && <span>{elegida.google}</span>}</p>
          <span className="franja-botones">
            <button className="boton boton-peligro" disabled={ocupado} onClick={() => void ejecutar(async () => { await elegida.hacer(); setElegida(null); alAcabar() })}>{tx.copias.sustituirTodo}</button>
            <button className="boton" autoFocus onClick={() => setElegida(null)}>{tx.comun.cancelar}</button>
          </span>
        </div>
      )}
      {error && <p role="alert" className="error">{error}</p>}
      <label className="boton boton-archivo">
        {tx.copias.importar}
        <input
          type="file"
          accept=".json,application/json"
          onChange={(e) => {
            const archivo = e.target.files?.[0]
            e.target.value = ''
            if (archivo) void preguntar(tx.copias.importarEste(archivo.name), async () => ({ archivo: await archivo.text() }), async () => { const texto = await archivo.text(); await tienda.hacer((d) => d.importar(texto)) })
          }}
        />
      </label>
      {segunda.length > 0 && copias.length > 0 && <Opciones nombre="donde-copias" etiqueta={tx.copias.carpeta} valor={donde} opciones={[['principal', tx.copias.principal], ['segunda', tx.copias.segunda]]} alCambiar={setDonde} />}
      {lista.length > 0 ? (
        <ul className="lista">
          {lista.map((c) => (
            <li key={c.nombre}>
              <span>{cuando(c.fecha)} <span className="suave">{tx.copias.tipos[c.tipo]}</span></span>
              <button className="boton boton-suave" disabled={ocupado} onClick={() => void preguntar(tx.copias.restaurarEsta(cuando(c.fecha), enSegunda), () => ({ copia: { nombre: c.nombre, segunda: enSegunda } }), () => tienda.hacer((d) => d.restaurarCopia(c.nombre, enSegunda)))}>{tx.copias.restaurar}</button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="suave">{tx.copias.ninguna}</p>
      )}
    </>
  )
}
