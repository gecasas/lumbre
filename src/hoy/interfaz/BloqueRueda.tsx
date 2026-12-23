import { useDeferredValue, useMemo, type CSSProperties } from 'react'
import { notaDinero } from '../../dinero/cuentas'
import { mostrarEuros } from '../../dinero/euros'
import { useApp } from '../../estado/contexto'
import { mostrar } from '../../habitos/cantidades'
import { colorCss } from '../../habitos/colores'
import { Icono } from '../../navegacion/Icono'
import { plural } from '../../reloj/textos'
import { claveEje } from '../bloques'
import { dibujarRadar } from '../radar'
import { calcularRueda, EJES_MINIMOS, type Eje } from '../rueda'

const [RADIO, MARGEN, ESCALA] = [48, 14, 3]
const LADO = 2 * (RADIO + MARGEN)
const recortar = (t: string) => (t.length > 18 ? `${t.slice(0, 17).trim()}…` : t)
const porciento = (v: number) => `${mostrar(Math.round(v * 100) * 100)} %`

export function BloqueRueda() {
  const { tienda, habitos, pausas, animos, ajustes, movimientos, limites, hoy, abrir } = useApp()
  // Puede llegar un instante después: lo que no puede esperar es la casilla que se acaba de marcar.
  const [h, p, a, aj] = [useDeferredValue(habitos), useDeferredValue(pausas), useDeferredValue(animos), useDeferredValue(ajustes)]
  const dinero = useMemo(() => notaDinero(movimientos, limites, hoy), [movimientos, limites, hoy])
  const { conDatos, pocosDatos, quitados } = useMemo(() => calcularRueda({ habitos: h, pausas: p, animos: a, ajustes: aj, dinero }, hoy), [h, p, a, aj, dinero, hoy])
  // El orden de la figura es el de siempre, no el de las notas: así la forma se reconoce de un día a otro.
  const figura = useMemo(() => [...conDatos].sort((x, y) => (x.orden - y.orden)), [conDatos])

  const poner = (eje: Eje, dentro: boolean) => {
    const habito = habitos.find((x) => `habito.${x.id}` === eje.id)
    if (!habito) return tienda.ajustar(claveEje(eje.id), dentro ? null : 'no')
    const { nombre, color, unidad, paso, enTarjeta } = habito
    void tienda.hacer((d) => d.editarHabito(habito.id, { datos: { nombre, color, unidad, paso, enTarjeta, enRueda: dentro } })).catch(() => undefined)
  }
  return (
    <section className="bloque" aria-labelledby="t-rueda">
      <header className="bloque-titulo">
        <h2 id="t-rueda">Rueda de hábitos</h2>
        <span className="suave">Últimos 30 días, sin contar pausas</span>
      </header>
      {conDatos.length === 0 && (
        <p className="suave">Todavía hay pocos datos para comparar. Hace falta al menos una semana.</p>
      )}
      <div className={conDatos.length >= EJES_MINIMOS ? 'rueda' : undefined}>
        {conDatos.length >= EJES_MINIMOS && <Figura ejes={figura} />}
        <div>
          <ol className="ejes">
            {conDatos.map((e) => (
              <li key={e.id} style={{ '--color': colorCss(e.color), '--lleno': e.valor } as CSSProperties}>
                <span className="eje-nombre">{e.nombre}</span>
                <span className="eje-barra"><span /></span>
                <strong>{porciento(e.valor)}</strong>
                <button className="boton-icono boton-discreto" aria-label={`Quitar ${e.nombre} de la rueda`} title="Quitar de la rueda" onClick={() => poner(e, false)}><Icono id="cerrar" /></button>
              </li>
            ))}
          </ol>
          {pocosDatos.length > 0 && conDatos.length > 0 && <p className="suave ejes-pie">Aún con pocos datos: {pocosDatos.map((e) => `${e.nombre} (${plural(e.dias, 'día', 'días')})`).join(', ')}.</p>}
          {quitados.length > 0 && (
            <p className="suave ejes-pie ejes-quitados">
              Quitados:
              {quitados.map((e) => <button key={e.id} className="boton boton-suave" aria-label={`Volver a poner ${e.nombre} en la rueda`} onClick={() => poner(e, true)}><Icono id="mas" />{e.nombre}</button>)}
            </p>
          )}
          <details className="ejes-pie">
            <summary>Cómo se calcula</summary>
            <ul>
              <li><strong>Hábitos.</strong> Lo cumplido entre los días que tocaban. Uno a medias suma su parte.</li>
              <li><strong>Ánimo y energía.</strong> La media de lo que has marcado: «Mal» es 0 % y «Genial», 100 %.</li>
              {dinero ? (
                <li><strong>Dinero.</strong> En estos 30 días has gastado {mostrarEuros(dinero.gastado)} y tu límite es de {mostrarEuros(dinero.limite)} al mes. Dentro del límite es 100 %; a partir de ahí baja, hasta 0 % si gastas el doble. Aquí las pausas sí cuentan, porque el dinero sale igual.</li>
              ) : (
                <li><strong>Dinero.</strong> Entrará en la rueda cuando pongas un límite de gasto y apuntes algo. <button className="boton boton-suave" onClick={() => abrir({ cual: 'limite' })}>Poner límite</button></li>
              )}
            </ul>
          </details>
        </div>
      </div>
    </section>
  )
}

function Figura({ ejes }: { ejes: readonly (Eje & { valor: number })[] }) {
  const { rejilla, relleno, contorno, vertices, nombres } = useMemo(() => dibujarRadar(ejes.map((e) => e.valor), RADIO, MARGEN), [ejes])
  const centro = RADIO + MARGEN
  return (
    <div className="rueda-figura">
      <svg viewBox={`0 0 ${LADO} ${LADO}`} width={LADO * ESCALA} height={LADO * ESCALA} shapeRendering="crispEdges" role="img" aria-label={`Rueda: ${ejes.map((e) => `${e.nombre}, ${porciento(e.valor)}`).join('; ')}`}>
        <path d={rejilla} fill="var(--linea)" fillOpacity="0.6" />
        <path d={relleno} fill="var(--acento)" fillOpacity="0.28" />
        <path d={contorno} fill="var(--acento)" />
        {vertices.map(([x, y], i) => <rect key={i} x={x - 1} y={y - 1} width="3" height="3" fill={colorCss(ejes[i]!.color)} />)}
      </svg>
      {nombres.map(([x, y], i) => (
        <span key={ejes[i]!.id} aria-hidden="true" data-lado={Math.abs(x - centro) < 6 ? 'centro' : x < centro ? 'izquierda' : 'derecha'} data-alto={y < centro ? 'arriba' : 'abajo'} style={{ left: x * ESCALA, top: y * ESCALA }}>{recortar(ejes[i]!.nombre)}</span>
      ))}
    </div>
  )
}
