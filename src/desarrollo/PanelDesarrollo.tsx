import { useEffect, useState, useSyncExternalStore } from 'react'
import type { Tiempo } from '../paisaje/escena'
import { contador } from '../paisaje/motor'
import { alSimular, leerSimulacion, simular, simularReloj } from '../reloj/simulacion'
import './panel.css'

const MOMENTOS: readonly [string, number][] = [
  ['Alba', 8 * 60 + 50],
  ['Mediodía', 13 * 60],
  ['Atardecer', 17 * 60 + 40],
  ['Crepúsculo', 18 * 60 + 35],
  ['Noche', 22 * 60],
]
const TIEMPOS: readonly [string, Tiempo][] = [
  ['Despejado', 'despejado'],
  ['Lluvia', 'lluvia'],
]

// Se puede abrir ya preparado: ?minutos=780&tiempo=lluvia&fecha=2026-12-23&panel=no
const parametros = new URLSearchParams(location.search)
const pedidos = parametros.get('minutos')
if (parametros.size)
  simular({
    minutos: pedidos === null ? null : Number(pedidos),
    fecha: parametros.get('fecha'),
    tiempo: TIEMPOS.find(([, t]) => t === parametros.get('tiempo'))?.[1] ?? null,
  })

const reloj = parametros.get('reloj')
if (reloj) simularReloj(reloj)

const texto = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

export default function PanelDesarrollo() {
  const s = useSyncExternalStore(alSimular, leerSimulacion)
  const [abierto, setAbierto] = useState(import.meta.env.DEV && parametros.get('panel') !== 'no')
  const [fps, setFps] = useState('')

  useEffect(() => {
    if (!abierto) return
    let antes = { ...contador }
    let instante = performance.now()
    const reloj = setInterval(() => {
      const ahora = performance.now()
      const n = contador.fotogramas - antes.fotogramas
      const ms = n ? (contador.msPintando - antes.msPintando) / n : 0
      setFps(`${((n * 1000) / (ahora - instante)).toFixed(1)} fps · ${ms.toFixed(2)} ms por fotograma`)
      antes = { ...contador }
      instante = ahora
    }, 2000)
    return () => clearInterval(reloj)
  }, [abierto])

  if (!abierto)
    return parametros.get('panel') === 'no' ? null : (
      <button className="panel-abrir" onClick={() => setAbierto(true)}>Desarrollo</button>
    )
  return (
    <aside className="panel" aria-label="Panel de desarrollo">
      <div className="panel-fila">
        <strong>Desarrollo</strong>
        <button onClick={() => setAbierto(false)}>Ocultar</button>
      </div>
      <label>
        Hora: {s.minutos === null ? 'la real' : texto(s.minutos)}
        <input type="range" min={0} max={1439} step={5} value={s.minutos ?? 720} onChange={(e) => simular({ minutos: Number(e.target.value) })} />
      </label>
      <div className="panel-fila">
        {MOMENTOS.map(([nombre, minutos]) => (
          <button key={nombre} aria-pressed={s.minutos === minutos} onClick={() => simular({ minutos })}>{nombre}</button>
        ))}
      </div>
      <div className="panel-fila">
        {TIEMPOS.map(([nombre, tiempo]) => (
          <button key={tiempo} aria-pressed={(s.tiempo ?? 'despejado') === tiempo} onClick={() => simular({ tiempo })}>{nombre}</button>
        ))}
      </div>
      <label>
        Fecha
        <input type="date" value={s.fecha ?? ''} onChange={(e) => simular({ fecha: e.target.value || null })} />
      </label>
      <div className="panel-fila">
        <button onClick={() => simular({ minutos: null, fecha: null, tiempo: null, desfase: 0 })}>Volver a lo real</button>
        <span>{fps}</span>
      </div>
    </aside>
  )
}
