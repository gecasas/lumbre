import { useEffect, useRef } from 'react'
import { Opciones } from '../../componentes/Opciones'
import { useApp } from '../../estado/contexto'
import { CLAVE_IDIOMA } from '../elegir'
import { idioma, IDIOMAS, TEXTOS, tx, type Idioma } from '../index'

/** Cada uno en su idioma: así lo encuentra quien no entiende el que está puesto. */
const NOMBRES: Readonly<Record<Idioma, string>> = { es: 'Español', en: 'English' }

/** Al cambiar se vuelve a montar la pantalla entera, y el foco tiene que seguir donde estaba. */
let recienCambiado = false

/** En Ajustes: cambia al instante. */
export function AjusteIdioma() {
  const { tienda } = useApp()
  const caja = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!recienCambiado) return
    recienCambiado = false
    caja.current?.querySelector<HTMLInputElement>('input:checked')?.focus({ preventScroll: true })
  }, [])
  const poner = (i: Idioma) => {
    recienCambiado = true
    tienda.ajustar(CLAVE_IDIOMA, i)
  }
  return (
    <div ref={caja}>
      <h2 className="subtitulo">{tx.idioma.titulo}</h2>
      <Opciones nombre="idioma" etiqueta={tx.idioma.titulo} valor={idioma} opciones={IDIOMAS.map((i) => [i, <span key={i} lang={i}>{NOMBRES[i]}</span>])} alCambiar={poner} />
    </div>
  )
}

/** Lo primero de todo, la primera vez. Se dice en los dos idiomas, con el del sistema delante y ya elegido. */
export function PrimerIdioma() {
  const { tienda } = useApp()
  const orden = [idioma, ...IDIOMAS.filter((i) => i !== idioma)]
  return (
    <main className="contenido bienvenida">
      <h1>{TEXTOS[idioma].idioma.elige}</h1>
      {orden.slice(1).map((i) => <p key={i} lang={i}>{TEXTOS[i].idioma.elige}</p>)}
      <div className="idiomas">
        {orden.map((i, n) => (
          <button key={i} lang={i} className={n ? 'boton' : 'boton boton-principal'} autoFocus={!n} onClick={() => tienda.ajustar(CLAVE_IDIOMA, i)}>{NOMBRES[i]}</button>
        ))}
      </div>
      {orden.map((i) => <p key={i} className="suave" lang={i}>{TEXTOS[i].idioma.cuando}</p>)}
    </main>
  )
}
