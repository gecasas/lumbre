import { Dialogo } from '../../componentes/Dialogo'
import { useApp } from '../../estado/contexto'
import { NOMBRE_TIEMPO, TIEMPOS } from '../../paisaje/escena'
import { dragonDe } from '../../paisaje/retratos'
import { TINTES } from '../../paisaje/tintesDragon'
import { fechaYHora, vistoVeces } from '../fechas'
import { claveColor, FICHA, leerVisto, type Visto } from '../fichas'
import { NOMBRE_RAREZA } from '../rareza'
import { Retrato } from './Retrato'
import { Trofeo } from './Trofeo'

const DRAGONES = TIEMPOS.map((t) => ({ tiempo: t, dibujo: dragonDe(TINTES[t]) }))

/** El dragón cambia de color con el tiempo. */
function Colores({ visto }: { visto: Visto }) {
  const hay = DRAGONES.filter((d) => visto.has(claveColor(d.tiempo))).length
  return (
    <section className="ficha-colores">
      <h3>Sus colores: {hay} de {DRAGONES.length}</h3>
      <ul>
        {DRAGONES.map(({ tiempo, dibujo }) => {
          const suyo = visto.has(claveColor(tiempo))
          return <li key={tiempo}><Retrato dibujo={dibujo} descubierta={suyo} hueco="color" /><span className={suyo ? '' : 'suave'}>{suyo ? NOMBRE_TIEMPO[tiempo] : 'Por ver'}</span></li>
        })}
      </ul>
      <p className="suave">Va del color del tiempo que haga. Los que vieras antes de haber trofeos no se apuntaron.</p>
    </section>
  )
}

/** Lo que se sabe de un evento ya visto. */
export function FichaAlbum({ id, alCerrar }: { id: string; alCerrar: () => void }) {
  const visto = leerVisto(useApp().ajustes)
  const [f, salida] = [FICHA.get(id), visto.get(id)]
  if (!f || !salida) return null
  return (
    <Dialogo titulo={f.titulo} alCerrar={alCerrar}>
      <div className="ficha-evento" data-trofeo={f.rareza}>
        <Retrato dibujo={f.retrato} descubierta hueco="ficha" />
        <p className="ficha-trofeo"><Trofeo rareza={f.rareza} lado={82} /><strong>Trofeo de {NOMBRE_RAREZA[f.rareza].toLowerCase()}</strong></p>
        <p className="ficha-cuento">{f.cuento}</p>
        <dl className="ficha-datos">
          <div><dt>Primera vez</dt><dd>{fechaYHora(salida.primera)}</dd></div>
          {salida.ultima !== salida.primera && <div><dt>La última</dt><dd>{fechaYHora(salida.ultima)}</dd></div>}
          <div><dt>Visto</dt><dd>{vistoVeces(f, salida)}</dd></div>
        </dl>
        {id === 'dragon' && <Colores visto={visto} />}
      </div>
    </Dialogo>
  )
}
