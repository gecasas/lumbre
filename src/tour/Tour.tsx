import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent } from 'react'
import { despedir } from '../componentes/movimiento'
import { useApp } from '../estado/contexto'
import { malaga } from '../paisaje/malaga'
import { useCiudad } from '../tiempo/useCiudad'
import { colocar, dondeBajar, type Rect } from './colocar'
import { pasosDelTour, textoSecreto, type Paso } from './pasos'
import { tx } from '../idioma'

const suma = (rects: DOMRect[]): Rect | null => {
  if (!rects.length) return null
  const [x, y] = [Math.min(...rects.map((r) => r.left)), Math.min(...rects.map((r) => r.top))]
  return { x, y, ancho: Math.max(...rects.map((r) => r.right)) - x, alto: Math.max(...rects.map((r) => r.bottom)) - y }
}

const lienzo = () => document.querySelector<HTMLCanvasElement>('.cabecera canvas')
/** Dónde ha quedado el faro en la pantalla, si se ve entero. */
function faro(): Rect | null {
  const c = lienzo()
  const zona = c && malaga.zonaSecreta(c.width)
  if (!zona) return null
  const caja = c.getBoundingClientRect()
  const pixel = caja.width / c.width
  return { x: caja.left + zona.x * pixel, y: caja.top + zona.y * pixel, ancho: zona.ancho * pixel, alto: zona.alto * pixel }
}
/** Sin faro a la vista se ilumina el paisaje, que es de lo que se habla. */
const medirZona = (p: Paso): Rect | null =>
  (p.id === 'farola' ? faro() : null) ?? suma((p.id === 'farola' ? ['.cabecera'] : p.zonas).flatMap((s) => [...document.querySelectorAll(s)]).map((e) => e.getBoundingClientRect()))

type Sitio = ReturnType<typeof colocar> & { conFaro: boolean }
const enPx = ({ x, y, ancho, alto }: Rect): CSSProperties => ({ left: Math.round(x), top: Math.round(y), width: Math.round(ancho), height: Math.round(alto) })

/** Enseña Hoy zona a zona. Solo mira y baja por la página: no crea ni cambia ningún dato. */
export function Tour({ alAcabar }: { alAcabar: () => void }) {
  const { ajustes, habitos, tarjetas } = useApp()
  const { nombre: ciudad } = useCiudad()
  const pasos = useMemo(() => pasosDelTour({ ajustes, ciudad, hayHabitos: habitos.length > 0, hayTarjetas: tarjetas.length > 0 || habitos.some((h) => h.enTarjeta) }), [ajustes, ciudad, habitos, tarjetas])
  const [cual, setCual] = useState(0)
  const [sitio, setSitio] = useState<Sitio | null>(null)
  const dialogo = useRef<HTMLDialogElement>(null)
  const tarjeta = useRef<HTMLDivElement>(null)
  const seguir = useRef<HTMLButtonElement>(null)
  const n = Math.min(cual, pasos.length - 1)
  const paso = pasos[n]!
  const ultimo = n === pasos.length - 1

  useLayoutEffect(() => {
    const d = dialogo.current!
    d.showModal()
    // Lo que hay debajo no se mueve con la rueda: solo lo mueve el tour.
    document.documentElement.classList.add('con-tour')
    return () => {
      // La tarjeta es otra en cada paso: se despide la que haya al acabar.
      const ultima = d.querySelector<HTMLElement>('.tour-tarjeta')
      if (ultima) despedir(ultima)
      document.documentElement.classList.remove('con-tour')
      d.close()
      scrollTo(0, 0)
    }
  }, [])

  const medir = useCallback(() => {
    const t = tarjeta.current
    if (!t) return
    const nuevo: Sitio = { ...colocar(medirZona(paso), { ancho: innerWidth, alto: innerHeight }, { ancho: t.offsetWidth, alto: t.offsetHeight }, paso.corte), conFaro: paso.id === 'farola' && faro() !== null }
    setSitio((s) => (JSON.stringify(s) === JSON.stringify(nuevo) ? s : nuevo))
  }, [paso])

  useLayoutEffect(() => {
    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches
    const ir = (suave: boolean) => {
      const zona = medirZona(paso)
      const t = tarjeta.current!
      // El menú y el paisaje están arriba del todo; el resto, donde caiga.
      const y = !zona || paso.id === 'menu' || paso.id === 'farola' ? 0 : dondeBajar(zona.y + scrollY, zona.alto, { ancho: innerWidth, alto: innerHeight }, { ancho: t.offsetWidth, alto: t.offsetHeight }, paso.corte)
      scrollTo({ top: Math.max(0, Math.round(y)), behavior: suave && !quieto ? 'smooth' : 'instant' })
      medir()
    }
    ir(true)
    seguir.current?.focus({ preventScroll: true })
    // La luz acompaña a la página mientras baja.
    const alDesplazar = () => medir()
    const alCambiar = () => ir(false)
    addEventListener('scroll', alDesplazar, { passive: true })
    addEventListener('resize', alCambiar)
    return () => {
      removeEventListener('scroll', alDesplazar)
      removeEventListener('resize', alCambiar)
    }
  }, [paso, medir])
  // Por si algo cambia de tamaño sin avisar, como el año al terminar de pintarse.
  useEffect(() => {
    const reloj = setInterval(medir, 300)
    return () => clearInterval(reloj)
  }, [medir])

  const mover = (salto: number) => setCual(Math.max(0, Math.min(pasos.length - 1, n + salto)))
  /** Los clics llegan al faro de verdad: al tercero se abre el panel, y el tour acaba. */
  const alFaro = (e: MouseEvent<HTMLButtonElement>) => {
    const caja = e.currentTarget.getBoundingClientRect()
    const conRaton = e.detail > 0
    lienzo()?.dispatchEvent(new window.MouseEvent('click', { bubbles: true, clientX: conRaton ? e.clientX : caja.left + caja.width / 2, clientY: conRaton ? e.clientY : caja.top + caja.height / 2 }))
  }

  const h = sitio?.hueco
  return (
    <dialog
      ref={dialogo}
      className="tour"
      aria-label={tx.tour.nombre}
      onCancel={(e) => {
        e.preventDefault()
        alAcabar()
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') mover(1)
        else if (e.key === 'ArrowLeft') mover(-1)
      }}
    >
      {h ? (
        <>
          <div className="tour-velo" style={{ left: 0, top: 0, right: 0, height: Math.round(h.y) }} />
          <div className="tour-velo" style={{ left: 0, top: Math.round(h.y) + Math.round(h.alto), right: 0, bottom: 0 }} />
          <div className="tour-velo" style={{ left: 0, top: Math.round(h.y), width: Math.round(h.x), height: Math.round(h.alto) }} />
          <div className="tour-velo" style={{ left: Math.round(h.x) + Math.round(h.ancho), top: Math.round(h.y), right: 0, height: Math.round(h.alto) }} />
          <div key={`m${paso.id}`} className="tour-marco" style={enPx(h)} />
        </>
      ) : (
        <div className="tour-velo" style={{ inset: 0 }} />
      )}
      {/* Sin `visibility: hidden` mientras se mide: no dejaría darle el foco. */}
      <div ref={tarjeta} key={paso.id} className="tour-tarjeta" style={sitio ? { left: Math.round(sitio.x), top: Math.round(sitio.y) } : { opacity: 0 }}>
        <div aria-live="polite">
          <h2>{paso.titulo}</h2>
          <p>{paso.id === 'farola' ? textoSecreto(sitio?.conFaro ?? true) : paso.texto}</p>
        </div>
        <footer>
          <span className="suave">{tx.comun.nDe(n + 1, pasos.length)}</span>
          {!ultimo && <button className="boton boton-suave" onClick={alAcabar}>{tx.tour.saltar}</button>}
          <span className="tour-pasos">
            {n > 0 && <button className="boton" onClick={() => mover(-1)}>{tx.tour.atras}</button>}
            <button ref={seguir} className="boton boton-principal" onClick={() => (ultimo ? alAcabar() : mover(1))}>{ultimo ? tx.tour.terminar : tx.tour.siguiente}</button>
          </span>
        </footer>
      </div>
      {h && sitio?.conFaro && <button className="tour-faro" aria-label={tx.tour.faro} style={enPx({ x: h.x + 9, y: h.y + 9, ancho: h.ancho - 18, alto: h.alto - 18 })} onClick={alFaro} />}
    </dialog>
  )
}
