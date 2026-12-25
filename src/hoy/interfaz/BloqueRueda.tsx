import { useDeferredValue, useMemo, useState, type CSSProperties } from 'react'
import { Plegable } from '../../componentes/Plegable'
import { notaDinero } from '../../dinero/cuentas'
import { mostrarEuros } from '../../dinero/euros'
import { useApp } from '../../estado/contexto'
import { colorCss } from '../../habitos/colores'
import { Icono } from '../../navegacion/Icono'
import { plural } from '../../reloj/textos'
import { claveEje } from '../bloques'
import { calcularRueda, EJES_MINIMOS, type Eje } from '../rueda'
import { porciento, Rueda } from './Rueda'

export function BloqueRueda() {
  const { tienda, habitos, pausas, animos, ajustes, movimientos, limites, hoy, abrir } = useApp()
  // Puede llegar un instante después: lo que no puede esperar es la casilla que se acaba de marcar.
  const [h, p, a, aj] = [useDeferredValue(habitos), useDeferredValue(pausas), useDeferredValue(animos), useDeferredValue(ajustes)]
  const dinero = useMemo(() => notaDinero(movimientos, limites, hoy), [movimientos, limites, hoy])
  const { conDatos, pocosDatos, quitados } = useMemo(() => calcularRueda({ habitos: h, pausas: p, animos: a, ajustes: aj, dinero }, hoy), [h, p, a, aj, dinero, hoy])
  // El orden de la figura es el de siempre, no el de las notas: así la forma se reconoce de un día a otro.
  const figura = useMemo(() => [...conDatos].sort((x, y) => (x.orden - y.orden)), [conDatos])

  const [verComo, setVerComo] = useState(false)

  const poner = (eje: Eje, dentro: boolean) => {
    const habito = habitos.find((x) => `habito.${x.id}` === eje.id)
    if (!habito) return tienda.ajustar(claveEje(eje.id), dentro ? null : 'no')
    const { nombre, color, unidad, paso, enTarjeta } = habito
    tienda.intentar((d) => d.editarHabito(habito.id, { datos: { nombre, color, unidad, paso, enTarjeta, enRueda: dentro } }))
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
        {conDatos.length >= EJES_MINIMOS && <Rueda ejes={figura} />}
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
          <button className="boton boton-suave ejes-como" aria-expanded={verComo} onClick={() => setVerComo(!verComo)}><Icono id={verComo ? 'arriba' : 'abajo'} />Cómo se calcula</button>
          {verComo && <Plegable><ul className="ejes-calculo">
              <li><strong>Hábitos.</strong> Lo cumplido entre los días que tocaban. Uno a medias suma su parte.</li>
              <li><strong>Ánimo y energía.</strong> La media de lo que has marcado: «Mal» es 0 % y «Genial», 100 %.</li>
              {dinero ? (
                <li><strong>Dinero.</strong> En estos 30 días has gastado {mostrarEuros(dinero.gastado)} y tu límite es de {mostrarEuros(dinero.limite)} al mes. Dentro del límite es 100 %; a partir de ahí baja, hasta 0 % si gastas el doble. Aquí las pausas sí cuentan, porque el dinero sale igual.</li>
              ) : (
                <li><strong>Dinero.</strong> Entrará en la rueda cuando pongas un límite de gasto y apuntes algo. <button className="boton boton-suave" onClick={() => abrir({ cual: 'limite' })}>Poner límite</button></li>
              )}
          </ul></Plegable>}
        </div>
      </div>
    </section>
  )
}
