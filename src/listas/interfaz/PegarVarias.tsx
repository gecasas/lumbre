import { useDeferredValue, useMemo, useState, type CSSProperties } from 'react'
import { Dialogo } from '../../componentes/Dialogo'
import { useAccion } from '../../componentes/useAccion'
import { useApp } from '../../estado/contexto'
import { colorCss } from '../../habitos/colores'
import { plural } from '../../reloj/textos'
import { elementoNuevo, LARGO_NOMBRE, ultimoOrden, usa } from '../campos'
import { leerPegado } from '../pegar'
import type { Lista } from '../tipos'
import { nombreEstado } from './textos'

/** Una cosa por línea. Se ve lo que va a entrar antes de que entre, y lo repetido viene desmarcado. */
export function PegarVarias({ lista, texto: inicial, alCerrar }: { lista: Lista; texto: string; alCerrar: () => void }) {
  const { tienda, elementos, hoy, avisar } = useApp()
  const [texto, setTexto] = useState(inicial)
  // Lo que se ha cambiado a mano, por su sitio y su nombre.
  const [tocadas, setTocadas] = useState<ReadonlySet<string>>(new Set())
  const { ocupado, error, ejecutar } = useAccion()
  const suyos = useMemo(() => elementos.filter((e) => e.listaId === lista.id), [elementos, lista.id])
  const tranquilo = useDeferredValue(texto)
  const lineas = useMemo(() => leerPegado(tranquilo, suyos).map((l, i) => ({ ...l, clave: `${i} ${l.nombre}` })), [tranquilo, suyos])
  const entra = (l: (typeof lineas)[number]) => !l.largo && l.repetido === tocadas.has(l.clave)
  const elegidas = lineas.filter(entra)
  const muestra = elementoNuevo(lista, 'x', 0, hoy)
  const guardar = () => void ejecutar(async () => {
    const orden = ultimoOrden(suyos)
    const nuevos = await tienda.anadirElementos(elegidas.map((l, i) => elementoNuevo(lista, l.nombre, orden + i, hoy)))
    alCerrar()
    avisar({ texto: `${plural(nuevos.length, 'añadido', 'añadidos')} a ${lista.nombre}.`, deshacer: () => tienda.borrarElementos(nuevos.map((e) => e.id)) })
  })
  return (
    <Dialogo titulo="Pegar varias" alCerrar={alCerrar}>
      <form className="formulario pegar de-listas" style={{ '--color': colorCss(lista.color) } as CSSProperties} onSubmit={(e) => { e.preventDefault(); if (elegidas.length && tranquilo === texto) guardar() }}>
        <label className="campo campo-ancho">Una por línea<textarea data-foco rows={lineas.length > 4 ? 4 : 7} value={texto} placeholder={'- La primera\n- La segunda'} onChange={(e) => setTexto(e.target.value)} /></label>
        {lineas.length > 0 && (
          <div className="campo campo-ancho">
            {usa(lista, 'estado') ? `Entrarán en «${nombreEstado(lista, { ...muestra, id: 0 })}»` : 'Entrarán'}
            <ul className="pegar-lista">
              {lineas.map((l) => (
                <li key={l.clave}>
                  <label className="casilla-texto">
                    <input
                      type="checkbox" checked={entra(l)} disabled={l.largo}
                      onChange={() => { const n = new Set(tocadas); if (!n.delete(l.clave)) n.add(l.clave); setTocadas(n) }}
                    />
                    <span>{l.nombre}{l.repetido && <small>Ya está. Márcalo si quieres repetirlo.</small>}{l.largo && <small className="error">Tiene {l.nombre.length} letras y caben {LARGO_NOMBRE}.</small>}</span>
                  </label>
                </li>
              ))}
            </ul>
          </div>
        )}
        {error && <p role="alert" className="error campo-ancho">{error}</p>}
        <footer className="dialogo-pie campo-ancho">
          <button className="boton boton-principal" disabled={ocupado || elegidas.length === 0}>{elegidas.length ? `Añadir ${elegidas.length}` : 'Añadir'}</button>
          <button type="button" className="boton" onClick={alCerrar}>Cancelar</button>
        </footer>
      </form>
    </Dialogo>
  )
}
