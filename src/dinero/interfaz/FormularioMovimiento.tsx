import { useState, type CSSProperties } from 'react'
import { Dialogo } from '../../componentes/Dialogo'
import { Opciones } from '../../componentes/Opciones'
import { useAccion } from '../../componentes/useAccion'
import { useApp } from '../../estado/contexto'
import { COLORES, colorCss } from '../../habitos/colores'
import type { Fecha } from '../../reloj/fechas'
import { CATEGORIAS_SUGERIDAS, problemaMovimiento } from '../cuentas'
import { leerEuros, mostrarEuros, paraEditarEuros } from '../euros'
import type { Movimiento } from '../tipos'

const igual = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
export const conSigno = (centimos: number): string => `${centimos > 0 ? '+' : ''}${mostrarEuros(centimos)}`

/** Una que ya existe, una sugerida que se creará al usarla, otra nueva o ninguna. */
type Eleccion = number | `nueva:${string}` | 'otra' | 'ninguna'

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
  const parecido = elegida === null && concepto.trim() ? [...movimientos].reverse().find((m) => igual(m.concepto, concepto)) : undefined
  const eleccion: Eleccion = elegida ?? parecido?.categoriaId ?? 'ninguna'
  const centimos = leerEuros(cantidad)
  const datos = { fecha, concepto: concepto.trim(), centimos: (centimos ?? 0) * (signo === 'gasto' ? -1 : 1) }
  const problema = problemaMovimiento({ ...datos, categoriaId: null }) ?? (eleccion === 'otra' && !otra.trim() ? 'Ponle nombre a la categoría.' : null)
  const opciones: [Eleccion, string, string | null][] = [
    ...categorias.filter((c) => !c.archivada || c.id === movimiento?.categoriaId).map((c): [Eleccion, string, string] => [c.id, c.nombre, c.color]),
    ...CATEGORIAS_SUGERIDAS.filter(([n]) => !categorias.some((c) => igual(c.nombre, n))).map(([n, color]): [Eleccion, string, string] => [`nueva:${n}`, n, color]),
    ['otra', 'Otra…', null],
    ['ninguna', 'Sin categoría', null],
  ]

  const idCategoria = async (): Promise<number | null> => {
    if (typeof eleccion === 'number') return eleccion
    if (eleccion === 'ninguna') return null
    const nombre = eleccion === 'otra' ? otra.trim() : eleccion.slice('nueva:'.length)
    const ya = categorias.find((c) => igual(c.nombre, nombre))
    if (ya) return ya.id
    const color = CATEGORIAS_SUGERIDAS.find(([n]) => igual(n, nombre))?.[1] ?? COLORES.find((c) => !categorias.some((x) => x.color === c)) ?? COLORES[categorias.length % COLORES.length]!
    return tienda.hacer((d) => d.guardarCategoria({ id: null, nombre, color, archivada: false }))
  }
  return (
    <Dialogo titulo={movimiento ? 'Editar movimiento' : 'Nuevo movimiento'} alCerrar={alCerrar}>
      <form
        className="formulario"
        onSubmit={(e) => {
          e.preventDefault()
          if (problema) return
          void ejecutar(async () => {
            const nuevo = { ...datos, categoriaId: await idCategoria() }
            const id = await tienda.hacer((d) => d.guardarMovimiento({ ...nuevo, id: movimiento?.id ?? null }))
            avisar({
              texto: `${movimiento ? 'Guardado' : 'Añadido'}: ${nuevo.concepto}, ${conSigno(nuevo.centimos)}.`,
              deshacer: () => tienda.hacer<unknown>((d) => (movimiento ? d.guardarMovimiento(movimiento) : d.borrarMovimiento(id))),
            })
            alCerrar()
          })
        }}
      >
        <div className="campo campo-ancho"><Opciones nombre="signo" etiqueta="Gasto o ingreso" valor={signo} opciones={[['gasto', 'Gasto'], ['ingreso', 'Ingreso']]} alCambiar={setSigno} /></div>
        <label className="campo">Cuánto, en euros<input data-foco inputMode="decimal" value={cantidad} maxLength={16} placeholder="12,50" onChange={(e) => setCantidad(e.target.value)} /></label>
        <label className="campo">Día<input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} /></label>
        <label className="campo campo-ancho">En qué<input value={concepto} maxLength={120} placeholder={signo === 'gasto' ? 'Compra de la semana' : 'Nómina'} onChange={(e) => setConcepto(e.target.value)} /></label>
        <div className="campo campo-ancho">
          Categoría
          <Opciones
            nombre="categoria" etiqueta="Categoría" valor={eleccion} alCambiar={setElegida}
            opciones={opciones.map(([id, nombre, color]) => [id, color ? <span key={id} className="con-marca"><i className="cuadro" style={{ '--color': colorCss(color) } as CSSProperties} />{nombre}</span> : nombre] as const)}
          />
        </div>
        {eleccion === 'otra' && <label className="campo campo-ancho">Nombre de la categoría<input autoFocus value={otra} maxLength={40} onChange={(e) => setOtra(e.target.value)} /></label>}
        {(error ?? (cantidad && concepto ? problema : null)) && <p role="alert" className="error campo-ancho">{error ?? problema}</p>}
        <footer className="dialogo-pie campo-ancho">
          <button className="boton boton-principal" disabled={ocupado || problema !== null}>{movimiento ? 'Guardar' : 'Añadir'}</button>
          <button type="button" className="boton" onClick={alCerrar}>Cancelar</button>
          {movimiento && (
            <span className="dialogo-aparte">
              <button
                type="button" className="boton boton-suave" disabled={ocupado}
                onClick={() => void ejecutar(async () => {
                  await tienda.hacer((d) => d.borrarMovimiento(movimiento.id))
                  avisar({ texto: `Borrado: ${movimiento.concepto}, ${conSigno(movimiento.centimos)}.`, deshacer: () => tienda.hacer((d) => d.guardarMovimiento({ ...movimiento, id: null })) })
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
