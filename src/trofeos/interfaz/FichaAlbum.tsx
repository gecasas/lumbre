import { Dialogo } from '../../componentes/Dialogo'
import { useApp } from '../../estado/contexto'
import { TIEMPOS } from '../../paisaje/escena'
import { dragonDe } from '../../paisaje/retratos'
import { TINTES } from '../../paisaje/tintesDragon'
import { fechaYHora, vistoVeces } from '../fechas'
import { claveColor, FICHA, leerVisto, type Visto } from '../fichas'
import { Retrato } from './Retrato'
import { Trofeo } from './Trofeo'
import { tx } from '../../idioma'

const DRAGONES = TIEMPOS.map((t) => ({ tiempo: t, dibujo: dragonDe(TINTES[t]) }))

/** El dragón cambia de color con el tiempo. */
function Colores({ visto }: { visto: Visto }) {
  const hay = DRAGONES.filter((d) => visto.has(claveColor(d.tiempo))).length
  return (
    <section className="ficha-colores">
      <h3>{tx.album.colores(hay, DRAGONES.length)}</h3>
      <ul>
        {DRAGONES.map(({ tiempo, dibujo }) => {
          const suyo = visto.has(claveColor(tiempo))
          return <li key={tiempo}><Retrato dibujo={dibujo} descubierta={suyo} hueco="color" /><span className={suyo ? '' : 'suave'}>{suyo ? tx.paisaje.tiempos[tiempo] : tx.album.porVer}</span></li>
        })}
      </ul>
      <p className="suave">{tx.album.delColorDelTiempo}</p>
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
        <p className="ficha-trofeo"><Trofeo rareza={f.rareza} lado={82} /><strong>{tx.album.trofeoDe(tx.album.rarezas[f.rareza])}</strong></p>
        <p className="ficha-cuento">{f.cuento}</p>
        <dl className="ficha-datos">
          <div><dt>{tx.album.primeraVez}</dt><dd>{fechaYHora(salida.primera)}</dd></div>
          {salida.ultima !== salida.primera && <div><dt>{tx.album.laUltima}</dt><dd>{fechaYHora(salida.ultima)}</dd></div>}
          <div><dt>{tx.album.visto}</dt><dd>{vistoVeces(f, salida)}</dd></div>
        </dl>
        {id === 'dragon' && <Colores visto={visto} />}
      </div>
    </Dialogo>
  )
}
