import { useApp } from '../../estado/contexto'
import { CLAVE_BIENVENIDA, HECHA, tocaAviso } from '../bienvenida'

/** Sale en Hoy después de la bienvenida. Al cerrarlo no vuelve. */
export function PrimerosPasos() {
  const { tienda, habitos, tarjetas, ajustes } = useApp()
  if (!tocaAviso(ajustes)) return null
  const hayNumeros = tarjetas.length > 0 || habitos.some((h) => h.tipo === 'contador' || h.tipo === 'cantidad')
  return (
    <section className="franja" aria-label="Primeros pasos">
      <p>
        <strong>{habitos.length ? 'Cuando cumplas un hábito, pulsa sobre él para marcarlo.' : 'Crea tu primer hábito. Cuando lo cumplas, pulsa sobre él para marcarlo.'}</strong>
        {hayNumeros && <span>Los que llevan un número se cambian con los botones + y −.</span>}
        <span>El menú está arriba a la izquierda, en el botón de la llama.</span>
      </p>
      <button className="boton" onClick={() => tienda.ajustar(CLAVE_BIENVENIDA, HECHA)}>Entendido</button>
    </section>
  )
}
