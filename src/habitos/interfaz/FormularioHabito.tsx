import { useState } from 'react'
import { Dialogo } from '../../componentes/Dialogo'
import { ElegirColor } from '../../componentes/ElegirColor'
import { Opciones } from '../../componentes/Opciones'
import { useAccion } from '../../componentes/useAccion'
import { useApp } from '../../estado/contexto'
import { DIAS, diaYMes, INICIALES, plural } from '../../reloj/textos'
import { leerCantidad, paraEditar } from '../cantidades'
import { cambiarConfig, inicioMaximo, rachaPrevia, type RachaPrevia } from '../cambios'
import { COLORES } from '../colores'
import { TODOS_LOS_DIAS, UNO, type Config, type Habito, type Margen, type TipoHabito } from '../tipos'

const TIPOS: readonly (readonly [TipoHabito, string, string])[] = [
  ['si_no', 'Sí o no', 'Se hace o no se hace'],
  ['contador', 'Contador', 'Vasos, veces…'],
  ['cantidad', 'Cantidad', 'Horas, páginas…'],
  ['dejar', 'Dejar algo', 'Suma cada día sin caer'],
]
/** Meta, paso y unidad con que empieza cada tipo. */
const INICIAL: Record<TipoHabito, readonly [string, string, string]> = {
  si_no: ['1', '1', ''],
  contador: ['8', '1', 'vasos'],
  cantidad: ['20', '5', 'páginas'],
  dejar: ['1', '1', ''],
}

const MARGEN: Record<Margen, string> = {
  0: 'Si fallas un día que toca, pierdes la racha.',
  1: 'Puedes fallar un día sin perder la racha.',
  2: 'Puedes fallar dos días seguidos sin perder la racha.',
}

function resumenPrevia({ registros, desde, hasta, racha, enPausa }: RachaPrevia): string {
  const n = registros.length
  const dias = n === 1 ? `Marca como hecho el ${diaYMes(registros[0]![0])}.` : `Marca como hechos los ${n} días que tocaban, del ${diaYMes(desde)} al ${diaYMes(hasta)}.`
  return `${dias} Empezarás con una racha de ${plural(racha, 'día', 'días')}.${enPausa ? ` No marca ${plural(enPausa, 'día', 'días')} en pausa.` : ''}`
}

interface Props {
  habito?: Habito
  /** Uno nuevo pedido desde las tarjetas: empieza como contador. */
  comoTarjeta?: boolean
  alCerrar: () => void
}

export function FormularioHabito({ habito, comoTarjeta = false, alCerrar }: Props) {
  const { tienda, habitos, pausas, hoy } = useApp()
  const ultima = habito?.configs.at(-1)
  const [tipo, setTipo] = useState<TipoHabito>(habito?.tipo ?? (comoTarjeta ? 'contador' : 'si_no'))
  const [nombre, setNombre] = useState(habito?.nombre ?? '')
  const [color, setColor] = useState<string>(habito?.color ?? COLORES.find((c) => !habitos.some((h) => h.color === c)) ?? COLORES[0])
  const [meta, setMeta] = useState(ultima ? paraEditar(ultima.meta) : INICIAL[tipo][0])
  const [paso, setPaso] = useState(habito ? paraEditar(habito.paso) : INICIAL[tipo][1])
  const [unidad, setUnidad] = useState(habito?.unidad ?? INICIAL[tipo][2])
  const [dias, setDias] = useState(ultima?.dias ?? TODOS_LOS_DIAS)
  const [margen, setMargen] = useState<Margen>(ultima?.margen ?? 0)
  const [inicio, setInicio] = useState(habito?.configs[0]!.desde ?? hoy)
  const [conPrevia, setConPrevia] = useState(false)
  const [enRueda, setEnRueda] = useState(habito?.enRueda ?? true)
  const [enTarjeta, setEnTarjeta] = useState(habito?.enTarjeta ?? true)
  const [borrando, setBorrando] = useState(false)
  const { ocupado, error, ejecutar } = useAccion()

  const contable = tipo === 'contador' || tipo === 'cantidad'
  const dejar = tipo === 'dejar'
  const metaLeida = contable ? leerCantidad(meta) : UNO
  const pasoLeido = contable ? leerCantidad(paso) : UNO
  const tope = habito ? inicioMaximo(habito) : null
  const problema =
    !nombre.trim() ? 'Ponle un nombre.'
    : !metaLeida ? 'La meta tiene que ser un número mayor que cero.'
    : !pasoLeido ? 'El paso tiene que ser un número mayor que cero.'
    : !inicio || inicio < '1900-01-01' ? 'Pon una fecha de inicio.'
    : tope && inicio > tope ? `Este hábito cambió después: el inicio no puede pasar del ${diaYMes(tope)}.`
    : null

  const config: Config = { desde: inicio, activo: true, dias: dejar ? TODOS_LOS_DIAS : dias, margen: dejar ? 0 : margen, meta: metaLeida || UNO }
  const previa = habito || problema ? null : rachaPrevia(tipo, config, pausas, hoy)

  const elegirTipo = (t: TipoHabito) => {
    setTipo(t)
    const [m, p, u] = INICIAL[t]
    setMeta(m)
    setPaso(p)
    setUnidad(u)
  }
  const cerrarTras = (accion: () => Promise<unknown>) => void ejecutar(async () => {
    await accion()
    alCerrar()
  })
  const guardar = () => {
    if (problema) return
    const datos = { nombre: nombre.trim(), color, unidad: contable ? unidad.trim() : '', paso: pasoLeido!, enRueda, enTarjeta: contable && enTarjeta }
    cerrarTras(() =>
      tienda.hacer(async (d) => {
        if (!habito) await d.crearHabito({ tipo, datos, config, registros: conPrevia && previa ? previa.registros : [] })
        else {
          const cambio = cambiarConfig(habito, { dias: config.dias, margen: config.margen, meta: config.meta }, hoy)
          await d.editarHabito(habito.id, {
            datos,
            ...(inicio !== habito.configs[0]!.desde && { inicio }),
            // Si aún no ha empezado, el cambio corrige la primera configuración, que puede acabar de moverse.
            ...(cambio && { config: habito.configs.length === 1 && cambio.desde === habito.configs[0]!.desde ? { ...cambio, desde: inicio } : cambio }),
          })
        }
      }),
    )
  }

  if (habito && borrando)
    return (
      <Dialogo titulo="Borrar hábito" alCerrar={alCerrar}>
        <p>Se borrará <strong>{habito.nombre}</strong> con {plural(habito.registros.size, 'día anotado', 'días anotados')}. No se puede deshacer.</p>
        <p className="suave">Si solo quieres dejar de verlo, archívalo: conserva su historial y su racha.</p>
        {error && <p role="alert" className="error">{error}</p>}
        <footer className="dialogo-pie">
          <button className="boton boton-peligro" disabled={ocupado} onClick={() => cerrarTras(() => tienda.hacer((d) => d.borrarHabito(habito.id)))}>Borrar del todo</button>
          <button className="boton" autoFocus onClick={() => setBorrando(false)}>No borrar</button>
        </footer>
      </Dialogo>
    )

  const archivado = ultima?.activo === false
  return (
    <Dialogo titulo={habito ? 'Editar hábito' : 'Nuevo hábito'} alCerrar={alCerrar}>
      <form
        className="formulario"
        onSubmit={(e) => {
          e.preventDefault()
          guardar()
        }}
      >
        <label className="campo campo-ancho">
          Nombre
          <input value={nombre} maxLength={80} placeholder="Leer, gimnasio, beber agua…" onChange={(e) => setNombre(e.target.value)} />
        </label>

        {!habito && (
          <div className="campo campo-ancho">
            Tipo
            <div className="tipos" role="radiogroup" aria-label="Tipo">
              {TIPOS.map(([t, titulo, ayuda]) => (
                <label key={t} className="opcion">
                  <input type="radio" name="tipo" checked={t === tipo} onChange={() => elegirTipo(t)} />
                  <span><strong>{titulo}</strong><small>{ayuda}</small></span>
                </label>
              ))}
            </div>
          </div>
        )}

        {contable && (
          <div className="campo-ancho tres">
            <label className="campo">Meta al día<input inputMode="decimal" value={meta} onChange={(e) => setMeta(e.target.value)} /></label>
            <label className="campo">Unidad<input value={unidad} maxLength={20} onChange={(e) => setUnidad(e.target.value)} /></label>
            <label className="campo">Paso de − y +<input inputMode="decimal" value={paso} onChange={(e) => setPaso(e.target.value)} /></label>
          </div>
        )}

        {contable && (
          <div className="campo campo-ancho">
            Dónde se ve en Hoy
            <Opciones nombre="sitio" etiqueta="Dónde se ve en Hoy" valor={enTarjeta ? 'tarjeta' : 'lista'} alCambiar={(v) => setEnTarjeta(v === 'tarjeta')} opciones={[['tarjeta', 'Tarjeta con gráfica'], ['lista', 'Lista de hábitos']]} />
          </div>
        )}

        {!dejar && (
          <>
            <div className="campo">
              Días que tocan
              <div className="opciones iguales">
                {INICIALES.map((letra, i) => (
                  <label key={i} className="opcion" title={DIAS[i]}>
                    <input
                      type="checkbox"
                      aria-label={DIAS[i]}
                      checked={((dias >> i) & 1) === 1}
                      // Quitar el último no hace nada: un hábito sin días no tendría sentido.
                      onChange={() => setDias((dias ^ (1 << i)) || dias)}
                    />
                    <span>{letra}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="campo">
              Margen de descanso
              <Opciones nombre="margen" etiqueta="Margen de descanso" valor={margen} alCambiar={setMargen} opciones={[[0, 'Ninguno'], [1, '1 día'], [2, '2 días']]} />
              <small>{MARGEN[margen]}</small>
            </div>
          </>
        )}

        <ElegirColor color={color} alCambiar={setColor} />
        <label className="campo">
          Empieza el
          <input type="date" value={inicio} max={tope ?? undefined} onChange={(e) => setInicio(e.target.value)} />
        </label>

        {previa && previa.registros.length > 0 && (
          <label className="casilla-texto campo-ancho">
            <input type="checkbox" checked={conPrevia} onChange={(e) => setConPrevia(e.target.checked)} />
            <span>
              <strong>Ya llevaba esta racha</strong>
              <small>
                {resumenPrevia(previa)}
              </small>
            </span>
          </label>
        )}
        <label className="casilla-texto campo-ancho">
          <input type="checkbox" checked={enRueda} onChange={(e) => setEnRueda(e.target.checked)} />
          <span>Contar en la rueda de hábitos</span>
        </label>

        {habito && !dejar && <p className="suave campo-ancho">Los cambios de días, margen y meta valen desde hoy: tu historial no cambia.</p>}
        {(error ?? (nombre ? problema : null)) && <p role="alert" className="error campo-ancho">{error ?? problema}</p>}

        <footer className="dialogo-pie campo-ancho">
          <button className="boton boton-principal" disabled={ocupado || problema !== null}>{habito ? 'Guardar' : 'Crear hábito'}</button>
          <button type="button" className="boton" onClick={alCerrar}>Cancelar</button>
          {habito && (
            <span className="dialogo-aparte">
              <button type="button" className="boton boton-suave" disabled={ocupado} onClick={() => cerrarTras(() => tienda.hacer((d) => d.editarHabito(habito.id, { config: cambiarConfig(habito, { activo: archivado }, hoy)! })))}>
                {archivado ? 'Recuperar' : 'Archivar'}
              </button>
              <button type="button" className="boton boton-suave" onClick={() => setBorrando(true)}>Borrar</button>
            </span>
          )}
        </footer>
      </form>
    </Dialogo>
  )
}
