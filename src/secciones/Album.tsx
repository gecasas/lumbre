import { useState, type CSSProperties } from 'react'
import { Opciones } from '../componentes/Opciones'
import { useApp } from '../estado/contexto'
import { fechaCorta, vistoVeces } from '../trofeos/fechas'
import { cuentaDe, FICHAS, leerVisto, type Cuenta, type Ficha, type Visto } from '../trofeos/fichas'
import { Retrato } from '../trofeos/interfaz/Retrato'
import { Trofeo } from '../trofeos/interfaz/Trofeo'
import { NOMBRE_RAREZA, RAREZAS, type Rareza } from '../trofeos/rareza'

type Filtro = 'todos' | 'conseguidos' | 'faltan'
const FILTROS = [['todos', 'Todos'], ['conseguidos', 'Conseguidos'], ['faltan', 'Por descubrir']] as const

const Barra = ({ hay, de }: Cuenta) => <span className="album-barra" aria-hidden="true"><i style={{ '--parte': hay / de } as CSSProperties} /></span>

function Pieza({ ficha: f, visto }: { ficha: Ficha; visto: Visto }) {
  const { abrir } = useApp()
  const salida = visto.get(f.id)
  const dentro = (
    <>
      <Retrato dibujo={f.retrato} descubierta={!!salida} hueco="album" />
      <span className="pieza-titulo"><Trofeo rareza={f.rareza} lado={21} /><strong>{salida ? f.titulo : 'Por descubrir'}</strong></span>
      {salida ? <><span className="suave">Primera vez, {fechaCorta(salida.primera)}</span><span className="suave">Visto {vistoVeces(f, salida)}</span></> : <span className="suave">{f.pista}</span>}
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
          <h2>{NOMBRE_RAREZA[rareza]}</h2>
          <p>{cuenta.completa ? `Colección completa: ${cuenta.de} de ${cuenta.de}` : `${cuenta.hay} de ${cuenta.de}`}</p>
          <Barra {...cuenta} />
        </div>
      </header>
      {suyas.length > 0 ? <ul className="album">{suyas.map((f) => <Pieza key={f.id} ficha={f} visto={visto} />)}</ul> : <p className="vacio">{filtro === 'faltan' ? 'Aquí ya no queda nada por descubrir.' : 'Todavía ninguno.'}</p>}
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
        <h1>Álbum</h1>
        <span className="suave">{total.hay} de {total.de} trofeos</span>
      </header>
      <p className="suave">{total.hay === 0 ? 'A veces pasa algo en el paisaje de Hoy. Lo que veas se queda aquí, con su trofeo.' : 'Lo que has visto pasar por el paisaje de Hoy, de lo más fácil de ver a lo más raro.'}</p>
      <div className="album-total" data-trofeo="oro"><Barra {...total} /></div>
      <ul className="album-indice">
        {RAREZAS.map((r) => {
          const { hay, de, completa } = cuentaDe(visto, r)
          return (
            <li key={r}>
              <button className="boton boton-suave" data-completa={completa} aria-label={`${NOMBRE_RAREZA[r]}: ${hay} de ${de}`} onClick={() => document.getElementById(`album-${r}`)?.scrollIntoView()}>
                <Trofeo rareza={r} lado={21} />{hay}/{de}
              </button>
            </li>
          )
        })}
      </ul>
      <Opciones nombre="album-filtro" etiqueta="Qué se ve" valor={filtro} opciones={FILTROS} alCambiar={setFiltro} />
      {RAREZAS.map((r) => <Grupo key={r} rareza={r} filtro={filtro} visto={visto} />)}
    </main>
  )
}
