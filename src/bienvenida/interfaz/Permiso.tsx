import { useEffect, useRef, useState } from 'react'
import { Abierto, useAbrirFuera } from '../../componentes/abrirFuera'
import { useAccion } from '../../componentes/useAccion'
import type { Tienda } from '../../estado/tienda'
import { idioma, tx, type Idioma } from '../../idioma'
import { PrimerIdioma } from '../../idioma/interfaz/ElegirIdioma'
import { malaga } from '../../paisaje/malaga'
import { Paisaje } from '../../paisaje/Paisaje'
import { MALAGA } from '../../tiempo/ciudad'

/** Las dos dicen lo mismo. Tienen que existir en `main` antes de publicar. */
const POLITICA: Readonly<Record<Idioma, string>> = {
  es: 'https://github.com/gecasas/lumbre/blob/main/PRIVACIDAD.md',
  en: 'https://github.com/gecasas/lumbre/blob/main/PRIVACY.md',
}

interface Props {
  tienda: Tienda
  /** Al aceptar se copian los datos de la Lumbre de la web. */
  trae: boolean
  ahora: Date
}

/** Qué guarda Lumbre y dónde. Si cambia lo que dice, sube `TEXTO` en `src-tauri/src/datos/permiso.rs`. */
export function TextoPermiso({ tienda }: { tienda: Tienda }) {
  const [abierto, abrir] = useAbrirFuera(tienda.abrirEnlace)
  return (
    <>
      <p>{tx.permiso.que}</p>
      <p><strong>{tx.permiso.donde}</strong></p>
      <p className="politica"><a href={POLITICA[idioma]} target="_blank" rel="noreferrer" onClick={(e) => { e.preventDefault(); abrir(POLITICA[idioma]) }}>{tx.permiso.politica}</a></p>
      {abierto && <Abierto {...abierto} />}
    </>
  )
}

/** Solo en la versión de la Microsoft Store: hasta aceptar no se ha guardado nada, ni siquiera el idioma. */
export function PedirPermiso(props: Props) {
  const [elegido, setElegido] = useState(false)
  if (elegido) return <Permiso {...props} />
  return <><Cabecera ahora={props.ahora} /><PrimerIdioma alElegir={(i) => { props.tienda.elegirIdioma(i); setElegido(true) }} /></>
}

export function Permiso({ tienda, trae, ahora }: Props) {
  const { ocupado, error, ejecutar } = useAccion()
  const titulo = useRef<HTMLHeadingElement>(null)
  // En el título y no en «Aceptar»: así un Intro de más no acepta por nadie.
  useEffect(() => titulo.current?.focus({ preventScroll: true }), [])
  return (
    <>
      <Cabecera ahora={ahora} conTexto />
      <main className="contenido bienvenida permiso">
        <h1 ref={titulo} tabIndex={-1}>{tx.permiso.titulo}</h1>
        <TextoPermiso tienda={tienda} />
        {trae && <p>{tx.permiso.trae}</p>}
        <div className="idiomas">
          <button className="boton boton-principal" disabled={ocupado} onClick={() => void ejecutar(() => tienda.hacer((d) => d.aceptar()))}>{tx.permiso.aceptar}</button>
          <button className="boton" disabled={ocupado} onClick={() => void ejecutar(() => tienda.lugar.salir())}>{tx.permiso.salir}</button>
        </div>
        {error && <p role="alert" className="error">{error}</p>}
        <p className="suave">{tx.permiso.masDespues}</p>
      </main>
    </>
  )
}

const Cabecera = ({ ahora, conTexto = false }: { ahora: Date; conTexto?: boolean }) => <header className={`cabecera cabecera-bienvenida${conTexto ? ' cabecera-permiso' : ''}`}><Paisaje escena={malaga} ahora={ahora} tiempo="despejado" lugar={MALAGA} /></header>
