import { useState, type CSSProperties } from 'react'
import { Dialogo } from '../../componentes/Dialogo'
import { Opciones } from '../../componentes/Opciones'
import { useAccion } from '../../componentes/useAccion'
import { useApp } from '../../estado/contexto'
import type { Fecha } from '../../reloj/fechas'
import { cuando, fechaLarga } from '../../reloj/textos'
import { DURACION, eventoDeLinea, fin, leerHora, minutosEntre, problemaEvento } from '../agenda'
import type { Evento, EventoNuevo } from '../tipos'
import { claseDe, CLASES, Marca } from './clases'

/** Guarda uno nuevo o cambia uno que ya estaba, con la forma de deshacerlo. */
function useGuardarEvento() {
  const { tienda, avisar, hoy } = useApp()
  return async (e: EventoNuevo, antes?: Evento) => {
    const id = await tienda.hacer((d) => d.guardarEvento({ ...e, id: antes?.id ?? null }))
    avisar({
      texto: `${antes ? 'Guardado' : 'Añadido'}: ${e.titulo}, ${cuando(e.fecha, e.hora, hoy).toLowerCase()}.`,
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
    <Dialogo titulo="Nuevo evento" alCerrar={alCerrar}>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (vale) void ejecutar(async () => { await guardar(leido); alCerrar() })
        }}
      >
        <label className="campo">
          Escríbelo como te salga, con el día y la hora
          <input value={texto} maxLength={300} placeholder="Dentista jue 16:30" onChange={(e) => setTexto(e.target.value)} />
        </label>
        <p className="lectura" aria-live="polite" style={{ '--color': `var(--h-${claseDe(leido.clase).color})` } as CSSProperties}>
          {vale ? <><Marca clase={leido.clase} /><strong>{leido.titulo}</strong><span>{fechaLarga(leido.fecha)}{leido.hora ? `, de ${leido.hora} a ${fin(leido).hora}` : ', todo el día'}</span></>
          : <span className="suave">Si no pones día, será {dia === hoy ? 'hoy' : `el ${fechaLarga(dia)}`}.</span>}
        </p>
        {error && <p role="alert" className="error">{error}</p>}
        <footer className="dialogo-pie">
          <button className="boton boton-principal" disabled={!vale || ocupado}>Añadir</button>
          <button type="button" className="boton" onClick={() => alDetallar(leido)}>Más opciones</button>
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
  const [conHora, setConHora] = useState(inicial.hora !== null)
  const [desde, setDesde] = useState(inicial.hora ?? '10:00')
  const [hasta, setHasta] = useState(inicial.hora ? fin(inicial).hora! : '11:00')
  const [nota, setNota] = useState(inicial.nota)
  const { ocupado, error, ejecutar } = useAccion()

  const [de, a] = [leerHora(desde), leerHora(hasta)]
  const datos: EventoNuevo = { titulo: titulo.trim(), clase, fecha, hora: conHora ? de : null, minutos: conHora && de && a ? minutosEntre(de, a) : null, nota: nota.trim() }
  const problema = conHora && !de ? 'Escribe a qué hora empieza, como 16:30.' : conHora && !a ? 'Escribe a qué hora acaba, como 17:30.' : problemaEvento(datos)
  const otroDia = !problema && datos.hora !== null && fin(datos).fecha !== fecha

  /** Al cambiar el principio, el final lo sigue: dura lo mismo. */
  const cambiarDesde = (texto: string) => {
    const nueva = leerHora(texto)
    if (nueva && de && a) setHasta(fin({ fecha, hora: nueva, minutos: minutosEntre(de, a) }).hora!)
    else if (nueva && !a) setHasta(fin({ fecha, hora: nueva, minutos: DURACION }).hora!)
    setDesde(texto)
  }
  return (
    <Dialogo titulo={evento ? 'Editar evento' : 'Nuevo evento'} alCerrar={alCerrar}>
      <form
        className="formulario"
        onSubmit={(e) => {
          e.preventDefault()
          if (!problema) void ejecutar(async () => { await guardar(datos, evento); alCerrar() })
        }}
      >
        <label className="campo campo-ancho">Título<input value={titulo} maxLength={300} onChange={(e) => setTitulo(e.target.value)} /></label>
        <div className="campo campo-ancho">
          Qué es
          <Opciones
            nombre="clase" etiqueta="Qué es" valor={clase} alCambiar={setClase}
            opciones={CLASES.map((c) => [c.id, <span key={c.id} className="con-marca" style={{ '--color': `var(--h-${c.color})` } as CSSProperties}><Marca clase={c.id} />{c.nombre}</span>] as const)}
          />
        </div>
        <label className="campo">Día<input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} /></label>
        <div className="campo horas">
          <label className="campo">Desde<input value={conHora ? desde : ''} disabled={!conHora} maxLength={6} inputMode="numeric" onChange={(e) => cambiarDesde(e.target.value)} onBlur={() => de && setDesde(de)} /></label>
          <label className="campo">Hasta<input value={conHora ? hasta : ''} disabled={!conHora} maxLength={6} inputMode="numeric" onChange={(e) => setHasta(e.target.value)} onBlur={() => a && setHasta(a)} /></label>
        </div>
        <label className="casilla-texto campo-ancho">
          <input type="checkbox" checked={!conHora} onChange={(e) => setConHora(!e.target.checked)} />
          <span>Todo el día</span>
        </label>
        {otroDia && <p className="suave campo-ancho">Acaba al día siguiente.</p>}
        <label className="campo campo-ancho">Nota, si quieres<input value={nota} maxLength={1000} onChange={(e) => setNota(e.target.value)} /></label>
        {(error ?? (titulo ? problema : null)) && <p role="alert" className="error campo-ancho">{error ?? problema}</p>}
        <footer className="dialogo-pie campo-ancho">
          <button className="boton boton-principal" disabled={ocupado || problema !== null}>{evento ? 'Guardar' : 'Añadir'}</button>
          <button type="button" className="boton" onClick={alCerrar}>Cancelar</button>
          {evento && (
            <span className="dialogo-aparte">
              <button
                type="button" className="boton boton-suave" disabled={ocupado}
                onClick={() => void ejecutar(async () => {
                  await tienda.hacer((d) => d.borrarEvento(evento.id))
                  avisar({ texto: `Borrado: ${evento.titulo}.`, deshacer: () => tienda.hacer((d) => d.guardarEvento({ ...evento, id: null })) })
                  alCerrar()
                })}
              >
                Borrar
              </button>
            </span>
          )}
        </footer>
      </form>
    </Dialogo>
  )
}
