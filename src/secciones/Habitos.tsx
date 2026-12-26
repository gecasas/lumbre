import { memo, useMemo, useState, useSyncExternalStore, type CSSProperties } from 'react'
import { BotonMantener } from '../componentes/BotonMantener'
import { Casilla } from '../componentes/Casilla'
import { MANTENER } from '../componentes/mantener'
import { useApp, type Contexto, type Dialogo } from '../estado/contexto'
import type { Tienda } from '../estado/tienda'
import { Fuego } from '../fuego/Fuego'
import { verHabito } from '../habitos/ayer'
import { mostrar } from '../habitos/cantidades'
import { cambiarConfig, configVigente } from '../habitos/cambios'
import { colorCss } from '../habitos/colores'
import { SinHabitos } from '../habitos/interfaz/BloqueHabitos'
import { RachaConFuego } from '../habitos/interfaz/RachaConFuego'
import { evaluarRango, NIVELES_FUEGO, sePuedeMarcar, type Situacion } from '../habitos/racha'
import { TODOS_LOS_DIAS, UNO, type Habito, type Pausa } from '../habitos/tipos'
import { Icono } from '../navegacion/Icono'
import { aNumero, diaSemana, sumarDias, type Fecha } from '../reloj/fechas'
import { diaYMesCorto, DIAS, fechaLarga, INICIALES, plural } from '../reloj/textos'

const lunesDe = (f: Fecha): Fecha => sumarDias(f, -diaSemana(aNumero(f)))

/** Con la ventana ancha caben dos semanas. */
const ANCHA = matchMedia('(min-width: 1500px)')
const alEnsanchar = (f: () => void) => {
  ANCHA.addEventListener('change', f)
  return () => ANCHA.removeEventListener('change', f)
}

/** «Lunes a viernes, margen de 2 días», «8 vasos, todos los días»… */
function resumen(h: Habito, hoy: Fecha): string {
  const c = configVigente(h, hoy)
  if (h.tipo === 'dejar') return 'Dejar algo'
  const elegidos = INICIALES.filter((_, i) => (c.dias >> i) & 1)
  const dias = c.dias === TODOS_LOS_DIAS ? 'todos los días' : c.dias === 0b11111 ? 'de lunes a viernes' : elegidos.length === 1 ? `cada ${DIAS[INICIALES.indexOf(elegidos[0]!)]}` : elegidos.join(' ')
  const partes = [dias]
  if (h.tipo !== 'si_no') partes.unshift(`${mostrar(c.meta)} ${h.unidad}`.trim())
  if (c.margen) partes.push(`margen de ${plural(c.margen, 'día', 'días')}`)
  const texto = partes.join(', ')
  return texto[0]!.toUpperCase() + texto.slice(1)
}

export function Habitos() {
  const { tienda, habitos, pausas, hoy, abrir, avisar } = useApp()
  const [semanas, setSemanas] = useState(0)
  const cuantas = useSyncExternalStore(alEnsanchar, () => (ANCHA.matches ? 2 : 1))
  const lunes = sumarDias(lunesDe(hoy), (semanas + 1 - cuantas) * 7)
  const dias = Array.from({ length: cuantas * 7 }, (_, i) => sumarDias(lunes, i))
  const activos = habitos.filter((h) => h.configs.at(-1)!.activo)
  const archivados = habitos.filter((h) => !h.configs.at(-1)!.activo)
  return (
    <main className="contenido contenido-seccion">
      <header className="bloque-titulo">
        <h1>Hábitos</h1>
        <span className="bloque-acciones">
          <button className="boton boton-suave" onClick={() => abrir({ cual: 'pausas' })}><Icono id="pausa" />Pausas</button>
          <button className="boton boton-suave" onClick={() => abrir({ cual: 'plantilla' })}><Icono id="habitos" />Añadir desde plantilla</button>
          <button className="boton boton-principal" onClick={() => abrir({ cual: 'habito' })}><Icono id="mas" />Nuevo hábito</button>
        </span>
      </header>
      {activos.length > 0 ? (
        <table className="semana">
          <thead>
            <tr>
              <th className="semana-nav">
                <button className="boton-icono" aria-label="Semana anterior" onClick={() => setSemanas(semanas - 1)}><Icono id="izquierda" /></button>
                <button className="boton-icono" aria-label="Semana siguiente" onClick={() => setSemanas(semanas + 1)}><Icono id="derecha" /></button>
                {semanas === 0 ? (cuantas === 1 ? 'Esta semana' : 'Esta semana y la anterior') : `${diaYMesCorto(dias[0]!)} – ${diaYMesCorto(dias.at(-1)!)}`}
              </th>
              {dias.map((d, i) => (
                <th key={d} scope="col" className={d === hoy ? 'es-hoy' : undefined}>
                  <span>{INICIALES[i % 7]}</span>
                  {Number(d.slice(8))}
                </th>
              ))}
              <th>Racha</th>
              <th>Mejor</th>
              <th><span className="oculto">Editar</span></th>
            </tr>
          </thead>
          <tbody>
            {activos.map((h) => <FilaSemana key={h.id} habito={h} pausas={pausas} desde={dias[0]!} hasta={dias.at(-1)!} hoy={hoy} tienda={tienda} abrir={abrir} avisar={avisar} />)}
          </tbody>
        </table>
      ) : (
        <SinHabitos />
      )}

      <h2 className="subtitulo">Cómo crece el fuego</h2>
      <ul className="niveles">
        {NIVELES_FUEGO.map((dias, i) => (
          <li key={dias}>
            <Fuego nivel={i + 1} modo="encendido" fase={i} />
            {plural(dias, 'día', 'días')}
          </li>
        ))}
      </ul>

      {archivados.length > 0 && (
        <>
          <h2 className="subtitulo">Archivados</h2>
          <ul className="lista">
            {archivados.map((h) => (
              <li key={h.id}>
                <span>{h.nombre}</span>
                <button className="boton boton-suave" onClick={() => void tienda.hacer((d) => d.editarHabito(h.id, { config: cambiarConfig(h, { activo: true }, hoy)! }))}>Recuperar</button>
                <button className="boton boton-suave" onClick={() => abrir({ cual: 'habito', id: h.id })}>Editar</button>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  )
}

interface PropsFila {
  habito: Habito
  pausas: readonly Pausa[]
  desde: Fecha
  hasta: Fecha
  hoy: Fecha
  tienda: Tienda
  abrir: (d: Dialogo) => void
  avisar: Contexto['avisar']
}

const FilaSemana = memo(function FilaSemana({ habito: h, pausas, desde, hasta, hoy, tienda, abrir, avisar }: PropsFila) {
  const dias = useMemo(() => evaluarRango(h, pausas, desde, hasta, hoy), [h, pausas, desde, hasta, hoy])
  const { situacion, fuego } = useMemo(() => verHabito(h, pausas, hoy, hoy), [h, pausas, hoy])
  return (
    <tr style={{ '--color': colorCss(h.color) } as CSSProperties}>
      <th scope="row">
        <span className="fila-nombre">{h.nombre}</span>
        <span className="fila-nota">{fuego.pendienteDeAyer ? 'Pendiente de ayer' : resumen(h, hoy)}</span>
      </th>
      {dias.map((s) => <td key={s.dia}><Celda habito={h} s={s} hoy={hoy} tienda={tienda} abrir={abrir} avisar={avisar} /></td>)}
      <td><RachaConFuego fuego={fuego} habito={h} pausas={pausas} dia={hoy} hoy={hoy} tienda={tienda} /></td>
      <td className="mejor">{situacion.mejor}</td>
      <td>
        <button className="boton-icono" aria-label={`Editar ${h.nombre}`} onClick={() => abrir({ cual: 'habito', id: h.id })}><Icono id="editar" /></button>
      </td>
    </tr>
  )
})

const ESTADO: Record<Situacion['estado'], string> = {
  sin_empezar: 'aún no había empezado', archivado: 'archivado', pausa: 'en pausa', futuro: 'aún no ha llegado',
  hecho: 'hecho', pendiente: 'sin marcar', fallo: 'sin hacer', libre: 'no toca',
}

function Celda({ habito: h, s, hoy, tienda, abrir, avisar }: { habito: Habito; s: Situacion; hoy: Fecha } & Pick<PropsFila, 'tienda' | 'abrir' | 'avisar'>) {
  const valor = h.registros.get(s.dia) ?? 0
  const contable = h.tipo === 'contador' || h.tipo === 'cantidad'
  const lleno = Math.min(1, valor / configVigente(h, s.dia).meta)
  const recaida = h.tipo === 'dejar' && s.estado === 'fallo'
  const comun = {
    className: 'celda', 'data-estado': s.estado, 'data-hoy': s.dia === hoy, disabled: !sePuedeMarcar(s, h.tipo),
    'aria-label': `${h.nombre}, ${fechaLarga(s.dia)}: ${recaida ? 'recaída' : ESTADO[s.estado]}${s.enPausa && s.estado === 'hecho' ? ', en pausa' : ''}`,
  }
  const casilla = <Casilla chica hecho={s.estado === 'hecho'} caido={recaida} pausa={s.estado === 'pausa'} {...(contable && { lleno })} />
  const quitar = () => tienda.marcar(h.id, s.dia, 0)
  if (h.tipo === 'dejar')
    return (
      <BotonMantener
        {...comun} tono="caida" dura={valor ? null : MANTENER.caida} alPulsar={quitar}
        alLlenar={() => {
          tienda.marcar(h.id, s.dia, UNO)
          avisar({ texto: `${h.nombre}: apuntado el ${diaYMesCorto(s.dia)}.`, deshacer: quitar })
        }}
      >
        {casilla}
      </BotonMantener>
    )
  return <button {...comun} onClick={() => (contable ? abrir({ cual: 'valor', id: h.id, dia: s.dia }) : tienda.marcar(h.id, s.dia, valor ? 0 : UNO))}>{casilla}</button>
}
