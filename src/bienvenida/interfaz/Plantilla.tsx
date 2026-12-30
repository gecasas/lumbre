import { useState } from 'react'
import { Dialogo } from '../../componentes/Dialogo'
import { ElegirDias } from '../../componentes/ElegirDias'
import { useAccion } from '../../componentes/useAccion'
import { useApp } from '../../estado/contexto'
import { leerCantidad, paraEditar } from '../../habitos/cantidades'
import { CLAVE_BIENVENIDA, HECHA } from '../bienvenida'
import { porCrear, prepararCreacion, textoCreado, textoCrear, type DePlantilla } from '../plantilla'
import { tx, type Textos } from '../../idioma'

interface Fila {
  de: DePlantilla
  marcado: boolean
  dias: number
  /** Como se ha escrito: puede estar a medias. */
  meta: string
}

const GRUPOS: readonly (readonly [id: keyof Textos['plantilla']['grupos'], entra: (tipo: DePlantilla['tipo']) => boolean])[] = [
  ['habitos', (t) => t !== 'dejar' && t !== 'apuntar'],
  ['dejar', (t) => t === 'dejar'],
  ['apuntar', (t) => t === 'apuntar'],
]

/** La misma lista en la bienvenida, con los de serie ya marcados, y en Hábitos, sin nada marcado. */
export function Plantilla({ primeraVez, alCerrar }: { primeraVez: boolean; alCerrar: () => void }) {
  const { tienda, habitos, tarjetas, hoy, avisar, verTour } = useApp()
  const [filas, setFilas] = useState<Fila[]>(() =>
    porCrear({ habitos, tarjetas }).map((de) => ({ de, marcado: primeraVez && de.marcado, dias: 'dias' in de ? de.dias : 0, meta: 'meta' in de ? paraEditar(de.meta) : '' })),
  )
  const { ocupado, error, ejecutar } = useAccion()
  // Tocar los días o la meta de uno sin marcar es querer crearlo.
  const cambiar = (nombre: string, cambio: Partial<Fila>) => setFilas(filas.map((f) => (f.de.nombre === nombre ? { ...f, marcado: true, ...cambio } : f)))

  const marcadas = filas.filter((f) => f.marcado)
  const mala = marcadas.find((f) => 'meta' in f.de && !leerCantidad(f.meta))
  const elegidos = marcadas.map((f): DePlantilla => ('meta' in f.de ? { ...f.de, dias: f.dias, meta: leerCantidad(f.meta) ?? 0 } : f.de))
  const problema = mala ? tx.plantilla.metaMala(mala.de.nombre) : null
  const crear = () => {
    if (!elegidos.length || problema) return
    void ejecutar(async () => {
      await tienda.hacer((d) => d.crearVarios(prepararCreacion(elegidos, { habitos, tarjetas }, hoy), ...(primeraVez ? ([[CLAVE_BIENVENIDA, HECHA]] as const) : [])))
      alCerrar()
      if (primeraVez) verTour()
      else avisar({ texto: textoCreado(elegidos) })
    })
  }

  if (!filas.length)
    return (
      <Dialogo titulo={tx.plantilla.anadir} alCerrar={alCerrar}>
        <p>{tx.plantilla.yaTodo}</p>
        <p className="suave">{tx.plantilla.archivado}</p>
        <footer className="dialogo-pie"><button className="boton" data-foco onClick={alCerrar}>{tx.comun.entendido}</button></footer>
      </Dialogo>
    )

  return (
    <Dialogo titulo={primeraVez ? tx.plantilla.elige : tx.plantilla.anadir} ancho alCerrar={alCerrar}>
      <p className="suave">{tx.plantilla.marca}</p>
      <form
        className="formulario plantilla"
        onSubmit={(e) => {
          e.preventDefault()
          crear()
        }}
      >
        {GRUPOS.map(([id, entra]) => {
          const { titulo, ayuda } = tx.plantilla.grupos[id]
          const suyas = filas.filter((f) => entra(f.de.tipo))
          return suyas.length > 0 && (
            <section key={id} aria-label={titulo}>
              <h3>{titulo}</h3>
              <p className="suave">{ayuda}</p>
              <ul>{suyas.map((f) => <FilaPlantilla key={f.de.nombre} fila={f} alCambiar={(c) => cambiar(f.de.nombre, c)} />)}</ul>
            </section>
          )
        })}
        <footer className="dialogo-pie">
          {(error ?? problema) && <p role="alert" className="error">{error ?? problema}</p>}
          <button className="boton boton-principal" disabled={ocupado || !elegidos.length || problema !== null}>{textoCrear(elegidos)}</button>
          <button type="button" className="boton" onClick={alCerrar}>{primeraVez ? tx.comun.volver : tx.comun.cancelar}</button>
        </footer>
      </form>
    </Dialogo>
  )
}

function FilaPlantilla({ fila: { de, marcado, dias, meta }, alCambiar }: { fila: Fila; alCambiar: (cambio: Partial<Fila>) => void }) {
  const contable = de.tipo === 'contador' || de.tipo === 'cantidad'
  return (
    <li data-marcado={marcado}>
      <label className="casilla-texto">
        <input type="checkbox" checked={marcado} onChange={(e) => alCambiar({ marcado: e.target.checked })} />
        <span>{de.nombre}</span>
      </label>
      {de.tipo !== 'dejar' && de.tipo !== 'apuntar' && (
        <>
          <ElegirDias etiqueta={tx.plantilla.dias(de.nombre)} dias={dias} alCambiar={(d) => alCambiar({ dias: d })} />
          {contable ? (
            <label className="cantidad">
              <input inputMode="decimal" aria-label={tx.plantilla.meta(de.nombre, de.unidad)} value={meta} maxLength={8} onFocus={(e) => e.target.select()} onChange={(e) => alCambiar({ meta: e.target.value })} />
              {de.unidad}
            </label>
          ) : (
            <span className="suave">{tx.plantilla.siNo}</span>
          )}
        </>
      )}
    </li>
  )
}
