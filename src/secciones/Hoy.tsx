import { useSyncExternalStore } from 'react'
import { SeTePaso } from '../calendario/interfaz/SeTePaso'
import { BloqueDelante, hayPorDelante } from '../calendario/interfaz/BloqueDelante'
import { Cifras } from '../componentes/Cifras'
import { BloqueDinero } from '../dinero/interfaz/BloqueDinero'
import { useApp } from '../estado/contexto'
import { BloqueHabitos } from '../habitos/interfaz/BloqueHabitos'
import { claveBloque, visible, type IdBloque } from '../hoy/bloques'
import { BloqueAnimo } from '../hoy/interfaz/BloqueAnimo'
import { BloqueAno } from '../hoy/interfaz/BloqueAno'
import { BloquePendientes } from '../hoy/interfaz/BloquePendientes'
import { BloqueRueda } from '../hoy/interfaz/BloqueRueda'
import { BloqueTarjetas } from '../hoy/interfaz/BloqueTarjetas'
import { Icono } from '../navegacion/Icono'
import { BloqueObjetivos } from '../objetivos/interfaz/BloqueObjetivos'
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
        {listo && <Bloques dia={dia} ahora={HORA.format(ahora)} alIr={alIr} />}
      </main>
    </>
  )
}

function Bloques({ dia, ahora, alIr }: { dia: Fecha; ahora: string; alIr: (dia: Fecha) => void }) {
  const { ajustes, habitos, eventos, movimientos, limites, objetivos, hoy, abrir } = useApp()
  const se = (id: IdBloque) => visible(ajustes, claveBloque(id))
  // Lo que aún no tiene nada no lleva título ni hueco: se junta todo en una línea para empezar.
  const delante = dia !== hoy || hayPorDelante(eventos, hoy, ahora)
  const dinero = movimientos.length > 0 || limites.length > 0
  const metas = objetivos.some((o) => !o.archivado)
  const vacios = [
    ...(se('delante') && !delante ? [['Evento', () => abrir({ cual: 'evento', rapido: dia })] as const] : []),
    ...(se('dinero') && !dinero ? [['Gasto o ingreso', () => abrir({ cual: 'movimiento', dia })] as const] : []),
    ...(se('objetivos') && !metas ? [['Objetivo', () => abrir({ cual: 'objetivo' })] as const] : []),
  ]
  return (
    <>
      {dia === hoy && <SeTePaso ahora={ahora} />}
      {se('habitos') && <BloqueHabitos dia={dia} />}
      {se('animo') && <BloqueAnimo dia={dia} />}
      {se('tarjetas') && <BloqueTarjetas dia={dia} />}
      {((se('delante') && delante) || (se('dinero') && dinero)) && (
        <div className="pareja">
          {se('delante') && delante && <BloqueDelante dia={dia} ahora={ahora} />}
          {se('dinero') && dinero && <BloqueDinero dia={dia} />}
        </div>
      )}
      {se('pendientes') && <BloquePendientes />}
      {se('objetivos') && metas && <BloqueObjetivos />}
      {vacios.length > 0 && (
        <p className="bloque empezar suave">
          {vacios.length === 3 ? 'También puedes añadir' : 'Añadir'}
          {vacios.map(([nombre, alPulsar]) => <button key={nombre} className="boton boton-suave" onClick={alPulsar}><Icono id="mas" />{nombre}</button>)}
        </p>
      )}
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
