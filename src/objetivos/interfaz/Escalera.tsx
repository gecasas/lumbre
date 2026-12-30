import { useMemo, type CSSProperties, type ReactNode } from 'react'
import { useEstilo, type IdEstilo } from '../../tema/estilo'
import { encendidos, trazarEscalera, type Traza } from '../escalera'
import type { Paso } from '../tipos'
import { tx } from '../../idioma'

/** Un «píxel» de la escalera, en la pantalla. */
const P = 3

export interface PropsPintor { traza: Traza; hechos: number; completa: boolean }
const PINTORES: Record<IdEstilo, (p: PropsPintor) => ReactNode> = { pixel: DePixel, limpio: DeLinea, editorial: DeTinta, tactil: DePiezas }

/** El camino de un objetivo: lo hecho, el paso que toca y lo que falta. Lo que cambia se mueve con transiciones. */
export function Escalera({ pasos }: { pasos: readonly Paso[] }) {
  const estilo = useEstilo()
  const total = pasos.length
  const hechos = pasos.filter((p) => p.hecho !== null).length
  const traza = useMemo(() => trazarEscalera(total), [total])
  const completa = total > 0 && hechos === total
  const [ancho, alto] = [traza.ancho * P, traza.alto * P]
  const Pintor = PINTORES[estilo]
  return (
    <svg className="escalera" data-largo={traza.largo} data-completa={completa} viewBox={`0 0 ${ancho} ${alto}`} width={ancho} height={alto} role="img" aria-label={tx.objetivos.pasosDe(hechos, total)}>
      <Pintor traza={traza} hechos={encendidos(total, hechos)} completa={completa} />
    </svg>
  )
}

/** Dónde está cada peldaño respecto a lo hecho. */
const estadoDe = (i: number, hechos: number) => (i < hechos ? 'hecho' : i === hechos ? 'siguiente' : 'falta')
const puesto = (x: number, y: number): CSSProperties => ({ transform: `translate(${x}px, ${y}px)` })

function DePixel({ traza: t, hechos, completa }: PropsPintor) {
  const suelo = t.alto
  /** Un rectángulo en píxeles de la escalera, desde el suelo hacia arriba. */
  const r = (x: number, y: number, w: number, h: number, fill: string, key?: string) => <rect key={key} x={x * P} y={(suelo - y - h) * P} width={w * P} height={h * P} fill={fill} />
  const oscuro = 'color-mix(in srgb, var(--color) 45%, var(--fondo))'
  const toca = t.peldanos[hechos]
  return (
    <g shapeRendering="crispEdges">
      {t.peldanos.map((p, i) => (
        <g key={i} className="peldano" data-estado={estadoDe(i, hechos)} style={{ '--i': i } as CSSProperties}>
          {r(p.x, 0, p.ancho, p.alto, 'var(--fondo-2)')}
          {r(p.x, p.alto - 1, p.ancho, 1, i === hechos ? 'var(--texto)' : 'var(--linea)')}
          <g className="peldano-hecho">
            {r(p.x, 0, p.ancho, p.alto, oscuro)}
            {r(p.x, p.alto - 1, p.ancho, 1, 'var(--color)')}
            {/* Por dentro de lo ya subido se van encendiendo ventanas. */}
            {t.largo !== 'corto' && p.ancho > 2 && Array.from({ length: Math.floor((p.alto - 3) / 4) }, (_, k) => r(p.x + (p.ancho >> 1), 1 + k * 4, 1, 2, 'var(--color)', `v${k}`))}
          </g>
        </g>
      ))}
      {t.adornos.map((a) => (
        <g key={a.en} className="adorno" data-hecho={hechos >= a.en}>
          {r(a.x, a.alto, 1, t.largo === 'medio' ? 5 : 7, 'var(--texto-suave)')}
          {t.largo === 'medio' ? <g className="adorno-luz">{r(a.x - 1, a.alto + 5, 3, 3, hechos >= a.en ? 'var(--color)' : 'var(--linea)')}{r(a.x, a.alto + 8, 1, 1, 'var(--texto-suave)')}</g>
          : <g className="adorno-luz">{r(a.x - 4, a.alto + 4, 4, 3, hechos >= a.en ? 'var(--color)' : 'var(--linea)')}</g>}
        </g>
      ))}
      <g className="meta" data-hecho={completa}>
        {t.largo === 'largo' ? (
          <>
            {completa && <g className="meta-luz">{r(t.meta.x - 9, t.meta.alto + 11, 5, 1, 'var(--color)')}{r(t.meta.x + 5, t.meta.alto + 11, 5, 1, 'var(--color)')}{r(t.meta.x - 7, t.meta.alto + 13, 2, 1, 'var(--color)')}{r(t.meta.x + 6, t.meta.alto + 13, 2, 1, 'var(--color)')}{r(t.meta.x - 7, t.meta.alto + 9, 2, 1, 'var(--color)')}{r(t.meta.x + 6, t.meta.alto + 9, 2, 1, 'var(--color)')}</g>}
            {r(t.meta.x - 3, t.meta.alto, 7, 1, 'var(--texto-suave)')}{r(t.meta.x - 2, t.meta.alto + 1, 5, 4, 'var(--texto-suave)')}{r(t.meta.x - 1, t.meta.alto + 5, 3, 4, 'var(--texto-suave)')}
            {r(t.meta.x - 2, t.meta.alto + 3, 5, 1, completa ? 'var(--color)' : 'var(--linea)')}{r(t.meta.x - 1, t.meta.alto + 6, 3, 1, completa ? 'var(--color)' : 'var(--linea)')}
            {r(t.meta.x - 2, t.meta.alto + 9, 5, 1, 'var(--texto-suave)')}{r(t.meta.x - 1, t.meta.alto + 10, 3, 3, completa ? 'var(--color)' : 'var(--linea)')}{r(t.meta.x - 1, t.meta.alto + 13, 3, 1, 'var(--texto-suave)')}{r(t.meta.x, t.meta.alto + 14, 1, 1, 'var(--texto-suave)')}
          </>
        ) : (
          <>
            {r(t.meta.x + 2, t.meta.alto, 1, t.largo === 'medio' ? 10 : 8, 'var(--texto-suave)')}
            <g className="meta-tela">
              {r(t.meta.x - 2, t.meta.alto + (t.largo === 'medio' ? 6 : 4), 4, 4, completa ? 'var(--color)' : 'var(--linea)')}
              {r(t.meta.x - 3, t.meta.alto + (t.largo === 'medio' ? 6 : 4), 1, 1, completa ? 'var(--color)' : 'var(--linea)')}{r(t.meta.x - 3, t.meta.alto + (t.largo === 'medio' ? 9 : 7), 1, 1, completa ? 'var(--color)' : 'var(--linea)')}
            </g>
          </>
        )}
      </g>
      {/* La flecha salta al peldaño que toca. En el último y en los descansillos no cabe: ya se señalan solos. */}
      {toca && hechos < t.peldanos.length - 1 && !t.adornos.some((a) => a.en === hechos + 1) && (
        <g className="peldano-aqui" style={puesto((toca.x + (toca.ancho >> 1) - 1) * P, (suelo - toca.alto - 4) * P)}>
          <g><path d="M0 0h9v3h-3v3h-3v-3h-3z" fill="var(--texto)" /></g>
        </g>
      )}
    </g>
  )
}

/** Limpio: un camino de una línea con un punto por paso. Lo andado va en color; los hitos son aros, y la meta, una diana. */
function DeLinea({ traza: t, hechos, completa }: PropsPintor) {
  const y = (alto: number) => (t.alto - alto) * P - 6
  const medio = (i: number) => (t.peldanos[i]!.x + t.peldanos[i]!.ancho / 2) * P
  const toca = t.peldanos[hechos]
  const ultimo = t.peldanos.length - 1
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      {t.peldanos.map((p, i) => {
        const antes = t.peldanos[i - 1]
        const d = `M${p.x * P + 1} ${y(antes?.alto ?? p.alto)}V${y(p.alto)}H${(p.x + p.ancho) * P - (i === ultimo ? 1 : 0) + 1}`
        return (
          <g key={i} className="peldano" data-estado={estadoDe(i, hechos)}>
            <path d={d} stroke="var(--borde-control)" strokeWidth="1" />
            <path className="peldano-hecho" d={d} stroke="var(--color)" strokeWidth="2.5" />
            {t.largo !== 'largo' && i < ultimo && <circle className="peldano-punto" cx={medio(i)} cy={y(p.alto)} r={i < hechos ? 3.5 : 2.5} fill={i < hechos ? 'var(--color)' : 'var(--fondo)'} stroke={i < hechos ? 'var(--color)' : 'var(--borde-control)'} />}
          </g>
        )
      })}
      {t.adornos.map((a) => {
        const va = hechos >= a.en
        return (
          <g key={a.en} className="adorno" data-hecho={va}>
            <path d={`M${a.x * P} ${y(a.alto)}v-14`} stroke="var(--borde-control)" />
            <g className="adorno-luz"><circle cx={a.x * P} cy={y(a.alto) - 20} r="6.5" fill={va ? 'var(--color)' : 'var(--fondo)'} stroke={va ? 'var(--color)' : 'var(--borde-control)'} strokeWidth="1.5" />{va && <path d={`M${a.x * P - 2.6} ${y(a.alto) - 20}l2 2 3.4-3.8`} stroke="var(--fondo)" strokeWidth="1.6" />}</g>
          </g>
        )
      })}
      <g className="meta" data-hecho={completa}>
        <Diana x={t.meta.x * P + 1} y={y(t.meta.alto) - (t.largo === 'largo' ? 22 : 13)} r={t.largo === 'largo' ? 16 : t.largo === 'medio' ? 10 : 7} aros={t.largo === 'largo' ? 3 : 2} completa={completa} siguiente={hechos === ultimo} />
        {t.largo === 'largo' && completa && <g className="meta-luz"><path d={Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (1.02 + i * 0.12); const [cx, cy] = [t.meta.x * P + 1, y(t.meta.alto) - 22]; return `M${(cx + Math.cos(a) * 20).toFixed(1)} ${(cy + Math.sin(a) * 20).toFixed(1)}L${(cx + Math.cos(a) * 24).toFixed(1)} ${(cy + Math.sin(a) * 24).toFixed(1)}` }).join('')} stroke="var(--color)" strokeWidth="1.6" /></g>}
      </g>
      {toca && hechos < ultimo && <g className="peldano-aqui" style={puesto(medio(hechos), y(toca.alto))}><g><circle r="6" fill="var(--fondo)" stroke="var(--texto)" strokeWidth="2" /><circle r="2" fill="var(--texto)" /></g></g>}
    </g>
  )
}
function Diana({ x, y, r, aros, completa, siguiente }: { x: number; y: number; r: number; aros: number; completa: boolean; siguiente: boolean }) {
  return <>{Array.from({ length: aros }, (_, i) => <circle key={i} cx={x} cy={y} r={r * (1 - i / aros)} fill={completa && i === aros - 1 ? 'var(--color)' : i === 0 ? 'var(--fondo)' : 'none'} stroke={completa ? 'var(--color)' : siguiente ? 'var(--texto)' : 'var(--borde-control)'} strokeWidth={completa || siguiente ? 2 : 1.2} />)}</>
}

const ROMANOS = ['I', 'II', 'III', 'IV', 'V', 'VI']
/** Editorial: cada paso es una raya. Lo hecho, una pincelada; lo que falta, una línea de lápiz; el que toca, con su número. */
function DeTinta({ traza: t, hechos, completa }: PropsPintor) {
  const y = (alto: number) => (t.alto - alto) * P - 3
  const toca = t.peldanos[hechos]
  const [mx, my] = [t.meta.x * P + 1, y(t.meta.alto)]
  const ultimo = t.peldanos.length - 1
  const estrella = (r: number) => Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; const k = i % 2 ? r * 0.55 : r; return `M${mx + Math.cos(a) * 2} ${my - r - 5 + Math.sin(a) * 2}L${(mx + Math.cos(a) * k).toFixed(1)} ${(my - r - 5 + Math.sin(a) * k).toFixed(1)}` }).join('')
  const tintaMeta = completa ? 'var(--color)' : hechos === ultimo ? 'var(--texto)' : 'var(--texto-suave)'
  return (
    <g fill="none">
      <path d={`M0 ${t.alto * P - 0.5}H${t.ancho * P}`} stroke="var(--texto-suave)" />
      {t.peldanos.map((p, i) => {
        const [x0, x1, h] = [p.x * P + 1, (p.x + p.ancho) * P - 1, y(p.alto)]
        return (
          <g key={i} className="peldano" data-estado={estadoDe(i, hechos)}>
            <path d={`M${x0} ${h}H${x1}`} stroke={i === hechos ? 'var(--texto)' : 'var(--texto-suave)'} strokeWidth={i === hechos ? 2 : 1} />
            {t.largo !== 'corto' && (i % 2 === 0 || t.largo === 'medio') && <path d={`M${x1} ${h}V${t.alto * P - 1}`} stroke="var(--linea)" strokeWidth="1" />}
            <path className="peldano-hecho" d={`M${x0 - 1} ${h + 1}C${x0 + (x1 - x0) * 0.3} ${h - 3.5} ${x0 + (x1 - x0) * 0.7} ${h - 3} ${x1 + 1.5} ${h - 2}L${x1 + 0.5} ${h + 1.8}C${x0 + (x1 - x0) * 0.6} ${h + 1} ${x0 + (x1 - x0) * 0.3} ${h + 2.8} ${x0 - 1} ${h + 1}z`} fill="var(--color)" />
          </g>
        )
      })}
      {t.adornos.map((a) => (
        <g key={a.en} className="adorno" data-hecho={hechos >= a.en}>
          <g className="adorno-luz"><text x={a.x * P} y={y(a.alto) - 7} textAnchor="middle" className="escalera-numero" fill={hechos >= a.en ? 'var(--color)' : hechos + 1 === a.en ? 'var(--texto)' : 'var(--texto-suave)'}>{ROMANOS[a.numero - 1]}</text></g>
        </g>
      ))}
      <g className="meta" data-hecho={completa}>
        {t.largo === 'largo' ? <><path d={estrella(18)} stroke={tintaMeta} strokeWidth={completa ? 2.6 : 1} />{completa && <g className="meta-luz"><path d={`M${mx - 30} ${my + 6}c14-5 40-5 52 0-14 1-38 1-52 0z`} fill="var(--color)" /></g>}</>
        : <path d={estrella(t.largo === 'medio' ? 11 : 8)} stroke={tintaMeta} strokeWidth={completa ? 2.4 : 1} />}
      </g>
      {toca && hechos < ultimo && !t.adornos.some((a) => a.en === hechos + 1) && <g className="peldano-aqui" style={puesto((toca.x + toca.ancho / 2) * P, y(toca.alto) - 6)}><g><path d="M0 0c-1-4-2.5-7-4.5-9.5 3 .8 6 .8 9 0C2.5-7 1-4 0 0z" fill="var(--texto)" /></g></g>}
    </g>
  )
}

/** Táctil: bloques que encajan. Lo hecho son piezas puestas; lo que falta, los huecos que las esperan. */
function DePiezas({ traza: t, hechos, completa }: PropsPintor) {
  const suelo = t.alto * P
  const toca = t.peldanos[hechos]
  const ultimo = t.peldanos.length - 1
  const [mx, my] = [t.meta.x * P + 1.5, suelo - t.meta.alto * P]
  return (
    <g>
      {t.peldanos.map((p, i) => {
        const [x, w, h] = [p.x * P + 0.75, p.ancho * P - 1.5, p.alto * P]
        const r = Math.min(4, w / 2.5, h / 2)
        return (
          <g key={i} className="peldano" data-estado={estadoDe(i, hechos)}>
            <rect x={x + 0.5} y={suelo - h + 0.5} width={w - 1} height={h - 1} rx={r} fill="none" stroke={i === hechos ? 'var(--texto)' : 'var(--borde-control)'} strokeWidth={i === hechos ? 2 : 1} />
            <g className="peldano-hecho">
              <rect x={x} y={suelo - h} width={w} height={h} rx={r} fill="color-mix(in srgb, var(--color) 62%, var(--fondo))" />
              <rect x={x} y={suelo - h} width={w} height={Math.max(4, h - 5)} rx={r} fill="var(--color)" />
              {t.largo !== 'corto' && w > 7 && h > 14 && <circle cx={x + w / 2} cy={suelo - h + 7} r="1.8" fill="color-mix(in srgb, var(--color) 50%, var(--fondo))" />}
            </g>
          </g>
        )
      })}
      {t.adornos.map((a) => {
        const va = hechos >= a.en
        const [x, y] = [a.x * P + 1.5, suelo - a.alto * P]
        return (
          <g key={a.en} className="adorno" data-hecho={va}>
            <rect x={x - 1.5} y={y - 13} width="3" height="13" rx="1.5" fill="var(--borde-control)" />
            <g className="adorno-luz">{t.largo === 'medio' ? <circle cx={x} cy={y - 17} r="6" fill={va ? 'var(--color)' : 'var(--fondo-2)'} stroke={va ? 'var(--color)' : 'var(--borde-control)'} strokeWidth="1.5" /> : <rect x={x - 7} y={y - 24} width="14" height="13" rx="4" fill={va ? 'var(--color)' : 'var(--fondo-2)'} stroke={va ? 'var(--color)' : 'var(--borde-control)'} strokeWidth="1.5" />}</g>
          </g>
        )
      })}
      <g className="meta" data-hecho={completa}>
        {t.largo === 'largo' ? <Copa x={mx} y={my} completa={completa} /> : <><rect x={mx - 1.5} y={my - 26} width="3" height="26" rx="1.5" fill="var(--texto-suave)" /><rect className="meta-tela" x={mx - 15} y={my - 27} width="15" height="12" rx="3.5" fill={completa ? 'var(--color)' : 'var(--fondo-2)'} stroke={completa ? 'var(--color)' : 'var(--borde-control)'} strokeWidth="1.5" /></>}
      </g>
      {toca && hechos < ultimo && !t.adornos.some((a) => a.en === hechos + 1) && <g className="peldano-aqui" style={puesto((toca.x + toca.ancho / 2) * P, suelo - toca.alto * P - 7)}><g><circle r="4" fill="var(--texto)" /></g></g>}
    </g>
  )
}
function Copa({ x, y, completa }: { x: number; y: number; completa: boolean }) {
  const c = completa ? 'var(--color)' : 'var(--fondo-2)'
  const s = completa ? 'var(--color)' : 'var(--borde-control)'
  return (
    <>
      {completa && <g className="meta-luz"><path d={`M${x - 22} ${y - 40}l-5-3M${x + 22} ${y - 40}l5-3M${x - 24} ${y - 28}h-5M${x + 24} ${y - 28}h5`} stroke="var(--color)" strokeWidth="3" strokeLinecap="round" /></g>}
      <path d={`M${x - 11} ${y - 38}h-6q0 13 9 14M${x + 11} ${y - 38}h6q0 13-9 14`} fill="none" stroke={s} strokeWidth="3" strokeLinecap="round" />
      <path d={`M${x - 11} ${y - 43}h22q1 24-8 27v6h-6v-6q-9-3-8-27z`} fill={c} stroke={s} strokeWidth="2" strokeLinejoin="round" />
      <rect x={x - 9} y={y - 9} width="18" height="9" rx="3" fill={completa ? 'color-mix(in srgb, var(--color) 62%, var(--fondo))' : 'var(--fondo-2)'} stroke={s} strokeWidth="1.5" />
    </>
  )
}
