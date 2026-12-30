import type { MouseEvent } from 'react'
import { useApp } from '../estado/contexto'
import { diaYMes } from '../reloj/textos'
import { fechaLocal } from '../reloj/fechas'
import { sinActualizar, type Parte } from './parte'
import { tx } from '../idioma'

const PAGINA = 'https://open-meteo.com/'
const HORA = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' })

/** Lo abre el navegador de siempre: la ventana de la app no navega. */
export function EnlaceOpenMeteo() {
  const { tienda, avisar } = useApp()
  const abrir = (e: MouseEvent) => {
    if (!('__TAURI_INTERNALS__' in window)) return
    e.preventDefault()
    avisar({ texto: tx.componentes.abriendo.abierto, enlace: PAGINA })
    tienda.abrirEnlace(PAGINA).catch(() => avisar({ texto: tx.componentes.abriendo.fallo, enlace: PAGINA }))
  }
  return <a href={PAGINA} target="_blank" rel="noreferrer" onClick={abrir}>Open-Meteo</a>
}

/** De dónde sale el tiempo y, si hace falta, desde cuándo no se actualiza. */
export function Fuente({ ciudad, parte, fallo, ahora }: { ciudad: string; parte: Parte | null; fallo: boolean; ahora: Date }) {
  if (!parte) return fallo ? <p className="fuente" role="status">Sin conexión: no se sabe el tiempo de {ciudad}</p> : null
  const pedido = new Date(parte.pedido)
  const cuando = `${fechaLocal(pedido) === fechaLocal(ahora) ? '' : `${diaYMes(fechaLocal(pedido))}, `}${HORA.format(pedido)}`
  return (
    <p className="fuente">
      {ciudad} · {sinActualizar(parte, ahora) && <span role="status">Tiempo sin actualizar desde las {cuando} · </span>}
      <EnlaceOpenMeteo />
    </p>
  )
}
