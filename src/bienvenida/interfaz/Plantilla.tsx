import { useState } from 'react'
import { Dialogo } from '../../componentes/Dialogo'
import { ElegirDias } from '../../componentes/ElegirDias'
import { useAccion } from '../../componentes/useAccion'
import { useApp } from '../../estado/contexto'
import { leerCantidad, paraEditar } from '../../habitos/cantidades'
import { CLAVE_BIENVENIDA, CON_AVISO } from '../bienvenida'
import { porCrear, prepararCreacion, textoCreado, textoCrear, type DePlantilla } from '../plantilla'

interface Fila {
  de: DePlantilla
  marcado: boolean
  dias: number
  /** Como se ha escrito: puede estar a medias. */
  meta: string
}

const GRUPOS: readonly (readonly [titulo: string, ayuda: string, entra: (tipo: DePlantilla['tipo']) => boolean])[] = [
  ['Hábitos', 'Puedes fallar un día sin perder la racha. En algunos, dos seguidos.', (t) => t !== 'dejar' && t !== 'apuntar'],
  ['Dejar algo', 'Cuenta los días que llevas sin ello. Solo se marca si un día caes.', (t) => t === 'dejar'],
  ['Solo apuntar', 'Un número al día, sin meta ni racha.', (t) => t === 'apuntar'],
]

/** La misma lista en la bienvenida, con los de serie ya marcados, y en Hábitos, sin nada marcado. */
export function Plantilla({ primeraVez, alCerrar }: { primeraVez: boolean; alCerrar: () => void }) {
  const { tienda, habitos, tarjetas, hoy, avisar } = useApp()
  const [filas, setFilas] = useState<Fila[]>(() =>
    porCrear({ habitos, tarjetas }).map((de) => ({ de, marcado: primeraVez && de.marcado, dias: 'dias' in de ? de.dias : 0, meta: 'meta' in de ? paraEditar(de.meta) : '' })),
  )
  const { ocupado, error, ejecutar } = useAccion()
  // Tocar los días o la meta de uno sin marcar es querer crearlo.
  const cambiar = (nombre: string, cambio: Partial<Fila>) => setFilas(filas.map((f) => (f.de.nombre === nombre ? { ...f, marcado: true, ...cambio } : f)))

  const marcadas = filas.filter((f) => f.marcado)
  const mala = marcadas.find((f) => 'meta' in f.de && !leerCantidad(f.meta))
  const elegidos = marcadas.map((f): DePlantilla => ('meta' in f.de ? { ...f.de, dias: f.dias, meta: leerCantidad(f.meta) ?? 0 } : f.de))
  const problema = mala ? `La meta de «${mala.de.nombre}» tiene que ser un número mayor que cero.` : null
  const crear = () => {
    if (!elegidos.length || problema) return
    void ejecutar(async () => {
      await tienda.hacer((d) => d.crearVarios(prepararCreacion(elegidos, { habitos, tarjetas }, hoy), ...(primeraVez ? ([[CLAVE_BIENVENIDA, CON_AVISO]] as const) : [])))
      if (!primeraVez) avisar({ texto: textoCreado(elegidos) })
      alCerrar()
      scrollTo(0, 0)
    })
  }

  if (!filas.length)
    return (
      <Dialogo titulo="Añadir desde plantilla" alCerrar={alCerrar}>
        <p>Ya tienes todo lo de la plantilla.</p>
        <p className="suave">Si has archivado algo, puedes recuperarlo en vez de crearlo otra vez.</p>
        <footer className="dialogo-pie"><button className="boton" data-foco onClick={alCerrar}>Entendido</button></footer>
      </Dialogo>
    )

  return (
    <Dialogo titulo={primeraVez ? 'Elige tus hábitos' : 'Añadir desde plantilla'} ancho alCerrar={alCerrar}>
      <p className="suave">Marca los que quieras y ajusta los días y la meta. Todo se puede cambiar después.</p>
      <form
        className="formulario plantilla"
        onSubmit={(e) => {
          e.preventDefault()
          crear()
        }}
      >
        {GRUPOS.map(([titulo, ayuda, entra]) => {
          const suyas = filas.filter((f) => entra(f.de.tipo))
          return suyas.length > 0 && (
            <section key={titulo} aria-label={titulo}>
              <h3>{titulo}</h3>
              <p className="suave">{ayuda}</p>
              <ul>{suyas.map((f) => <FilaPlantilla key={f.de.nombre} fila={f} alCambiar={(c) => cambiar(f.de.nombre, c)} />)}</ul>
            </section>
          )
        })}
        <footer className="dialogo-pie">
          {(error ?? problema) && <p role="alert" className="error">{error ?? problema}</p>}
          <button className="boton boton-principal" disabled={ocupado || !elegidos.length || problema !== null}>{textoCrear(elegidos)}</button>
          <button type="button" className="boton" onClick={alCerrar}>{primeraVez ? 'Volver' : 'Cancelar'}</button>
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
          <ElegirDias etiqueta={`Días de ${de.nombre}`} dias={dias} alCambiar={(d) => alCambiar({ dias: d })} />
          {contable ? (
            <label className="cantidad">
              <input inputMode="decimal" aria-label={`Meta de ${de.nombre}, en ${de.unidad}`} value={meta} maxLength={8} onFocus={(e) => e.target.select()} onChange={(e) => alCambiar({ meta: e.target.value })} />
              {de.unidad}
            </label>
          ) : (
            <span className="suave">Sí o no</span>
          )}
        </>
      )}
    </li>
  )
}
