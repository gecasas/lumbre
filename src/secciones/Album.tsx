import { useState, type CSSProperties } from 'react'
import { Opciones } from '../componentes/Opciones'
import { useApp } from '../estado/contexto'
import { fechaCorta, vistoVeces } from '../trofeos/fechas'
import { cuentaDe, FICHAS, leerVisto, type Cuenta, type Ficha, type Visto } from '../trofeos/fichas'
import { Retrato } from '../trofeos/interfaz/Retrato'
import { Trofeo } from '../trofeos/interfaz/Trofeo'
import { RAREZAS, type Rareza } from '../trofeos/rareza'
import { tx } from '../idioma'

type Filtro = 'todos' | 'conseguidos' | 'faltan'

const Barra = ({ hay, de }: Cuenta) => <span className="album-barra" aria-hidden="true"><i style={{ '--parte': hay / de } as CSSProperties} /></span>

function Pieza({ ficha: f, visto }: { ficha: Ficha; visto: Visto }) {
  const { abrir } = useApp()
  const salida = visto.get(f.id)
  const dentro = (
    <>
      <Retrato dibujo={f.retrato} descubierta={!!salida} hueco="album" />
      <span className="pieza-titulo"><Trofeo rareza={f.rareza} lado={21} /><strong>{salida ? f.titulo : tx.album.porDescubrir}</strong></span>
      {salida ? <><span className="suave">{tx.album.primeraVez}, {fechaCorta(salida.primera)}</span><span className="suave">{tx.album.visto} {vistoVeces(f, salida)}</span></> : <span className="suave">{f.pista}</span>}
    </>
  )
  return <li>{salida ? <button className="pieza" onClick={() => abrir({ cual: 'ficha', ficha: f.id })}>{dentro}</button> : <div className="pieza">{dentro}</div>}</li>
}

function Grupo({ rareza, filtro, visto }: { rareza: Rareza; filtro: Filtro; visto: Visto }) {
  const cuenta = cuentaDe(visto, rareza)
  const suyas = FICHAS.filter((f) => f.rareza === rareza && (filtro === 'todos' || visto.has(f.id) === (filtro === 'conseguidos')))
  return (
    <section id={`album-${rareza}`} className="album-grupo" data-trofeo={rareza}>
      <header className="album-cabecera" data-completa={cuenta.completa}>
        <Trofeo rareza={rareza} lado={82} />
        <div>
          <h2>{tx.album.rarezas[rareza]}</h2>
          <p>{cuenta.completa ? tx.album.completa(cuenta.de) : tx.comun.nDe(cuenta.hay, cuenta.de)}</p>
          <Barra {...cuenta} />
        </div>
      </header>
      {suyas.length > 0 ? <ul className="album">{suyas.map((f) => <Pieza key={f.id} ficha={f} visto={visto} />)}</ul> : <p className="vacio">{filtro === 'faltan' ? tx.album.nadaPorDescubrir : tx.album.ninguno}</p>}
    </section>
  )
}

export function Album() {
  const { ajustes } = useApp()
  const [filtro, setFiltro] = useState<Filtro>('todos')
  const visto = leerVisto(ajustes)
  const total = cuentaDe(visto)
  return (
    <main className="contenido contenido-seccion">
      <header className="bloque-titulo">
        <h1>{tx.album.titulo}</h1>
        <span className="suave">{tx.album.trofeos(total.hay, total.de)}</span>
      </header>
      <p className="suave">{total.hay === 0 ? tx.album.vacio : tx.album.intro}</p>
      <div className="album-total" data-trofeo="oro"><Barra {...total} /></div>
      <ul className="album-indice">
        {RAREZAS.map((r) => {
          const { hay, de, completa } = cuentaDe(visto, r)
          return (
            <li key={r}>
              <button className="boton boton-suave" data-completa={completa} aria-label={`${tx.album.rarezas[r]}: ${tx.comun.nDe(hay, de)}`} onClick={() => document.getElementById(`album-${r}`)?.scrollIntoView()}>
                <Trofeo rareza={r} lado={21} />{hay}/{de}
              </button>
            </li>
          )
        })}
      </ul>
      <Opciones nombre="album-filtro" etiqueta={tx.album.queSeVe} valor={filtro} opciones={[['todos', tx.album.todos], ['conseguidos', tx.album.conseguidos], ['faltan', tx.album.porDescubrir]]} alCambiar={setFiltro} />
      {RAREZAS.map((r) => <Grupo key={r} rareza={r} filtro={filtro} visto={visto} />)}
    </main>
  )
}
