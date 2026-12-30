import { useMemo, useState, type CSSProperties } from 'react'
import { Dialogo } from '../../componentes/Dialogo'
import { useApp } from '../../estado/contexto'
import { colorCss } from '../../habitos/colores'
import { Icono } from '../../navegacion/Icono'
import { candidatos, elegir } from '../resumen'
import type { Elemento, Lista } from '../tipos'
import { DibujoLista } from './DibujoLista'
import { datosDe } from './textos'
import { tx } from '../../idioma'

const VUELTAS = 9
interface Tirada { vez: number; sale: Elemento | null; pasan: string[] }
/** Ya se sabe quién sale: los nombres que pasan son solo el espectáculo. */
function tirar(entre: readonly Elemento[], vez: number, anterior?: number): Tirada {
  return { vez, sale: elegir(entre, Math.random(), anterior), pasan: Array.from({ length: VUELTAS }, () => entre[Math.floor(Math.random() * entre.length)]?.nombre ?? '') }
}

export function ElegirPorMi({ lista, alCerrar }: { lista: Lista; alCerrar: () => void }) {
  const { elementos, hoy, abrir } = useApp()
  const entre = useMemo(() => candidatos(lista, elementos.filter((e) => e.listaId === lista.id)), [lista, elementos])
  const [t, setT] = useState(() => tirar(entre, 1))
  const datos = t.sale && datosDe(lista, t.sale, hoy)
  return (
    <Dialogo titulo={tx.listas.eligePorMi} alCerrar={alCerrar}>
      <div className="elegir" style={{ '--color': colorCss(lista.color) } as CSSProperties}>
        {t.sale ? (
          <>
            <div className="tambor" key={t.vez} style={{ '--n': VUELTAS } as CSSProperties}>
              <span className="tambor-icono"><DibujoLista icono={lista.icono} /></span>
              <ol className="tambor-cinta" aria-hidden="true">{t.pasan.map((n, i) => <li key={i}>{n}</li>)}</ol>
              <p className="tambor-sale" role="status"><strong>{t.sale.nombre}</strong>{datos && <span className="suave">{datos}</span>}</p>
            </div>
            <footer className="dialogo-pie">
              <button type="button" className="boton boton-principal" onClick={() => abrir({ cual: 'elemento', id: t.sale!.id })}>{tx.listas.meVale}</button>
              {entre.length > 1 && <button type="button" className="boton" data-foco onClick={() => setT(tirar(entre, t.vez + 1, t.sale!.id))}><Icono id="dado" />{tx.listas.otraVez}</button>}
            </footer>
          </>
        ) : <p>{tx.listas.nadaPendiente}</p>}
      </div>
    </Dialogo>
  )
}
