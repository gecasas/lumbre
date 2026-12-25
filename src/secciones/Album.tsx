import { useEffect, useRef } from 'react'
import { useApp } from '../estado/contexto'
import { CATALOGO } from '../paisaje/catalogo'
import { leerHistorial } from '../paisaje/cuando'
import { colorear, silueta, type Dibujo } from '../paisaje/dibujos'
import { hex } from '../paisaje/rejilla'
import type { Nivel } from '../paisaje/sorpresa'
import { diaYMes, plural } from '../reloj/textos'

const PISTA: Record<Nivel, string> = {
  cotidiano: 'Sale a menudo', raro: 'Sale de vez en cuando', 'muy-raro': 'Sale muy pocas veces', fecha: 'Sale en unos días señalados', logro: 'Hay que ganársela',
}

function Retrato({ dibujo, descubierta }: { dibujo: Dibujo; descubierta: boolean }) {
  const lienzo = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const sombra = hex(getComputedStyle(document.documentElement).getPropertyValue('--linea').trim())
    lienzo.current!.getContext('2d')!.putImageData((descubierta ? colorear(dibujo) : silueta(dibujo, sombra)).imagen, 0, 0)
  }, [dibujo, descubierta])
  // Siempre a un número entero de píxeles, y tan grande como quepa.
  const escala = Math.max(3, Math.min(6, Math.floor(168 / dibujo.ancho), Math.floor(108 / dibujo.alto)))
  return <canvas ref={lienzo} width={dibujo.ancho} height={dibujo.alto} style={{ width: dibujo.ancho * escala, height: dibujo.alto * escala }} aria-hidden="true" />
}

export function Album() {
  const { ajustes } = useApp()
  const historial = leerHistorial(ajustes)
  const vistas = CATALOGO.filter((s) => historial.has(s.id)).length
  return (
    <main className="contenido contenido-seccion">
      <header className="bloque-titulo">
        <h1>Álbum</h1>
        <span className="suave">{vistas} de {CATALOGO.length}</span>
      </header>
      <p className="suave">{vistas === 0 ? 'A veces pasa algo en el paisaje de Hoy. Lo que veas se queda aquí.' : 'Lo que has visto pasar por el paisaje de Hoy.'}</p>
      <ul className="album">
        {CATALOGO.map((s) => {
          const salida = historial.get(s.id)
          return (
            <li key={s.id}>
              <div><Retrato dibujo={s.retrato} descubierta={!!salida} /></div>
              <strong>{salida ? s.nombre : 'Por descubrir'}</strong>
              <span className="suave">{salida ? `${s.nivel === 'cotidiano' ? plural(salida.veces, 'día', 'días') : plural(salida.veces, 'vez', 'veces')} · la primera, el ${diaYMes(salida.primera.slice(0, 10))}` : PISTA[s.nivel]}</span>
            </li>
          )
        })}
      </ul>
    </main>
  )
}
