import { useState } from 'react'
import type { Copia, OrigenDatos } from '../datos/datos'
import { Opciones } from '../componentes/Opciones'
import { useAccion } from '../componentes/useAccion'
import type { Tienda } from '../estado/tienda'
import { textoReconectar } from '../google/textos'
import { cuandoCopia as cuando } from './textos'

const TIPOS: Record<Copia['tipo'], string> = {
  diaria: 'Copia diaria',
  'a-mano': 'Copiar ahora',
  'antes-de-actualizar': 'Antes de actualizar la app',
  'antes-de-migrar': 'Antes de actualizar la app',
  'antes-de-restaurar': 'Antes de restaurar',
  'antes-de-importar': 'Antes de importar',
}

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
        <div className="franja" role="alertdialog" aria-label="Confirmar">
          <p><strong>{elegida.texto}</strong><span className="suave">Sustituye todo lo que hay ahora. Antes se guarda una copia, por si te arrepientes.</span>{elegida.google && <span>{elegida.google}</span>}</p>
          <span className="franja-botones">
            <button className="boton boton-peligro" disabled={ocupado} onClick={() => void ejecutar(async () => { await elegida.hacer(); setElegida(null); alAcabar() })}>Sustituir todo</button>
            <button className="boton" autoFocus onClick={() => setElegida(null)}>Cancelar</button>
          </span>
        </div>
      )}
      {error && <p role="alert" className="error">{error}</p>}
      <label className="boton boton-archivo">
        Importar un JSON
        <input
          type="file"
          accept=".json,application/json"
          onChange={(e) => {
            const archivo = e.target.files?.[0]
            e.target.value = ''
            if (archivo) void preguntar(`¿Importar ${archivo.name}?`, async () => ({ archivo: await archivo.text() }), async () => { const texto = await archivo.text(); await tienda.hacer((d) => d.importar(texto)) })
          }}
        />
      </label>
      {segunda.length > 0 && copias.length > 0 && <Opciones nombre="donde-copias" etiqueta="Carpeta" valor={donde} opciones={[['principal', 'Carpeta principal'], ['segunda', 'Segunda carpeta']]} alCambiar={setDonde} />}
      {lista.length > 0 ? (
        <ul className="lista">
          {lista.map((c) => (
            <li key={c.nombre}>
              <span>{cuando(c.fecha)} <span className="suave">{TIPOS[c.tipo]}</span></span>
              <button className="boton boton-suave" disabled={ocupado} onClick={() => void preguntar(`¿Restaurar la copia del ${cuando(c.fecha)}${enSegunda ? ', de la segunda carpeta' : ''}?`, () => ({ copia: { nombre: c.nombre, segunda: enSegunda } }), () => tienda.hacer((d) => d.restaurarCopia(c.nombre, enSegunda)))}>Restaurar</button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="suave">Todavía no hay copias.</p>
      )}
    </>
  )
}
