import { useApp } from '../../estado/contexto'
import { pideEnlace, textoFallo } from '../textos'
import { tx } from '../../idioma'

/** Lo que necesita que alguien haga algo. Un corte de internet no sale aquí: se dice al pie, y se arregla solo. */
export function useAvisosGoogle() {
  const { calendarios, google } = useApp()
  return calendarios.flatMap((c) => {
    const fallo = google.estados.get(c.id)?.fallo ?? null
    return c.visible && (pideEnlace(fallo) || fallo === 'llavero') ? [{ calendario: c, fallo: fallo! }] : []
  })
}

export function AvisoGoogle() {
  const { abrir, cartero, google } = useApp()
  const avisos = useAvisosGoogle()
  if (!avisos.length) return null
  return (
    <ul className="aviso-google">
      {avisos.map(({ calendario: c, fallo }) => (
        <li key={c.id}>
          <p><strong>{c.nombre}</strong> {tx.google.noSePuede} <span className="suave">{textoFallo(fallo)}</span></p>
          {fallo === 'llavero'
            ? <button className="boton" disabled={google.actualizando} onClick={() => void cartero.actualizar(true)}>{tx.google.reintentar}</button>
            : <button className="boton" onClick={() => abrir({ cual: 'conectar-google', id: c.id })}>{tx.google.ponerOtro}</button>}
        </li>
      ))}
    </ul>
  )
}
