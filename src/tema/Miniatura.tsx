import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import base from '../estilos/base.css?inline'
import colores from '../estilos/colores.css?inline'
import controles from '../estilos/controles.css?inline'
import editorial from '../estilos/estilo-editorial.css?inline'
import limpio from '../estilos/estilo-limpio.css?inline'
import pixel from '../estilos/estilo-pixel.css?inline'
import tactil from '../estilos/estilo-tactil.css?inline'
import habitos from '../estilos/habitos.css?inline'
import hoy from '../estilos/hoy.css?inline'
import { Casilla } from '../componentes/Casilla'
import { ContextoEstilo, type IdEstilo } from './estilo'
import { tx } from '../idioma'

const PROPIO = `
:host { display: block; }
.mini { height: 100%; padding: 12px 14px; overflow: hidden; background-color: var(--fondo); background-image: var(--textura); background-size: var(--textura-medida); color: var(--texto); font: 15px/1.4 var(--fuente-texto); zoom: 0.72; }
.mini .bloque-titulo { margin-bottom: 0; }
.mini .fila { min-height: 60px; }
.mini .bloque { margin: 0; }
.mini-colores { display: flex; gap: 3px; margin-top: 12px; }
.mini-colores i { flex: 1; height: 12px; }
`
let hoja: CSSStyleSheet | null = null
/** Los estilos de verdad, compartidos por todas las miniaturas. */
function estilos(): CSSStyleSheet {
  if (!hoja) {
    hoja = new CSSStyleSheet()
    hoja.replaceSync([colores, pixel, base, controles, habitos, hoy, limpio, editorial, tactil, PROPIO].join('\n'))
  }
  return hoja
}

/**
 * Un trozo de la app con otro tema. Va en una sombra del documento: dentro solo manda el tema de la miniatura, y no
 * el que esté puesto fuera. Así enseña lo que se verá, y un estilo nuevo no necesita un dibujo aparte.
 */
export function Miniatura({ colores: c, estilo: e }: { colores: string; estilo: string }) {
  const caja = useRef<HTMLDivElement>(null)
  const [sombra, setSombra] = useState<ShadowRoot | null>(null)
  useLayoutEffect(() => {
    const s = caja.current!.shadowRoot ?? caja.current!.attachShadow({ mode: 'open' })
    s.adoptedStyleSheets = [estilos()]
    setSombra(s)
  }, [])
  return (
    <div ref={caja} className="tema-miniatura" aria-hidden="true">
      {sombra && createPortal(
        <ContextoEstilo value={e as IdEstilo}><div className="mini" data-colores={c} data-estilo={e}>
          <div className="bloque">
            <div className="bloque-titulo"><h2>{tx.secciones.habitos}</h2><span className="bloque-acciones"><span className="boton boton-principal">{tx.comun.anadir}</span></span></div>
            <div className="fila" style={{ '--color': 'var(--h-menta)' } as CSSProperties}>
              <span className="fila-marca"><Casilla hecho /><span className="fila-nombre">{tx.plantilla.nombres.leer}</span></span>
              <span className="boton">{tx.reloj.hoy}</span>
            </div>
            <div className="mini-colores">{['coral', 'ambar', 'lima', 'menta', 'cielo', 'azul', 'rosa', 'arena'].map((h) => <i key={h} style={{ background: `var(--h-${h})` }} />)}</div>
          </div>
        </div></ContextoEstilo>,
        sombra,
      )}
    </div>
  )
}
