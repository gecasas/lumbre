import { useMemo, useState, type CSSProperties } from 'react'
import { balanceDe, evolucion, limiteDe, mesDe, reparto, sumarMeses } from '../dinero/cuentas'
import { mostrarEuros } from '../dinero/euros'
import { Balance } from '../dinero/interfaz/Balance'
import { Barras6 } from '../dinero/interfaz/Barras6'
import { conSigno } from '../dinero/interfaz/FormularioMovimiento'
import { MedidorLimite } from '../dinero/interfaz/Limite'
import { useApp } from '../estado/contexto'
import { colorCss } from '../habitos/colores'
import { mostrar } from '../habitos/cantidades'
import { Icono } from '../navegacion/Icono'
import { diaCorto, mesYAno } from '../reloj/textos'
import { tx } from '../idioma'

export function Dinero() {
  const { movimientos, categorias, limites, hoy, abrir } = useApp()
  const [mes, setMes] = useState(mesDe(hoy))
  // La gráfica solo se mueve si el mes elegido se sale: así pulsar una barra no la cambia de sitio.
  const [final, setFinal] = useState(mesDe(hoy))
  const elegir = (m: string) => {
    setMes(m)
    if (m > final) setFinal(m)
    else if (m < sumarMeses(final, -5)) setFinal(sumarMeses(m, 5))
  }
  const balance = useMemo(() => balanceDe(movimientos, mes), [movimientos, mes])
  const meses = useMemo(() => evolucion(movimientos, final), [movimientos, final])
  const partes = useMemo(() => reparto(movimientos, mes), [movimientos, mes])
  const lista = useMemo(() => movimientos.filter((m) => mesDe(m.fecha) === mes).sort((a, b) => (a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : b.id - a.id)), [movimientos, mes])
  const categoria = (id: number | null) => categorias.find((c) => c.id === id)
  const actual = mes === mesDe(hoy)
  const nuevo = () => abrir({ cual: 'movimiento', dia: actual ? hoy : `${mes}-01` })
  return (
    <main className="contenido contenido-seccion">
      <header className="bloque-titulo">
        <h1 className="titulo-fecha">{mesYAno(`${mes}-01`)}</h1>
        <button className="boton-icono" data-hacia="antes" aria-label={tx.comun.mesAnterior} onClick={() => elegir(sumarMeses(mes, -1))}><Icono id="izquierda" /></button>
        <button className="boton-icono" data-hacia="despues" aria-label={tx.comun.mesSiguiente} onClick={() => elegir(sumarMeses(mes, 1))}><Icono id="derecha" /></button>
        {!actual && <button className="boton boton-suave" onClick={() => { setMes(mesDe(hoy)); setFinal(mesDe(hoy)) }}>{tx.dinero.esteMes}</button>}
        <span className="bloque-acciones">
          <button className="boton boton-suave" onClick={() => abrir({ cual: 'categorias' })}>{tx.dinero.titulos.categorias}</button>
          <button className="boton boton-principal" onClick={nuevo}><Icono id="mas" />{tx.comun.anadir}</button>
        </span>
      </header>
      {movimientos.length === 0 && limites.length === 0 ? (
        <p className="suave vacio-seccion">{tx.dinero.vacio}</p>
      ) : (
        <div className="dinero">
          <section aria-label={tx.dinero.balance}>
            <Balance ingresos={balance.ingresos} gastos={balance.gastos} total={balance.balance} escala={6} />
            <MedidorLimite balance={balance} />
            {actual && <button className="boton boton-suave limite-boton" onClick={() => abrir({ cual: 'limite' })}>{limiteDe(limites, mes) === null ? <><Icono id="mas" />{tx.dinero.ponerLimite}</> : <><Icono id="editar" />{tx.dinero.cambiarLimite}</>}</button>}
          </section>
          <section aria-labelledby="t-meses">
            <h2 id="t-meses">{tx.dinero.titulos.meses}</h2>
            <Barras6 meses={meses} alto={150} elegido={mes} alElegir={elegir} />
          </section>
          <section aria-labelledby="t-reparto">
            <h2 id="t-reparto">{tx.dinero.titulos.reparto}</h2>
            {partes.length ? (
              <ul className="reparto">
                {partes.map((p) => {
                  const c = categoria(p.categoriaId)
                  return (
                    <li key={p.categoriaId ?? 0} style={{ '--color': c ? colorCss(c.color) : 'var(--linea)', '--lleno': p.centimos / partes[0]!.centimos } as CSSProperties}>
                      <span className="eje-nombre">{c?.nombre ?? tx.dinero.sinCategoria}</span>
                      <span className="eje-barra"><span /></span>
                      <strong>{mostrarEuros(p.centimos)}</strong>
                      <span className="suave">{tx.comun.porCien(mostrar(Math.round(p.parte * 100) * 100))}</span>
                    </li>
                  )
                })}
              </ul>
            ) : <p className="suave">{tx.dinero.sinGastos}</p>}
          </section>
          <section aria-labelledby="t-movimientos">
            <h2 id="t-movimientos">{tx.dinero.titulos.movimientos}</h2>
            {lista.length ? (
              <ul className="movimientos">
                {lista.map((m, i) => {
                  const c = categoria(m.categoriaId)
                  return (
                    <li key={m.id}>
                      <button onClick={() => abrir({ cual: 'movimiento', id: m.id })} aria-label={tx.dinero.editarEste(m.concepto, diaCorto(m.fecha), conSigno(m.centimos))}>
                        <span className="suave movimiento-dia">{lista[i - 1]?.fecha === m.fecha ? '' : diaCorto(m.fecha)}</span>
                        <i className="cuadro" title={c?.nombre} style={{ '--color': c ? colorCss(c.color) : 'var(--linea)' } as CSSProperties} />
                        <span className="movimiento-texto">{m.concepto}</span>
                        <span className="suave movimiento-categoria">{c?.nombre}</span>
                        {m.centimos > 0 ? <strong>{conSigno(m.centimos)}</strong> : <span>{mostrarEuros(m.centimos)}</span>}
                      </button>
                    </li>
                  )
                })}
              </ul>
            ) : <p className="suave">{tx.dinero.nadaApuntado}</p>}
          </section>
        </div>
      )}
    </main>
  )
}
