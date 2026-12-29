import { useMemo, type CSSProperties } from 'react'
import { Cifras } from '../../componentes/Cifras'
import { Dialogo } from '../../componentes/Dialogo'
import { mostrarEuros } from '../../dinero/euros'
import { useApp } from '../../estado/contexto'
import { colorCss } from '../../habitos/colores'
import { mesCorto, mesYAno, plural } from '../../reloj/textos'
import { mostrarMedia } from '../campos'
import { resumir } from '../resumen'
import type { Lista } from '../tipos'
import { Nota } from './Nota'

/** Lo que se puede contar de una lista. Cada parte solo sale si tiene algo que decir. */
export function ResumenLista({ lista, alCerrar }: { lista: Lista; alCerrar: () => void }) {
  const { elementos, hoy, abrir } = useApp()
  const r = useMemo(() => resumir(lista, elementos.filter((e) => e.listaId === lista.id), hoy), [lista, elementos, hoy])
  const tope = Math.max(1, ...r.meses.map((m) => m.cuantos))
  return (
    <Dialogo titulo={`Resumen de ${lista.nombre}`} ancho alCerrar={alCerrar}>
      <div className="resumen" style={{ '--color': colorCss(lista.color) } as CSSProperties}>
        <ul className="resumen-cifras">
          <li><Cifras texto={String(r.total)} escala={6} /><span>{r.total === 1 ? 'elemento' : 'elementos'}</span></li>
          {r.nota && <li><Cifras texto={mostrarMedia(r.nota.media, lista.escala)} escala={6} /><span>de media, con {plural(r.nota.cuantas, 'nota', 'notas')}</span></li>}
          {r.favoritos !== null && r.favoritos > 0 && <li><Cifras texto={String(r.favoritos)} escala={6} /><span>{r.favoritos === 1 ? 'favorito' : 'favoritos'}</span></li>}
        </ul>
        <div>
          {r.estados.length > 0 && r.total > 0 && (
            <section>
              <h3>Cómo va</h3>
              <div className="resumen-estados" aria-hidden="true">{r.estados.filter((e) => e.cuantos).map((e) => <i key={e.estado} data-estado={e.estado} style={{ flexGrow: e.cuantos }} />)}</div>
              <ul className="resumen-leyenda">{r.estados.map((e) => <li key={e.estado}><i data-estado={e.estado} />{e.nombre}<b>{e.cuantos}</b></li>)}</ul>
            </section>
          )}
          {r.meses.length > 0 && (
            <section>
              <h3>{r.porHecho ? 'Hechos cada mes' : 'Apuntados cada mes'}</h3>
              <ol className="resumen-meses">
                {r.meses.map((m, i) => (
                  <li key={m.mes} title={`${mesYAno(`${m.mes}-01`)}: ${m.cuantos}`} style={{ '--i': i } as CSSProperties}>
                    <b>{m.cuantos || ''}</b>
                    <i style={{ height: m.cuantos ? Math.max(6, Math.round((m.cuantos / tope) * 30) * 3) : 3 }} data-vacio={!m.cuantos} />
                    <span>{mesCorto(`${m.mes}-01`)}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>
        <div>
          {r.mejores.length > 0 && (
            <section>
              <h3>{r.mejores.length === 1 ? 'La mejor nota' : 'Las mejores notas'}</h3>
              <ol className="resumen-mejores">
                {r.mejores.map((e) => <li key={e.id}><button type="button" className="hallazgo" onClick={() => abrir({ cual: 'elemento', id: e.id })}><strong>{e.nombre}</strong><Nota nota={e.nota!} escala={lista.escala} /></button></li>)}
              </ol>
            </section>
          )}
          {r.precio && (
            <section>
              <h3>Dinero</h3>
              <p>{mostrarEuros(r.precio.total)} en total{r.precio.cuantos > 1 && <>, {mostrarEuros(r.precio.media)} de media</>}.</p>
            </section>
          )}
          {r.etiquetas.length > 0 && (
            <section>
              <h3>Etiquetas más usadas</h3>
              <p className="etiquetas">{r.etiquetas.map((t) => <span key={t.etiqueta} className="chapa">{t.etiqueta}<small>{t.veces}</small></span>)}</p>
            </section>
          )}
        </div>
      </div>
    </Dialogo>
  )
}
