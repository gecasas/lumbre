import { useMemo, useState, type CSSProperties } from 'react'
import { Dialogo } from '../../componentes/Dialogo'
import { ElegirColor } from '../../componentes/ElegirColor'
import { useAccion } from '../../componentes/useAccion'
import { useApp } from '../../estado/contexto'
import { COLORES, colorCss } from '../../habitos/colores'
import { plural } from '../../reloj/textos'
import type { Categoria } from '../tipos'

export function FormularioCategorias({ alCerrar }: { alCerrar: () => void }) {
  const { tienda, categorias, movimientos, avisar } = useApp()
  const [editada, setEditada] = useState<Categoria | null>(null)
  const [borrando, setBorrando] = useState<number | null>(null)
  const [nombre, setNombre] = useState('')
  const libre = COLORES.find((c) => !categorias.some((x) => x.color === c)) ?? COLORES[0]
  const [color, setColor] = useState<string>(libre)
  const { ocupado, error, ejecutar } = useAccion()
  const usos = useMemo(() => {
    const n = new Map<number, number>()
    for (const m of movimientos) if (m.categoriaId !== null) n.set(m.categoriaId, (n.get(m.categoriaId) ?? 0) + 1)
    return n
  }, [movimientos])
  const editar = (c: Categoria | null) => {
    setEditada(c)
    setNombre(c?.nombre ?? '')
    setColor(c?.color ?? libre)
    setBorrando(null)
  }
  const repetida = categorias.some((c) => c.id !== editada?.id && c.nombre.toLowerCase() === nombre.trim().toLowerCase())
  const guardar = (c: Omit<Categoria, 'id'> & { id: number | null }) => ejecutar(async () => {
    await tienda.hacer((d) => d.guardarCategoria(c))
    editar(null)
  })
  return (
    <Dialogo titulo="Categorías" alCerrar={alCerrar}>
      <form
        className="formulario"
        onSubmit={(e) => {
          e.preventDefault()
          if (nombre.trim() && !repetida) void guardar({ id: editada?.id ?? null, nombre: nombre.trim(), color, archivada: editada?.archivada ?? false })
        }}
      >
        <label className="campo campo-ancho">{editada ? `Cambiar «${editada.nombre}»` : 'Nueva categoría'}<input value={nombre} maxLength={40} placeholder="Regalos" onChange={(e) => setNombre(e.target.value)} /></label>
        <div className="campo-ancho"><ElegirColor color={color} alCambiar={setColor} /></div>
        {(error ?? (repetida && 'Ya hay una con ese nombre.')) && <p role="alert" className="error campo-ancho">{error ?? 'Ya hay una con ese nombre.'}</p>}
        <div className="dialogo-pie-normal campo-ancho">
          <button className="boton boton-principal" disabled={!nombre.trim() || repetida || ocupado}>{editada ? 'Guardar' : 'Crear'}</button>
          {editada && <button type="button" className="boton" onClick={() => editar(null)}>Cancelar</button>}
        </div>
      </form>
      {categorias.length > 0 && (
        <ul className="lista lista-categorias">
          {categorias.map((c) => {
            const n = usos.get(c.id) ?? 0
            return (
              <li key={c.id} data-actual={c.id === editada?.id}>
                <span className="con-marca">
                  <i className="cuadro" style={{ '--color': colorCss(c.color) } as CSSProperties} />
                  <strong>{c.nombre}</strong>
                  <span className="suave">{borrando === c.id && n > 0 ? `Sus ${plural(n, 'movimiento se queda', 'movimientos se quedan')} sin categoría` : `${plural(n, 'movimiento', 'movimientos')}${c.archivada ? ', archivada' : ''}`}</span>
                </span>
                {borrando === c.id ? (
                  <>
                    <button className="boton boton-peligro" disabled={ocupado} onClick={() => void ejecutar(async () => { await tienda.hacer((d) => d.borrarCategoria(c.id)); avisar({ texto: `Borrada: ${c.nombre}.` }); editar(null) })}>Borrar</button>
                    <button className="boton boton-suave" onClick={() => setBorrando(null)}>No borrar</button>
                  </>
                ) : (
                  <>
                    <button className="boton boton-suave" onClick={() => editar(c)}>Editar</button>
                    <button className="boton boton-suave" disabled={ocupado} onClick={() => void guardar({ ...c, archivada: !c.archivada })}>{c.archivada ? 'Recuperar' : 'Archivar'}</button>
                    <button className="boton boton-suave" onClick={() => setBorrando(c.id)}>Borrar</button>
                  </>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </Dialogo>
  )
}
