import { useSyncExternalStore } from 'react'
import { Cifras } from '../componentes/Cifras'
import { useApp } from '../estado/contexto'
import { BloqueHabitos } from '../habitos/interfaz/BloqueHabitos'
import { claveBloque, visible, type IdBloque } from '../hoy/bloques'
import { BloqueAnimo } from '../hoy/interfaz/BloqueAnimo'
import { BloqueAno } from '../hoy/interfaz/BloqueAno'
import { BloquePendientes } from '../hoy/interfaz/BloquePendientes'
import { BloqueRueda } from '../hoy/interfaz/BloqueRueda'
import { BloqueTarjetas } from '../hoy/interfaz/BloqueTarjetas'
import { Icono } from '../navegacion/Icono'
import { malaga } from '../paisaje/malaga'
import { Paisaje } from '../paisaje/Paisaje'
import { sumarDias, type Fecha } from '../reloj/fechas'
import { alSimular, leerSimulacion } from '../reloj/simulacion'
import { fechaLarga, relativo } from '../reloj/textos'

const HORA = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' })

interface Props {
  ahora: Date
  hoy: Fecha
  dia: Fecha
  /** Falso mientras se leen los datos: el paisaje no espera por ellos. */
  listo: boolean
  alIr: (dia: Fecha) => void
}

export function Hoy({ ahora, hoy, dia, listo, alIr }: Props) {
  const { tiempo } = useSyncExternalStore(alSimular, leerSimulacion)
  return (
    <>
      <header className="cabecera">
        <Paisaje escena={malaga} ahora={ahora} tiempo={tiempo ?? 'despejado'} />
        <div className="letrero">
          <div className="letrero-dia">
            <h1 className={dia === hoy ? 'marca-hoy' : 'marca-hoy marca-otro'}>{relativo(dia, hoy)}</h1>
            <span className="flechas">
              <button aria-label="Día anterior" onClick={() => alIr(sumarDias(dia, -1))}><Icono id="izquierda" /></button>
              <button aria-label="Día siguiente" onClick={() => alIr(sumarDias(dia, 1))}><Icono id="derecha" /></button>
            </span>
            <span className="fecha">{fechaLarga(dia)}</span>
          </div>
          <time className="hora">
            <Cifras texto={HORA.format(ahora)} escala={6} />
          </time>
        </div>
      </header>
      <main className="contenido">
        {dia !== hoy && (
          <p className="otro-dia">
            {dia < hoy ? 'Estás viendo un día pasado. Puedes corregirlo.' : 'Estás viendo un día que aún no ha llegado.'}
            <button className="boton" onClick={() => alIr(hoy)}>Volver a hoy</button>
          </p>
        )}
        {listo && <Bloques dia={dia} alIr={alIr} />}
      </main>
    </>
  )
}

function Bloques({ dia, alIr }: { dia: Fecha; alIr: (dia: Fecha) => void }) {
  const { ajustes, habitos } = useApp()
  const se = (id: IdBloque) => visible(ajustes, claveBloque(id))
  return (
    <>
      {se('habitos') && <BloqueHabitos dia={dia} />}
      {se('animo') && <BloqueAnimo dia={dia} />}
      {se('tarjetas') && <BloqueTarjetas dia={dia} />}
      {se('pendientes') && <BloquePendientes />}
      {/* Sin hábitos no hay nada que comparar ni que pintar. */}
      {se('rueda') && habitos.length > 0 && <BloqueRueda />}
      {se('ano') && habitos.length > 0 && (
        <BloqueAno
          dia={dia}
          alIr={(d) => {
            alIr(d)
            scrollTo(0, 0)
          }}
        />
      )}
    </>
  )
}
