import { useState, type CSSProperties } from 'react'
import { Dialogo } from '../../componentes/Dialogo'
import { Opciones } from '../../componentes/Opciones'
import { useAccion } from '../../componentes/useAccion'
import { useApp } from '../../estado/contexto'
import { COLORES, colorCss } from '../../habitos/colores'
import type { Fecha } from '../../reloj/fechas'
import { categoriaParecida, CATEGORIAS_SUGERIDAS, problemaMovimiento } from '../cuentas'
import { leerEuros, mostrarEuros, paraEditarEuros } from '../euros'
import type { Movimiento } from '../tipos'
import { enTodos, tx } from '../../idioma'

const igual = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
export const conSigno = (centimos: number): string => `${centimos > 0 ? '+' : ''}${mostrarEuros(centimos)}`

/** Una que ya existe, una sugerida que se creará al usarla, otra nueva o ninguna. */
type Sugerida = (typeof CATEGORIAS_SUGERIDAS)[number][0]
type Eleccion = number | `nueva:${Sugerida}` | 'otra' | 'ninguna'

export function FormularioMovimiento({ movimiento, dia, alCerrar }: { movimiento?: Movimiento; dia: Fecha; alCerrar: () => void }) {
  const { tienda, categorias, movimientos, avisar } = useApp()
  const [signo, setSigno] = useState<'gasto' | 'ingreso'>(movimiento ? (movimiento.centimos > 0 ? 'ingreso' : 'gasto') : 'gasto')
  const [cantidad, setCantidad] = useState(movimiento ? paraEditarEuros(movimiento.centimos) : '')
  const [concepto, setConcepto] = useState(movimiento?.concepto ?? '')
  const [fecha, setFecha] = useState(movimiento?.fecha ?? dia)
  const [elegida, setElegida] = useState<Eleccion | null>(movimiento ? (movimiento.categoriaId ?? 'ninguna') : null)
  const [otra, setOtra] = useState('')
  const { ocupado, error, ejecutar } = useAccion()

  // Si ya se apuntó algo con ese nombre, se propone la misma categoría. Se puede cambiar.
  const eleccion: Eleccion = elegida ?? categoriaParecida(movimientos, categorias, concepto) ?? 'ninguna'
  const centimos = leerEuros(cantidad)
  const datos = { fecha, concepto: concepto.trim(), centimos: (centimos ?? 0) * (signo === 'gasto' ? -1 : 1) }
  const problema = problemaMovimiento({ ...datos, categoriaId: null }) ?? (eleccion === 'otra' && !otra.trim() ? tx.dinero.categoriaSinNombre : null)
  const opciones: [Eleccion, string, string | null][] = [
    ...categorias.filter((c) => !c.archivada || c.id === movimiento?.categoriaId).map((c): [Eleccion, string, string] => [c.id, c.nombre, c.color]),
    // Una que ya se creó con la app en otro idioma no se vuelve a proponer.
    ...CATEGORIAS_SUGERIDAS.filter(([id]) => !enTodos((t) => t.dinero.categorias[id]).some((n) => categorias.some((c) => igual(c.nombre, n))))
      .map(([id, color]): [Eleccion, string, string] => [`nueva:${id}`, tx.dinero.categorias[id], color]),
    ['otra', tx.dinero.otra, null],
    ['ninguna', tx.dinero.sinCategoria, null],
  ]

  const idCategoria = async (): Promise<number | null> => {
    if (typeof eleccion === 'number') return eleccion
    if (eleccion === 'ninguna') return null
    const nombre = eleccion === 'otra' ? otra.trim() : tx.dinero.categorias[eleccion.slice('nueva:'.length) as Sugerida]
    const ya = categorias.find((c) => igual(c.nombre, nombre))
    if (ya) return ya.id
    const color = CATEGORIAS_SUGERIDAS.find(([id]) => igual(tx.dinero.categorias[id], nombre))?.[1] ?? COLORES.find((c) => !categorias.some((x) => x.color === c)) ?? COLORES[categorias.length % COLORES.length]!
    return tienda.hacer((d) => d.guardarCategoria({ id: null, nombre, color, archivada: false }))
  }
  return (
    <Dialogo titulo={movimiento ? tx.dinero.editarMovimiento : tx.dinero.nuevoMovimiento} alCerrar={alCerrar}>
      <form
        className="formulario"
        onSubmit={(e) => {
          e.preventDefault()
          if (problema) return
          void ejecutar(async () => {
            const nuevo = { ...datos, categoriaId: await idCategoria() }
            const id = await tienda.hacer((d) => d.guardarMovimiento({ ...nuevo, id: movimiento?.id ?? null }))
            avisar({
              texto: `${movimiento ? tx.comun.guardado : tx.comun.anadido}: ${nuevo.concepto}, ${conSigno(nuevo.centimos)}.`,
              deshacer: () => tienda.hacer<unknown>((d) => (movimiento ? d.guardarMovimiento(movimiento) : d.borrarMovimiento(id))),
            })
            alCerrar()
          })
        }}
      >
        <div className="campo campo-ancho"><Opciones nombre="signo" etiqueta={tx.dinero.gastoOIngreso} valor={signo} opciones={[['gasto', tx.dinero.gasto], ['ingreso', tx.dinero.ingreso]]} alCambiar={setSigno} /></div>
        <label className="campo">{tx.dinero.cuanto}<input data-foco inputMode="decimal" value={cantidad} maxLength={16} placeholder={tx.dinero.ejemploCantidad} onChange={(e) => setCantidad(e.target.value)} /></label>
        <label className="campo">{tx.comun.dia}<input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} /></label>
        <label className="campo campo-ancho">{tx.dinero.enQue}<input value={concepto} maxLength={120} placeholder={signo === 'gasto' ? tx.dinero.ejemploGasto : tx.dinero.ejemploIngreso} onChange={(e) => setConcepto(e.target.value)} /></label>
        <div className="campo campo-ancho">
          {tx.dinero.categoria}
          <Opciones
            nombre="categoria" etiqueta={tx.dinero.categoria} valor={eleccion} alCambiar={setElegida}
            opciones={opciones.map(([id, nombre, color]) => [id, color ? <span key={id} className="con-marca"><i className="cuadro" style={{ '--color': colorCss(color) } as CSSProperties} />{nombre}</span> : nombre] as const)}
          />
        </div>
        {eleccion === 'otra' && <label className="campo campo-ancho">{tx.dinero.nombreCategoria}<input autoFocus value={otra} maxLength={40} onChange={(e) => setOtra(e.target.value)} /></label>}
        {(error ?? (cantidad && concepto ? problema : null)) && <p role="alert" className="error campo-ancho">{error ?? problema}</p>}
        <footer className="dialogo-pie campo-ancho">
          <button className="boton boton-principal" disabled={ocupado || problema !== null}>{movimiento ? tx.comun.guardar : tx.comun.anadir}</button>
          <button type="button" className="boton" onClick={alCerrar}>{tx.comun.cancelar}</button>
          {movimiento && (
            <span className="dialogo-aparte">
              <button
                type="button" className="boton boton-suave" disabled={ocupado}
                onClick={() => void ejecutar(async () => {
                  await tienda.hacer((d) => d.borrarMovimiento(movimiento.id))
                  avisar({ texto: tx.dinero.borrado(movimiento.concepto, conSigno(movimiento.centimos)), deshacer: () => tienda.hacer((d) => d.guardarMovimiento({ ...movimiento, id: null })) })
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
