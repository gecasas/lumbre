import { lazy, Suspense, useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { SeTePaso } from '../calendario/interfaz/SeTePaso'
import { BloqueDelante, useHayPorDelante } from '../calendario/interfaz/BloqueDelante'
import { Cifras } from '../componentes/Cifras'
import { BloqueDinero } from '../dinero/interfaz/BloqueDinero'
import { useApp } from '../estado/contexto'
import { BloqueHabitos } from '../habitos/interfaz/BloqueHabitos'
import { nombresDe } from '../fechas/especiales'
import { useEspeciales } from '../fechas/useEspeciales'
import { enumerar, recaidasEl } from '../hoy/ano'
import { claveBloque, visible, type IdBloque } from '../hoy/bloques'
import { BloqueAnimo } from '../hoy/interfaz/BloqueAnimo'
import { BloqueAno } from '../hoy/interfaz/BloqueAno'
import { BloquePendientes } from '../hoy/interfaz/BloquePendientes'
import { BloqueRueda } from '../hoy/interfaz/BloqueRueda'
import { BloqueTarjetas } from '../hoy/interfaz/BloqueTarjetas'
import { LineaDelDia } from '../listas/interfaz/DelDia'
import { Icono } from '../navegacion/Icono'
import { BloqueObjetivos } from '../objetivos/interfaz/BloqueObjetivos'
import { alturaSol } from '../paisaje/astros'
import { alForzar, hayForzado, horaDelDibujo, leerForzado } from '../paisaje/forzado'
import { malaga } from '../paisaje/malaga'
import { Paisaje } from '../paisaje/Paisaje'
import { useSorpresas } from '../paisaje/useSorpresas'
import { sumarDias, type Fecha } from '../reloj/fechas'
import { alSimular, leerSimulacion } from '../reloj/simulacion'
import { fechaLarga, relativo } from '../reloj/textos'
import { Fuente } from '../tiempo/Fuente'
import { cieloDe, cieloSabido, temperatura } from '../tiempo/parte'
import { TiempoLetrero } from '../tiempo/TiempoLetrero'
import { useCiudad } from '../tiempo/useCiudad'
import { useTiempo } from '../tiempo/useTiempo'
import { useTramos } from '../tiempo/useTramos'
import { Tour } from '../tour/Tour'
import { tx } from '../idioma'

const PanelSecreto = lazy(() => import('../paisaje/PanelSecreto'))

const HORA = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' })

interface Props {
  ahora: Date
  hoy: Fecha
  dia: Fecha
  /** Falso mientras se leen los datos: el paisaje no espera por ellos. */
  listo: boolean
  alIr: (dia: Fecha) => void
  tour: boolean
  alAcabarTour: () => void
}

export function Hoy({ ahora, hoy, dia, listo, alIr, tour, alAcabarTour }: Props) {
  const simulado = useSyncExternalStore(alSimular, leerSimulacion)
  const forzado = useSyncExternalStore(alForzar, leerForzado)
  const ciudad = useCiudad()
  const { parte, fallo } = useTiempo(listo)
  const cielo = simulado.tiempo ?? cieloDe(parte, ahora)
  const actuaciones = useSorpresas(listo, cielo, ciudad)
  const enElDibujo = horaDelDibujo(ahora, forzado)
  const noche = alturaSol(enElDibujo, ciudad) < -0.8
  // Sin saber qué tiempo hace no se dice ninguno, aunque el dibujo necesite un cielo.
  const sabido = forzado.tiempo ?? simulado.tiempo ?? cieloSabido(parte, ahora)
  const medidos = parte && temperatura(parte, ahora, ciudad)
  const grados = forzado.grados === null ? medidos : { grados: forzado.grados, deNoche: noche }
  const tramos = useTramos(listo, ciudad)
  const [secreto, setSecreto] = useState(false)
  const alternar = useCallback(() => {
    setSecreto((s) => !s)
    // El último paso del tour es abrirlo: ya no hay nada más que enseñar.
    alAcabarTour()
  }, [alAcabarTour])
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (!e.ctrlKey || !e.shiftKey || e.altKey || e.key.toLowerCase() !== 'f' || document.querySelector('dialog[open]:not(.tour)')) return
      e.preventDefault()
      alternar()
    }
    addEventListener('keydown', tecla)
    return () => removeEventListener('keydown', tecla)
  }, [alternar])
  return (
    <>
      <header className="cabecera">
        <Paisaje escena={malaga} ahora={enElDibujo} tiempo={forzado.tiempo ?? cielo} lugar={ciudad} epoca={forzado.epoca} deprisa={hayForzado(forzado)} actuaciones={actuaciones} alSecreto={alternar} />
        {listo && <Fuente ciudad={ciudad.nombre} parte={parte} fallo={fallo} ahora={ahora} />}
        <div className="letrero">
          <div className="letrero-dia">
            <h1 className={dia === hoy ? 'marca-hoy' : 'marca-hoy marca-otro'}>{relativo(dia, hoy)}</h1>
            <span className="flechas">
              <button aria-label={tx.hoy.diaAnterior} onClick={() => alIr(sumarDias(dia, -1))}><Icono id="izquierda" /></button>
              <button aria-label={tx.hoy.diaSiguiente} onClick={() => alIr(sumarDias(dia, 1))}><Icono id="derecha" /></button>
            </span>
            <span className="fecha">{fechaLarga(dia)}</span>
          </div>
          <div className="letrero-hora">
            <time className="hora"><Cifras texto={HORA.format(ahora)} escala={6} /></time>
            {/* Es el de ahora: en otro día no pinta nada. */}
            {sabido && dia === hoy && <TiempoLetrero tiempo={sabido} noche={noche} grados={grados} tramos={tramos} ciudad={ciudad.nombre} />}
          </div>
        </div>
      </header>
      {secreto && <Suspense><PanelSecreto ahora={ahora} alCerrar={alternar} /></Suspense>}
      <main className="contenido">
        {dia !== hoy && <OtroDia dia={dia} hoy={hoy} alVolver={() => alIr(hoy)} />}
        {dia !== hoy && <LineaDelDia dia={dia} />}
        {listo && <Bloques dia={dia} ahora={HORA.format(ahora)} alIr={alIr} />}
      </main>
      {tour && listo && <Tour alAcabar={alAcabarTour} />}
    </>
  )
}

function OtroDia({ dia, hoy, alVolver }: { dia: Fecha; hoy: Fecha; alVolver: () => void }) {
  const { habitos, pausas } = useApp()
  const recaidas = useMemo(() => recaidasEl(habitos, pausas, dia, hoy), [habitos, pausas, dia, hoy])
  const fechas = nombresDe(useEspeciales(dia, dia).get(dia))
  return (
    <p className="otro-dia">
      <span>
        {dia < hoy ? tx.hoy.diaPasado : tx.hoy.diaFuturo}
        {fechas.length > 0 && <strong> {fechas.join('. ')}.</strong>}
        {recaidas.length > 0 && <strong> {tx.hoy.recaiste(enumerar(recaidas, 8))}</strong>}
      </span>
      <button className="boton" onClick={alVolver}>{tx.hoy.volver}</button>
    </p>
  )
}

function Bloques({ dia, ahora, alIr }: { dia: Fecha; ahora: string; alIr: (dia: Fecha) => void }) {
  const { ajustes, habitos, movimientos, limites, objetivos, hoy, abrir } = useApp()
  const se = (id: IdBloque) => visible(ajustes, claveBloque(id))
  // Lo que aún no tiene nada no lleva título ni hueco: se junta todo en una línea para empezar.
  const hayDelante = useHayPorDelante(ahora)
  const delante = dia !== hoy || hayDelante
  const dinero = movimientos.length > 0 || limites.length > 0
  const metas = objetivos.some((o) => !o.archivado)
  const vacios = [
    ...(se('delante') && !delante ? [[tx.calendario.clases.evento, () => abrir({ cual: 'evento', rapido: dia })] as const] : []),
    ...(se('dinero') && !dinero ? [[tx.dinero.gastoOIngreso, () => abrir({ cual: 'movimiento', dia })] as const] : []),
    ...(se('objetivos') && !metas ? [[tx.objetivos.objetivo, () => abrir({ cual: 'objetivo' })] as const] : []),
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
          {vacios.length === 3 ? tx.hoy.tambien : tx.comun.anadir}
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
