import { useSyncExternalStore } from 'react'
import { Cifras } from '../componentes/Cifras'
import { malaga } from '../paisaje/malaga'
import { Paisaje } from '../paisaje/Paisaje'
import { alSimular, leerSimulacion } from '../reloj/simulacion'
import { useAhora } from '../reloj/useAhora'

const FECHA = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })
const HORA = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' })

export function Hoy() {
  const ahora = useAhora()
  const { tiempo } = useSyncExternalStore(alSimular, leerSimulacion)
  return (
    <>
      <header className="cabecera">
        <Paisaje escena={malaga} ahora={ahora} tiempo={tiempo ?? 'despejado'} />
        <div className="letrero">
          <h1>
            <span className="marca-hoy">Hoy</span>
            <span className="fecha">{FECHA.format(ahora)}</span>
          </h1>
          <time className="hora">
            <Cifras texto={HORA.format(ahora)} escala={6} />
          </time>
        </div>
      </header>
      <main className="contenido">
        <p className="vacio">Aquí irán tus hábitos y lo que registres cada día.</p>
      </main>
    </>
  )
}
