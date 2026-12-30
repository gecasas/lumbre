import { useState } from 'react'
import { Dialogo } from '../../componentes/Dialogo'
import { ElegirColor } from '../../componentes/ElegirColor'
import { Opciones } from '../../componentes/Opciones'
import { useAccion } from '../../componentes/useAccion'
import { useApp } from '../../estado/contexto'
import { leerCantidad, paraEditar } from '../../habitos/cantidades'
import { COLORES } from '../../habitos/colores'
import type { Tarjeta } from '../tipos'
import { tx } from '../../idioma'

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
  const problema = !nombre.trim() ? tx.comun.ponleNombre : !pasoLeido ? tx.habitos.problema.paso : null
  const cerrarTras = (accion: () => Promise<unknown>) => void ejecutar(async () => {
    await accion()
    alCerrar()
  })
  const guardar = (archivada: boolean) => {
    if (problema) return
    const datos = { nombre: nombre.trim(), color, unidad: unidad.trim(), paso: pasoLeido!, archivada }
    cerrarTras(() => tienda.hacer<unknown>((d) => (tarjeta ? d.editarTarjeta(tarjeta.id, datos) : d.crearTarjeta(datos))))
  }

  if (tarjeta && borrando) {
    const [antes, despues] = tx.tarjetas.seBorrara(tarjeta.apuntes.size)
    return (
      <Dialogo titulo={tx.tarjetas.borrar} alCerrar={alCerrar}>
        <p>{antes}<strong>{tarjeta.nombre}</strong>{despues}</p>
        <p className="suave">{tx.tarjetas.mejorArchivar}</p>
        {error && <p role="alert" className="error">{error}</p>}
        <footer className="dialogo-pie">
          <button className="boton boton-peligro" disabled={ocupado} onClick={() => cerrarTras(() => tienda.hacer((d) => d.borrarTarjeta(tarjeta.id)))}>{tx.comun.borrarDelTodo}</button>
          <button className="boton" autoFocus onClick={() => setBorrando(false)}>{tx.comun.noBorrar}</button>
        </footer>
      </Dialogo>
    )
  }

  return (
    <Dialogo titulo={tarjeta ? tx.tarjetas.editar : tx.tarjetas.nueva} alCerrar={alCerrar}>
      <form
        className="formulario"
        onSubmit={(e) => {
          e.preventDefault()
          guardar(tarjeta?.archivada ?? false)
        }}
      >
        {!tarjeta && (
          <div className="campo campo-ancho">
            {tx.tarjetas.paraQue}
            <Opciones
              nombre="clase" etiqueta={tx.tarjetas.paraQue} valor="suelta" opciones={[['suelta', tx.tarjetas.soloApuntar], ['habito', tx.tarjetas.conMeta]]}
              alCambiar={(v) => v === 'habito' && abrir({ cual: 'habito', tarjeta: true })}
            />
            <small>{tx.tarjetas.ayuda}</small>
          </div>
        )}
        <label className="campo campo-ancho">
          {tx.comun.nombre}
          <input value={nombre} maxLength={80} placeholder={tx.tarjetas.ejemplo} onChange={(e) => setNombre(e.target.value)} />
        </label>
        <label className="campo">{tx.comun.unidad}<input value={unidad} maxLength={20} placeholder={tx.comun.opcional} onChange={(e) => setUnidad(e.target.value)} /></label>
        <label className="campo">{tx.comun.paso}<input inputMode="decimal" value={paso} onChange={(e) => setPaso(e.target.value)} /></label>
        <ElegirColor color={color} alCambiar={setColor} />
        {(error ?? (nombre ? problema : null)) && <p role="alert" className="error campo-ancho">{error ?? problema}</p>}
        <footer className="dialogo-pie campo-ancho">
          <button className="boton boton-principal" disabled={ocupado || problema !== null}>{tarjeta ? tx.comun.guardar : tx.tarjetas.crear}</button>
          <button type="button" className="boton" onClick={alCerrar}>{tx.comun.cancelar}</button>
          {tarjeta && (
            <span className="dialogo-aparte">
              <button type="button" className="boton boton-suave" disabled={ocupado || problema !== null} onClick={() => guardar(!tarjeta.archivada)}>{tarjeta.archivada ? tx.comun.recuperar : tx.comun.archivar}</button>
              <button type="button" className="boton boton-suave" onClick={() => setBorrando(true)}>{tx.comun.borrar}</button>
            </span>
          )}
        </footer>
      </form>
    </Dialogo>
  )
}
