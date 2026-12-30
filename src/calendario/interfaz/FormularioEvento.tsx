import { useState, type CSSProperties } from 'react'
import { Dialogo } from '../../componentes/Dialogo'
import { Opciones } from '../../componentes/Opciones'
import { useAccion } from '../../componentes/useAccion'
import { nombresDe } from '../../fechas/especiales'
import { useEspeciales } from '../../fechas/useEspeciales'
import { useApp } from '../../estado/contexto'
import type { Fecha } from '../../reloj/fechas'
import { cuandoEnFrase, fechaLarga } from '../../reloj/textos'
import { cambiarHoras, DURACION, eventoDeLinea, fin, leerHora, minutosEntre, problemaEvento } from '../agenda'
import type { Evento, EventoNuevo } from '../tipos'
import { claseDe, CLASES, Marca } from './clases'
import { tx } from '../../idioma'

/** Guarda uno nuevo o cambia uno que ya estaba, con la forma de deshacerlo. */
function useGuardarEvento() {
  const { tienda, avisar, hoy } = useApp()
  return async (e: EventoNuevo, antes?: Evento) => {
    const id = await tienda.hacer((d) => d.guardarEvento({ ...e, id: antes?.id ?? null }))
    avisar({
      texto: `${antes ? tx.comun.guardado : tx.comun.anadido}: ${e.titulo}, ${cuandoEnFrase(e.fecha, e.hora, hoy)}.`,
      deshacer: () => tienda.hacer<unknown>((d) => (antes ? d.guardarEvento(antes) : d.borrarEvento(id))),
    })
  }
}

interface Props {
  evento?: Evento
  nuevo?: EventoNuevo
  /** Empezar por el texto rápido. El día es el que vale si no se escribe otro. */
  rapido?: Fecha
  alCerrar: () => void
}

export function FormularioEvento({ evento, nuevo, rapido, alCerrar }: Props) {
  const [inicial, setInicial] = useState(evento ?? nuevo ?? null)
  if (rapido && !inicial) return <TextoRapido dia={rapido} alDetallar={setInicial} alCerrar={alCerrar} />
  return <Completo inicial={inicial!} {...(evento && { evento })} alCerrar={alCerrar} />
}

function TextoRapido({ dia, alDetallar, alCerrar }: { dia: Fecha; alDetallar: (e: EventoNuevo) => void; alCerrar: () => void }) {
  const { hoy } = useApp()
  const guardar = useGuardarEvento()
  const [texto, setTexto] = useState('')
  const { ocupado, error, ejecutar } = useAccion()
  const leido = eventoDeLinea(texto, hoy, dia)
  const vale = texto.trim() !== ''
  return (
    <Dialogo titulo={tx.calendario.nuevo} alCerrar={alCerrar}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (vale) void ejecutar(async () => { await guardar(leido); alCerrar() })
        }}
      >
        <label className="campo">
          {tx.calendario.escribelo}
          <input value={texto} maxLength={300} placeholder={tx.calendario.ejemplo} onChange={(e) => setTexto(e.target.value)} />
        </label>
        <p className="lectura" aria-live="polite" style={{ '--color': `var(--h-${claseDe(leido.clase).color})` } as CSSProperties}>
          {vale ? <><Marca clase={leido.clase} /><strong>{leido.titulo}</strong><span>{fechaLarga(leido.fecha)}{leido.hora ? tx.calendario.deA(leido.hora, fin(leido).hora!) : tx.calendario.yTodoElDia}</span></>
          : <span className="suave">{dia === hoy ? tx.calendario.siNoDiaHoy : tx.calendario.siNoDia(fechaLarga(dia))}</span>}
        </p>
        {error && <p role="alert" className="error">{error}</p>}
        <footer className="dialogo-pie">
          <button className="boton boton-principal" disabled={!vale || ocupado}>{tx.comun.anadir}</button>
          <button type="button" className="boton" onClick={() => alDetallar(leido)}>{tx.calendario.masOpciones}</button>
        </footer>
      </form>
    </Dialogo>
  )
}

function Completo({ inicial, evento, alCerrar }: { inicial: EventoNuevo; evento?: Evento; alCerrar: () => void }) {
  const { tienda, avisar } = useApp()
  const guardar = useGuardarEvento()
  const [titulo, setTitulo] = useState(inicial.titulo)
  const [clase, setClase] = useState(inicial.clase)
  const [fecha, setFecha] = useState(inicial.fecha)
  const fechas = nombresDe(useEspeciales(fecha, fecha).get(fecha))
  const [conHora, setConHora] = useState(inicial.hora !== null)
  const [horas, setHoras] = useState({ desde: inicial.hora ?? '10:00', hasta: fin(inicial).hora ?? '11:00', minutos: inicial.minutos ?? DURACION })
  const [nota, setNota] = useState(inicial.nota)
  const { ocupado, error, ejecutar } = useAccion()

  const [de, a] = [leerHora(horas.desde), leerHora(horas.hasta)]
  const datos: EventoNuevo = { titulo: titulo.trim(), clase, fecha, hora: conHora ? de : null, minutos: conHora && de && a ? minutosEntre(de, a) : null, nota: nota.trim(), tarea: inicial.tarea }
  const problema = conHora && !de ? tx.calendario.problema.empieza : conHora && !a ? tx.calendario.problema.acaba : problemaEvento(datos)
  const otroDia = !problema && datos.hora !== null && fin(datos).fecha !== fecha

  return (
    <Dialogo titulo={evento ? tx.calendario.editar : tx.calendario.nuevo} alCerrar={alCerrar}>
      <form
        className="formulario"
        onSubmit={(e) => {
          e.preventDefault()
          if (!problema) void ejecutar(async () => { await guardar(datos, evento); alCerrar() })
        }}
      >
        <label className="campo campo-ancho">{tx.calendario.titulo}<input value={titulo} maxLength={300} onChange={(e) => setTitulo(e.target.value)} /></label>
        <div className="campo campo-ancho">
          {tx.calendario.queEs}
          <Opciones
            nombre="clase" etiqueta={tx.calendario.queEs} valor={clase} alCambiar={setClase}
            opciones={CLASES.map((c) => [c.id, <span key={c.id} className="con-marca" style={{ '--color': `var(--h-${c.color})` } as CSSProperties}><Marca clase={c.id} />{tx.calendario.clases[c.id]}</span>] as const)}
          />
        </div>
        <label className="campo">{tx.comun.dia}<input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} /></label>
        <div className="campo horas">
          <label className="campo">{tx.comun.desde}<input value={conHora ? horas.desde : ''} disabled={!conHora} maxLength={6} inputMode="numeric" onChange={(e) => setHoras(cambiarHoras(horas, 'desde', e.target.value))} onBlur={() => de && setHoras({ ...horas, desde: de })} /></label>
          <label className="campo">{tx.comun.hasta}<input value={conHora ? horas.hasta : ''} disabled={!conHora} maxLength={6} inputMode="numeric" onChange={(e) => setHoras(cambiarHoras(horas, 'hasta', e.target.value))} onBlur={() => a && setHoras({ ...horas, hasta: a })} /></label>
        </div>
        {fechas.length > 0 && <p className="suave campo-ancho">{tx.calendario.eseDia} {fechas.join('. ')}.</p>}
        <label className="casilla-texto campo-ancho">
          <input type="checkbox" checked={!conHora} onChange={(e) => setConHora(!e.target.checked)} />
          <span>{tx.calendario.todoElDia}</span>
        </label>
        {otroDia && <p className="suave campo-ancho">{tx.calendario.otroDia}</p>}
        <label className="campo campo-ancho">{tx.comun.nota}<input value={nota} maxLength={1000} onChange={(e) => setNota(e.target.value)} /></label>
        {(error ?? (titulo ? problema : null)) && <p role="alert" className="error campo-ancho">{error ?? problema}</p>}
        <footer className="dialogo-pie campo-ancho">
          <button className="boton boton-principal" disabled={ocupado || problema !== null}>{evento ? tx.comun.guardar : tx.comun.anadir}</button>
          <button type="button" className="boton" onClick={alCerrar}>{tx.comun.cancelar}</button>
          {evento && (
            <span className="dialogo-aparte">
              <button
                type="button" className="boton boton-suave" disabled={ocupado}
                onClick={() => void ejecutar(async () => {
                  await tienda.hacer((d) => d.borrarEvento(evento.id))
                  avisar({ texto: tx.comun.borrado(evento.titulo), deshacer: () => tienda.hacer((d) => d.guardarEvento({ ...evento, id: null })) })
                  alCerrar()
                })}
              >
                {tx.comun.borrar}
              </button>
            </span>
          )}
        </footer>
      </form>
    </Dialogo>
  )
}
