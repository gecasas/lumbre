import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from 'react'
import { movimientoReducido } from '../../componentes/movimiento'
import { useApp, type Contexto } from '../../estado/contexto'
import { alForzar, hayForzado, leerForzado } from '../../paisaje/forzado'
import { useEstilo } from '../../tema/estilo'
import { porAvisar } from '../avisos'
import { dondeCabe, MARGEN } from '../colocar'
import { FICHA, leerVisto, type Ficha } from '../fichas'
import { alProbar, leerPruebas, terminar, type Turno } from '../probar'
import { tx } from '../../idioma'
import type { Rareza } from '../rareza'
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

interface Props { ficha: Ficha; /** Que se vaya ya, con su salida. */ fuera?: boolean; alAcabar: () => void; alAbrir: () => void }
export function AvisoLogro({ ficha, fuera = false, alAcabar, alAbrir }: Props) {
  const { rareza } = ficha
  const pixel = useEstilo() === 'pixel'
  const caja = useRef<HTMLDivElement>(null)
  const encima = useRef(false)
  const [cumplido, setCumplido] = useState(false)
  const sale = cumplido || fuera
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
      if (queda <= 0) setCumplido(true)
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
        <span className="logro-texto"><small>{tx.album.trofeoDe(tx.album.rarezas[rareza])}</small><strong>{ficha.titulo}</strong></span>
      </button>
    </div>
  )
}

/**
 * Enseña los pendientes de uno en uno. No sale nada sobre un formulario ni el tour. Mientras se fuerza algo desde el
 * panel esperan los de verdad, pero no las muestras, que van por su cuenta (`probar.ts`).
 */
export function Logros({ tour }: { tour: boolean }) {
  const { ajustes, tienda, abrir, irASeccion } = useApp()
  const forzado = useSyncExternalStore(alForzar, leerForzado)
  const pruebas = useSyncExternalStore(alProbar, leerPruebas)
  const [actual, setActual] = useState<Turno | null>(null)
  // Si no se pudiera guardar que ya ha salido, al menos no sale otra vez en esta sesión.
  const vistos = useRef(new Set<string>())
  const ultimo = useRef(-DESCANSO)
  const cola = tour || hayForzado(forzado) ? '' : porAvisar(ajustes).join()
  const prueba = tour ? undefined : pruebas[0]
  useEffect(() => {
    if (actual || (!prueba && !cola)) return
    const desde = performance.now()
    const reloj = setInterval(() => {
      const ahora = performance.now()
      if (document.hidden || document.querySelector('dialog[open]') || ahora - ultimo.current < DESCANSO) return
      // La muestra sale en cuanto se pide; el de verdad deja antes un respiro.
      const id = prueba || ahora - desde < DESCANSO ? undefined : cola.split(',').find((x) => !vistos.current.has(x))
      const siguiente = prueba ?? (id && { id })
      if (siguiente) setActual(siguiente)
    }, PASO / 2)
    return () => clearInterval(reloj)
  }, [actual, prueba, cola])
  const acabar = useCallback(() => {
    if (!actual) return
    ultimo.current = performance.now()
    if (actual.vez === undefined) vistos.current.add(actual.id)
    terminar(actual, ajustesDe(tienda), (clave, valor) => tienda.ajustar(clave, valor))
    setActual(null)
  }, [actual, tienda])
  const abrirla = () => {
    if (!actual) return
    acabar()
    irASeccion('album')
    // Una muestra puede ser de algo aún por descubrir, que no tiene ficha que abrir.
    if (leerVisto(ajustes).has(actual.id)) abrir({ cual: 'ficha', ficha: actual.id })
  }
  const ficha = actual && !tour ? FICHA.get(actual.id) : undefined
  if (!actual || !ficha) return null
  const parada = actual.vez !== undefined && !pruebas.some((p) => p.vez === actual.vez)
  return <AvisoLogro key={actual.vez ?? actual.id} ficha={ficha} fuera={parada} alAcabar={acabar} alAbrir={abrirla} />
}
const ajustesDe = (tienda: Contexto['tienda']): ReadonlyMap<string, string> => {
  const e = tienda.leer()
  return e.clase === 'lista' ? e.ajustes : new Map()
}
