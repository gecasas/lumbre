import { useDeferredValue, useMemo, useState, type CSSProperties } from 'react'
import { Dialogo } from '../../componentes/Dialogo'
import { useAccion } from '../../componentes/useAccion'
import { useApp } from '../../estado/contexto'
import { colorCss } from '../../habitos/colores'
import { elementoNuevo, LARGO_NOMBRE, ultimoOrden, usa } from '../campos'
import { leerPegado } from '../pegar'
import type { Lista } from '../tipos'
import { nombreEstado } from './textos'
import { tx } from '../../idioma'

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
    avisar({ texto: tx.listas.anadidos(nuevos.length, lista.nombre), deshacer: () => tienda.borrarElementos(nuevos.map((e) => e.id)) })
  })
  return (
    <Dialogo titulo={tx.listas.pegarVarias} alCerrar={alCerrar}>
      <form className="formulario pegar" style={{ '--color': colorCss(lista.color) } as CSSProperties} onSubmit={(e) => { e.preventDefault(); if (elegidas.length && tranquilo === texto) guardar() }}>
        <label className="campo campo-ancho">{tx.listas.unaPorLinea}<textarea data-foco rows={lineas.length > 4 ? 4 : 7} value={texto} placeholder={tx.listas.ejemploPegar} onChange={(e) => setTexto(e.target.value)} /></label>
        {lineas.length > 0 && (
          <div className="campo campo-ancho">
            {usa(lista, 'estado') ? tx.listas.entraranEn(nombreEstado(lista, { ...muestra, id: 0 })) : tx.listas.entraran}
            <ul className="pegar-lista">
              {lineas.map((l) => (
                <li key={l.clave}>
                  <label className="casilla-texto">
                    <input
                      type="checkbox" checked={entra(l)} disabled={l.largo}
                      onChange={() => { const n = new Set(tocadas); if (!n.delete(l.clave)) n.add(l.clave); setTocadas(n) }}
                    />
                    <span>{l.nombre}{l.repetido && <small>{tx.listas.yaEsta}</small>}{l.largo && <small className="error">{tx.listas.problema.filaLarga(l.nombre.length, LARGO_NOMBRE)}</small>}</span>
                  </label>
                </li>
              ))}
            </ul>
          </div>
        )}
        {error && <p role="alert" className="error campo-ancho">{error}</p>}
        <footer className="dialogo-pie campo-ancho">
          <button className="boton boton-principal" disabled={ocupado || elegidas.length === 0}>{elegidas.length ? tx.listas.anadirN(elegidas.length) : tx.comun.anadir}</button>
          <button type="button" className="boton" onClick={alCerrar}>{tx.comun.cancelar}</button>
        </footer>
      </form>
    </Dialogo>
  )
}
