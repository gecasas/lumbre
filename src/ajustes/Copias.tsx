import { useState } from 'react'
import type { Copia } from '../datos/datos'
import { useAccion } from '../componentes/useAccion'
import type { Tienda } from '../estado/tienda'
import { fechaLarga } from '../reloj/textos'

const TIPOS: Record<Copia['tipo'], string> = {
  diaria: 'Copia diaria',
  'antes-de-actualizar': 'Antes de actualizar la app',
  'antes-de-migrar': 'Antes de actualizar la app',
  'antes-de-restaurar': 'Antes de restaurar',
  'antes-de-importar': 'Antes de importar',
}
/** `2026-12-23T10-15-00` es «miércoles, 23 de diciembre, 10:15». */
const cuando = (fecha: string) => fechaLarga(fecha) + (fecha.length > 10 ? `, ${fecha.slice(11, 16).replace('-', ':')}` : '')

/** Restaurar una copia o importar un archivo. Las dos cosas sustituyen todo, así que piden confirmación. */
export function Copias({ tienda, copias, alAcabar }: { tienda: Tienda; copias: readonly Copia[]; alAcabar: () => void }) {
  const [elegida, setElegida] = useState<{ texto: string; hacer: () => Promise<unknown> } | null>(null)
  const { ocupado, error, ejecutar } = useAccion()
  return (
    <>
      {elegida && (
        <div className="franja" role="alertdialog" aria-label="Confirmar">
          <p><strong>{elegida.texto}</strong><span className="suave">Sustituye todo lo que hay ahora. Antes se guarda una copia, por si te arrepientes.</span></p>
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
            if (archivo) setElegida({ texto: `¿Importar ${archivo.name}?`, hacer: async () => { const texto = await archivo.text(); await tienda.hacer((d) => d.importar(texto)) } })
          }}
        />
      </label>
      {copias.length > 0 ? (
        <ul className="lista">
          {copias.map((c) => (
            <li key={c.nombre}>
              <span>{cuando(c.fecha)} <span className="suave">{TIPOS[c.tipo]}</span></span>
              <button className="boton boton-suave" onClick={() => setElegida({ texto: `¿Restaurar la copia del ${cuando(c.fecha)}?`, hacer: () => tienda.hacer((d) => d.restaurarCopia(c.nombre)) })}>Restaurar</button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="suave">Todavía no hay copias.</p>
      )}
    </>
  )
}
