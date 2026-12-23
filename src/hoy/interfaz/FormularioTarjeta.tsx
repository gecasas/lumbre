import { useState } from 'react'
import { Dialogo } from '../../componentes/Dialogo'
import { ElegirColor } from '../../componentes/ElegirColor'
import { Opciones } from '../../componentes/Opciones'
import { useAccion } from '../../componentes/useAccion'
import { useApp } from '../../estado/contexto'
import { leerCantidad, paraEditar } from '../../habitos/cantidades'
import { COLORES } from '../../habitos/colores'
import { plural } from '../../reloj/textos'
import type { Tarjeta } from '../tipos'

/** Una tarjeta suelta. Si se quiere con meta y racha, eso es un hábito y se crea como tal. */
export function FormularioTarjeta({ tarjeta, alCerrar }: { tarjeta?: Tarjeta; alCerrar: () => void }) {
  const { tienda, tarjetas, abrir } = useApp()
  const [nombre, setNombre] = useState(tarjeta?.nombre ?? '')
  const [unidad, setUnidad] = useState(tarjeta?.unidad ?? '')
  const [paso, setPaso] = useState(tarjeta ? paraEditar(tarjeta.paso) : '1')
  const [color, setColor] = useState<string>(tarjeta?.color ?? COLORES.find((c) => !tarjetas.some((t) => t.color === c)) ?? COLORES[0])
  const [borrando, setBorrando] = useState(false)
  const { ocupado, error, ejecutar } = useAccion()
  const pasoLeido = leerCantidad(paso)
  const problema = !nombre.trim() ? 'Ponle un nombre.' : !pasoLeido ? 'El paso tiene que ser un número mayor que cero.' : null
  const cerrarTras = (accion: () => Promise<unknown>) => void ejecutar(async () => {
    await accion()
    alCerrar()
  })
  const guardar = (archivada: boolean) => {
    if (problema) return
    const datos = { nombre: nombre.trim(), color, unidad: unidad.trim(), paso: pasoLeido!, archivada }
    cerrarTras(() => tienda.hacer<unknown>((d) => (tarjeta ? d.editarTarjeta(tarjeta.id, datos) : d.crearTarjeta(datos))))
  }

  if (tarjeta && borrando)
    return (
      <Dialogo titulo="Borrar tarjeta" alCerrar={alCerrar}>
        <p>Se borrará <strong>{tarjeta.nombre}</strong> con {plural(tarjeta.apuntes.size, 'día apuntado', 'días apuntados')}. No se puede deshacer.</p>
        <p className="suave">Si solo quieres dejar de verla, archívala: conserva sus datos.</p>
        {error && <p role="alert" className="error">{error}</p>}
        <footer className="dialogo-pie">
          <button className="boton boton-peligro" disabled={ocupado} onClick={() => cerrarTras(() => tienda.hacer((d) => d.borrarTarjeta(tarjeta.id)))}>Borrar del todo</button>
          <button className="boton" autoFocus onClick={() => setBorrando(false)}>No borrar</button>
        </footer>
      </Dialogo>
    )

  return (
    <Dialogo titulo={tarjeta ? 'Editar tarjeta' : 'Nueva tarjeta'} alCerrar={alCerrar}>
      <form
        className="formulario"
        onSubmit={(e) => {
          e.preventDefault()
          guardar(tarjeta?.archivada ?? false)
        }}
      >
        {!tarjeta && (
          <div className="campo campo-ancho">
            Para qué
            <Opciones
              nombre="clase" etiqueta="Para qué" valor="suelta" opciones={[['suelta', 'Solo apuntar'], ['habito', 'Con meta y racha']]}
              alCambiar={(v) => v === 'habito' && abrir({ cual: 'habito', tarjeta: true })}
            />
            <small>Solo apuntar: un número al día, sin meta ni racha. Con meta y racha es un hábito.</small>
          </div>
        )}
        <label className="campo campo-ancho">
          Nombre
          <input value={nombre} maxLength={80} placeholder="Cafés, peso, minutos de guitarra…" onChange={(e) => setNombre(e.target.value)} />
        </label>
        <label className="campo">Unidad<input value={unidad} maxLength={20} placeholder="Opcional" onChange={(e) => setUnidad(e.target.value)} /></label>
        <label className="campo">Paso de − y +<input inputMode="decimal" value={paso} onChange={(e) => setPaso(e.target.value)} /></label>
        <ElegirColor color={color} alCambiar={setColor} />
        {(error ?? (nombre ? problema : null)) && <p role="alert" className="error campo-ancho">{error ?? problema}</p>}
        <footer className="dialogo-pie campo-ancho">
          <button className="boton boton-principal" disabled={ocupado || problema !== null}>{tarjeta ? 'Guardar' : 'Crear tarjeta'}</button>
          <button type="button" className="boton" onClick={alCerrar}>Cancelar</button>
          {tarjeta && (
            <span className="dialogo-aparte">
              <button type="button" className="boton boton-suave" disabled={ocupado || problema !== null} onClick={() => guardar(!tarjeta.archivada)}>{tarjeta.archivada ? 'Recuperar' : 'Archivar'}</button>
              <button type="button" className="boton boton-suave" onClick={() => setBorrando(true)}>Borrar</button>
            </span>
          )}
        </footer>
      </form>
    </Dialogo>
  )
}
