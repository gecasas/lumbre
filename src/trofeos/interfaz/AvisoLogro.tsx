import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react'
import { movimientoReducido } from '../../componentes/movimiento'
import { useApp, type Contexto } from '../../estado/contexto'
import { alForzar, hayForzado, leerForzado } from '../../paisaje/forzado'
import { useEstilo } from '../../tema/estilo'
import { CLAVE_AVISAR, porAvisar, sinAviso } from '../avisos'
import { dondeCabe, MARGEN } from '../colocar'
import { FICHA, type Ficha } from '../fichas'
import { NOMBRE_RAREZA, type Rareza } from '../rareza'
import { alRitmo } from './alRitmo'
import { Trofeo } from './Trofeo'

/** Lo que se queda a la vista, y lo que descansa entre uno y otro. */
export const SE_QUEDA = 5000
const DESCANSO = 700
const PASO = 100
/** Lo que tarda en irse cada uno. Lo mismo que en `trofeos.css`. */
const SALE: Record<Rareza, number> = { bronce: 320, plata: 400, oro: 480, diamante: 580, rubi: 700 }
const CHISPAS: Record<Rareza, number> = { bronce: 0, plata: 0, oro: 3, diamante: 5, rubi: 5 }
const PULSABLE = 'a[href], button, input, textarea, select, label, [role="button"], .fuente, .aviso-hecho, .aviso-guardar, .secreto'

interface Props { ficha: Ficha; alAcabar: () => void; alAbrir: () => void }
export function AvisoLogro({ ficha, alAcabar, alAbrir }: Props) {
  const { rareza } = ficha
  const pixel = useEstilo() === 'pixel'
  const caja = useRef<HTMLDivElement>(null)
  const encima = useRef(false)
  const [sale, setSale] = useState(false)
  const [sitio, setSitio] = useState<{ y: number; libre: boolean }>({ y: MARGEN, libre: true })

  // Baja lo justo para no tapar nada que se pueda pulsar; si no hay hueco, los clics lo atraviesan.
  useLayoutEffect(() => {
    let espera = 0
    const colocar = () => {
      const { left, right, height } = caja.current!.getBoundingClientRect()
      const ocupado = [...document.querySelectorAll(PULSABLE)].filter((e) => !caja.current!.contains(e)).map((e) => e.getBoundingClientRect())
        .filter((r) => r.width > 0 && r.right > left && r.left < right && r.bottom > 0 && r.top < innerHeight).map((r) => ({ arriba: r.top, abajo: r.bottom }))
      const y = dondeCabe(height, innerHeight * 0.6, ocupado)
      const nuevo = { y: y ?? MARGEN, libre: y !== null }
      setSitio((s) => (s.y === nuevo.y && s.libre === nuevo.libre ? s : nuevo))
    }
    const luego = () => { clearTimeout(espera); espera = window.setTimeout(colocar, 120) }
    colocar()
    // Lo que aparece después, como la fuente del tiempo o un «Deshacer», también cuenta.
    const repaso = setInterval(colocar, 400)
    addEventListener('scroll', luego, { passive: true })
    addEventListener('resize', luego)
    return () => { clearTimeout(espera); clearInterval(repaso); removeEventListener('scroll', luego); removeEventListener('resize', luego) }
  }, [])

  // La salida trae animaciones nuevas.
  useLayoutEffect(() => alRitmo(caja.current!, pixel), [pixel, sale])

  // El tiempo solo corre si se está viendo: ni con el ratón encima, ni tapado, ni con la ventana escondida.
  useEffect(() => {
    if (sale) {
      const fin = setTimeout(alAcabar, movimientoReducido() ? 0 : SALE[rareza])
      return () => clearTimeout(fin)
    }
    let [queda, antes] = [SE_QUEDA, performance.now()]
    const reloj = setInterval(() => {
      const ahora = performance.now()
      if (!encima.current && !document.hidden && !document.querySelector('dialog[open]')) queda -= Math.min(ahora - antes, PASO * 2)
      antes = ahora
      if (queda <= 0) setSale(true)
    }, PASO)
    return () => clearInterval(reloj)
  }, [sale, rareza, alAcabar])

  const parar = () => { encima.current = true }
  const seguir = () => { encima.current = false }
  return (
    <div ref={caja} role="status" className="logro" data-trofeo={rareza} data-fase={sale ? 'sale' : 'entra'} data-libre={sitio.libre} style={{ top: sitio.y }}>
      <button className="logro-caja" onClick={alAbrir} onPointerEnter={parar} onPointerLeave={seguir} onFocus={parar} onBlur={seguir}>
        <span className="logro-fondo" aria-hidden="true"><i className="logro-brillo" /></span>
        <span className="logro-trofeo">
          {rareza === 'rubi' && <svg className="logro-rayos" viewBox="-50 -50 100 100" aria-hidden="true">{Array.from({ length: 8 }, (_, i) => <path key={i} d="M-5 -48L5 -48L0 0z" transform={`rotate(${i * 45})`} />)}</svg>}
          <Trofeo rareza={rareza} lado={pixel ? 82 : 72} />
          {Array.from({ length: CHISPAS[rareza] }, (_, i) => <i key={i} className="logro-chispa" style={{ '--i': i } as CSSProperties} />)}
        </span>
        <span className="logro-texto"><small>Trofeo de {NOMBRE_RAREZA[rareza].toLowerCase()}</small><strong>{ficha.titulo}</strong></span>
      </button>
    </div>
  )
}

/** Enseña los pendientes de uno en uno. No sale nada sobre un formulario, el tour ni lo que se fuerza desde el panel. */
export function Logros({ tour }: { tour: boolean }) {
  const { ajustes, tienda, abrir, irASeccion } = useApp()
  const forzado = useSyncExternalStore(alForzar, leerForzado)
  const [actual, setActual] = useState<string | null>(null)
  // Si no se pudiera guardar que ya ha salido, al menos no sale otra vez en esta sesión.
  const vistos = useRef(new Set<string>())
  const espera = !tour && !hayForzado(forzado)
  const cola = porAvisar(ajustes).join()
  useEffect(() => {
    if (actual || !espera || !cola) return
    const reloj = setInterval(() => {
      const siguiente = cola.split(',').find((id) => !vistos.current.has(id))
      if (siguiente && !document.hidden && !document.querySelector('dialog[open]')) setActual(siguiente)
    }, DESCANSO)
    return () => clearInterval(reloj)
  }, [actual, espera, cola])
  const acabar = useCallback(() => {
    if (!actual) return
    vistos.current.add(actual)
    tienda.ajustar(CLAVE_AVISAR, sinAviso(ajustesDe(tienda), actual))
    setActual(null)
  }, [actual, tienda])
  const abrirla = () => {
    if (!actual) return
    acabar()
    irASeccion('album')
    abrir({ cual: 'ficha', ficha: actual })
  }
  const ficha = actual && !tour ? FICHA.get(actual) : undefined
  return ficha ? <AvisoLogro key={ficha.id} ficha={ficha} alAcabar={acabar} alAbrir={abrirla} /> : null
}
const ajustesDe = (tienda: Contexto['tienda']): ReadonlyMap<string, string> => {
  const e = tienda.leer()
  return e.clase === 'lista' ? e.ajustes : new Map()
}
