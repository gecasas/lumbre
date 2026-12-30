import { useState } from 'react'
import { Dialogo } from '../../componentes/Dialogo'
import { ElegirColor } from '../../componentes/ElegirColor'
import { ElegirDias } from '../../componentes/ElegirDias'
import { Opciones } from '../../componentes/Opciones'
import { useAccion } from '../../componentes/useAccion'
import { useApp } from '../../estado/contexto'
import { diaYMes } from '../../reloj/textos'
import { leerCantidad, paraEditar } from '../cantidades'
import { cambiarConfig, inicioMaximo, rachaPrevia, type RachaPrevia } from '../cambios'
import { COLORES } from '../colores'
import { TODOS_LOS_DIAS, UNO, type Config, type Habito, type Margen, type TipoHabito } from '../tipos'
import { tx, type Textos } from '../../idioma'

const TIPOS: readonly TipoHabito[] = ['si_no', 'contador', 'cantidad', 'dejar']
/** Meta, paso y unidad con que empieza cada tipo. */
const INICIAL: Record<TipoHabito, readonly [string, string, keyof Textos['plantilla']['unidades'] | null]> = {
  si_no: ['1', '1', null],
  contador: ['8', '1', 'vasos'],
  cantidad: ['20', '5', 'paginas'],
  dejar: ['1', '1', null],
}
const unidadInicial = (t: TipoHabito): string => { const u = INICIAL[t][2]; return u ? tx.plantilla.unidades[u] : '' }

function resumenPrevia({ registros, desde, hasta, racha, enPausa }: RachaPrevia): string {
  const n = registros.length
  return [
    n === 1 ? tx.habitos.previaUno(diaYMes(registros[0]![0])) : tx.habitos.previaVarios(n, diaYMes(desde), diaYMes(hasta)),
    tx.habitos.previaRacha(racha),
    ...(enPausa ? [tx.habitos.previaPausa(enPausa)] : []),
  ].join(' ')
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
  const [unidad, setUnidad] = useState(habito?.unidad ?? unidadInicial(tipo))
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
    !nombre.trim() ? tx.comun.ponleNombre
    : !metaLeida ? tx.habitos.problema.meta
    : !pasoLeido ? tx.habitos.problema.paso
    : !inicio || inicio < '1900-01-01' ? tx.habitos.problema.inicio
    : tope && inicio > tope ? tx.habitos.problema.tope(diaYMes(tope))
    : null

  const config: Config = { desde: inicio, activo: true, dias: dejar ? TODOS_LOS_DIAS : dias, margen: dejar ? 0 : margen, meta: metaLeida || UNO }
  const previa = habito || problema ? null : rachaPrevia(tipo, config, pausas, hoy)

  const elegirTipo = (t: TipoHabito) => {
    setTipo(t)
    const [m, p] = INICIAL[t]
    setMeta(m)
    setPaso(p)
    setUnidad(unidadInicial(t))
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

  if (habito && borrando) {
    const [antes, despues] = tx.habitos.seBorrara(habito.registros.size)
    return (
      <Dialogo titulo={tx.habitos.borrar} alCerrar={alCerrar}>
        <p>{antes}<strong>{habito.nombre}</strong>{despues}</p>
        <p className="suave">{tx.habitos.mejorArchivar}</p>
        {error && <p role="alert" className="error">{error}</p>}
        <footer className="dialogo-pie">
          <button className="boton boton-peligro" disabled={ocupado} onClick={() => cerrarTras(() => tienda.hacer((d) => d.borrarHabito(habito.id)))}>{tx.comun.borrarDelTodo}</button>
          <button className="boton" autoFocus onClick={() => setBorrando(false)}>{tx.comun.noBorrar}</button>
        </footer>
      </Dialogo>
    )
  }

  const archivado = ultima?.activo === false
  return (
    <Dialogo titulo={habito ? tx.habitos.editar : tx.habitos.nuevo} alCerrar={alCerrar}>
      <form
        className="formulario"
        onSubmit={(e) => {
          e.preventDefault()
          guardar()
        }}
      >
        <label className="campo campo-ancho">
          {tx.comun.nombre}
          <input value={nombre} maxLength={80} placeholder={tx.habitos.ejemplo} onChange={(e) => setNombre(e.target.value)} />
        </label>

        {!habito && (
          <div className="campo campo-ancho">
            {tx.habitos.tipo}
            <div className="tipos" role="radiogroup" aria-label={tx.habitos.tipo}>
              {TIPOS.map((t) => (
                <label key={t} className="opcion">
                  <input type="radio" name="tipo" checked={t === tipo} onChange={() => elegirTipo(t)} />
                  <span><strong>{tx.habitos.tipos[t].nombre}</strong><small>{tx.habitos.tipos[t].ayuda}</small></span>
                </label>
              ))}
            </div>
          </div>
        )}

        {contable && (
          <div className="campo-ancho tres">
            <label className="campo">{tx.habitos.metaAlDia}<input inputMode="decimal" value={meta} onChange={(e) => setMeta(e.target.value)} /></label>
            <label className="campo">{tx.comun.unidad}<input value={unidad} maxLength={20} onChange={(e) => setUnidad(e.target.value)} /></label>
            <label className="campo">{tx.comun.paso}<input inputMode="decimal" value={paso} onChange={(e) => setPaso(e.target.value)} /></label>
          </div>
        )}

        {contable && (
          <div className="campo campo-ancho">
            {tx.habitos.donde}
            <Opciones nombre="sitio" etiqueta={tx.habitos.donde} valor={enTarjeta ? 'tarjeta' : 'lista'} alCambiar={(v) => setEnTarjeta(v === 'tarjeta')} opciones={[['tarjeta', tx.habitos.enTarjeta], ['lista', tx.habitos.enLista]]} />
          </div>
        )}

        {!dejar && (
          <>
            <div className="campo">
              {tx.habitos.queDias}
              <ElegirDias etiqueta={tx.habitos.queDias} dias={dias} alCambiar={setDias} />
            </div>
            <div className="campo">
              {tx.habitos.margen}
              <Opciones nombre="margen" etiqueta={tx.habitos.margen} valor={margen} alCambiar={setMargen} opciones={[[0, tx.habitos.sinMargen], [1, tx.habitos.unDia], [2, tx.habitos.dosDias]]} />
              <small>{tx.habitos.margenes[margen]}</small>
            </div>
          </>
        )}

        <ElegirColor color={color} alCambiar={setColor} />
        <label className="campo">
          {tx.habitos.empieza}
          <input type="date" value={inicio} max={tope ?? undefined} onChange={(e) => setInicio(e.target.value)} />
        </label>

        {previa && previa.registros.length > 0 && (
          <label className="casilla-texto campo-ancho">
            <input type="checkbox" checked={conPrevia} onChange={(e) => setConPrevia(e.target.checked)} />
            <span>
              <strong>{tx.habitos.yaLlevaba}</strong>
              <small>
                {resumenPrevia(previa)}
              </small>
            </span>
          </label>
        )}
        <label className="casilla-texto campo-ancho">
          <input type="checkbox" checked={enRueda} onChange={(e) => setEnRueda(e.target.checked)} />
          <span>{tx.habitos.enRueda}</span>
        </label>

        {habito && !dejar && <p className="suave campo-ancho">{tx.habitos.desdeHoy}</p>}
        {(error ?? (nombre ? problema : null)) && <p role="alert" className="error campo-ancho">{error ?? problema}</p>}

        <footer className="dialogo-pie campo-ancho">
          <button className="boton boton-principal" disabled={ocupado || problema !== null}>{habito ? tx.comun.guardar : tx.habitos.crear}</button>
          <button type="button" className="boton" onClick={alCerrar}>{tx.comun.cancelar}</button>
          {habito && (
            <span className="dialogo-aparte">
              <button type="button" className="boton boton-suave" disabled={ocupado} onClick={() => cerrarTras(() => tienda.hacer((d) => d.editarHabito(habito.id, { config: cambiarConfig(habito, { activo: archivado }, hoy)! })))}>
                {archivado ? tx.comun.recuperar : tx.comun.archivar}
              </button>
              <button type="button" className="boton boton-suave" onClick={() => setBorrando(true)}>{tx.comun.borrar}</button>
            </span>
          )}
        </footer>
      </form>
    </Dialogo>
  )
}
