import { useRef, useState } from 'react'
import { Asa } from '../../componentes/Asa'
import { Dialogo } from '../../componentes/Dialogo'
import { ElegirColor } from '../../componentes/ElegirColor'
import { useAccion } from '../../componentes/useAccion'
import { useReordenar } from '../../componentes/useReordenar'
import { useApp } from '../../estado/contexto'
import { COLORES } from '../../habitos/colores'
import { Icono } from '../../navegacion/Icono'
import type { Fecha } from '../../reloj/fechas'
import { problemaObjetivo } from '../progreso'
import type { Objetivo } from '../tipos'
import { tx } from '../../idioma'

interface Borrador { clave: number; id: number | null; texto: string; hecho: Fecha | null }

export function FormularioObjetivo({ objetivo, alCerrar }: { objetivo?: Objetivo; alCerrar: () => void }) {
  const { tienda, objetivos, avisar } = useApp()
  const [nombre, setNombre] = useState(objetivo?.nombre ?? '')
  const [nota, setNota] = useState(objetivo?.nota ?? '')
  const [color, setColor] = useState<string>(objetivo?.color ?? COLORES.find((c) => !objetivos.some((o) => o.color === c)) ?? COLORES[0])
  const siguiente = useRef(0)
  const crear = (texto = ''): Borrador => ({ clave: --siguiente.current, id: null, texto, hecho: null })
  const [pasos, setPasos] = useState<Borrador[]>(() => [...(objetivo?.pasos ?? []).map((p) => ({ ...p, clave: p.id })), { clave: 0, id: null, texto: '', hecho: null }])
  const [foco, setFoco] = useState<number | null>(null)
  const { mandos, mover } = useReordenar(pasos.map((p) => p.clave), (claves) => setPasos(claves.map((c) => pasos.find((p) => p.clave === c)!)), { soloAsa: true })
  const [borrando, setBorrando] = useState(false)
  const { ocupado, error, ejecutar } = useAccion()

  const escritos = pasos.filter((p) => p.texto.trim())
  const datos = { nombre: nombre.trim(), nota: nota.trim(), color, pasos: escritos.map(({ id, texto, hecho }) => ({ id, texto: texto.trim(), hecho })) }
  const problema = problemaObjetivo(datos)
  const guardar = (archivado: boolean) => {
    if (problema) return
    void ejecutar(async () => {
      const id = await tienda.hacer((d) => d.guardarObjetivo({ ...datos, id: objetivo?.id ?? null, archivado }))
      // Al editarlo también se avisa: el «Deshacer» de haberlo creado borraría lo que se acaba de escribir.
      avisar(objetivo ? { texto: tx.listas.guardado(datos.nombre) } : { texto: tx.listas.anadido(datos.nombre), deshacer: () => tienda.hacer((d) => d.borrarObjetivo(id)) })
      alCerrar()
    })
  }
  const insertar = (i: number, textos: string[]) => {
    const nuevos = textos.map((t) => crear(t))
    setPasos([...pasos.slice(0, i), ...nuevos, ...pasos.slice(i)])
    setFoco(nuevos.at(-1)!.clave)
  }
  const quitar = (i: number) => {
    const quedan = pasos.filter((_, n) => n !== i)
    setPasos(quedan.length ? quedan : [crear()])
    setFoco(quedan[Math.max(0, i - 1)]?.clave ?? null)
  }
  const borrar = (o: Objetivo) => void ejecutar(async () => {
    await tienda.hacer((d) => d.borrarObjetivo(o.id))
    avisar({
      texto: tx.comun.borrado(o.nombre),
      deshacer: () => tienda.hacer(async (d) => {
        const id = await d.guardarObjetivo({ ...o, id: null, pasos: o.pasos.map((p) => ({ ...p, id: null })) })
        await d.ordenarObjetivos(objetivos.map((x) => (x.id === o.id ? id : x.id)))
      }),
    })
    alCerrar()
  })

  if (objetivo && borrando) {
    const [antes, despues] = tx.objetivos.seBorrara(objetivo.pasos.length)
    return (
      <Dialogo titulo={tx.objetivos.borrar} alCerrar={alCerrar}>
        <p>{antes}<strong>{objetivo.nombre}</strong>{despues}</p>
        <p className="suave">{tx.objetivos.mejorArchivar}</p>
        {error && <p role="alert" className="error">{error}</p>}
        <footer className="dialogo-pie">
          <button className="boton boton-peligro" disabled={ocupado} onClick={() => borrar(objetivo)}>{tx.comun.borrar}</button>
          <button className="boton" autoFocus onClick={() => setBorrando(false)}>{tx.comun.noBorrar}</button>
        </footer>
      </Dialogo>
    )
  }

  return (
    <Dialogo titulo={objetivo ? tx.objetivos.editar : tx.objetivos.nuevo} alCerrar={alCerrar}>
      <form
        className="formulario"
        onSubmit={(e) => {
          e.preventDefault()
          guardar(objetivo?.archivado ?? false)
        }}
      >
        <label className="campo campo-ancho">{tx.objetivos.que}<input value={nombre} maxLength={120} placeholder={tx.objetivos.ejemplo} onChange={(e) => setNombre(e.target.value)} /></label>
        <div className="campo campo-ancho">
          {tx.objetivos.pasosEnOrden}
          <ol className="editar-pasos" {...mandos}>
            {pasos.map((p, i) => (
              <li key={p.clave} data-orden={p.clave}>
                {pasos.length > 1 && <Asa nombre={tx.objetivos.elPaso(i + 1)} />}
                <input
                  value={p.texto} maxLength={200} aria-label={tx.objetivos.paso(i + 1)} placeholder={i === pasos.length - 1 ? tx.objetivos.siguiente : ''} data-hecho={p.hecho !== null}
                  ref={(e) => {
                    if (e && foco === p.clave) {
                      e.focus()
                      setFoco(null)
                    }
                  }}
                  onChange={(e) => setPasos(pasos.map((x) => (x === p ? { ...p, texto: e.target.value } : x)))}
                  onKeyDown={(e) => {
                    // Intro abre otro paso en vez de guardar; Borrar en uno vacío lo quita.
                    if (e.key === 'Enter' && p.texto.trim()) {
                      e.preventDefault()
                      insertar(i + 1, [''])
                    } else if (e.key === 'Backspace' && !p.texto && pasos.length > 1) {
                      e.preventDefault()
                      quitar(i)
                    }
                  }}
                  onPaste={(e) => {
                    const lineas = e.clipboardData.getData('text').split('\n').map((l) => l.replace(/^\s*[-*•–]\s+/, '').trim()).filter(Boolean)
                    if (lineas.length < 2) return
                    e.preventDefault()
                    insertar(p.texto ? i + 1 : i, lineas)
                  }}
                />
                <button type="button" className="boton-icono" aria-label={tx.comun.subir(tx.objetivos.elPaso(i + 1))} disabled={i === 0} onClick={() => mover(p.clave, i - 1)}><Icono id="arriba" /></button>
                <button type="button" className="boton-icono" aria-label={tx.comun.bajar(tx.objetivos.elPaso(i + 1))} disabled={i === pasos.length - 1} onClick={() => mover(p.clave, i + 1)}><Icono id="abajo" /></button>
                <button type="button" className="boton-icono" aria-label={tx.comun.quitarEste(tx.objetivos.elPaso(i + 1))} disabled={pasos.length === 1 && !p.texto} onClick={() => quitar(i)}><Icono id="cerrar" /></button>
              </li>
            ))}
          </ol>
          <small>{tx.objetivos.intro}</small>
        </div>
        <div className="campo-ancho"><ElegirColor color={color} alCambiar={setColor} /></div>
        <label className="campo campo-ancho">{tx.comun.nota}<input value={nota} maxLength={1000} onChange={(e) => setNota(e.target.value)} /></label>
        {(error ?? (nombre ? problema : null)) && <p role="alert" className="error campo-ancho">{error ?? problema}</p>}
        <footer className="dialogo-pie campo-ancho">
          <button className="boton boton-principal" disabled={ocupado || problema !== null}>{objetivo ? tx.comun.guardar : tx.objetivos.crear}</button>
          <button type="button" className="boton" onClick={alCerrar}>{tx.comun.cancelar}</button>
          {objetivo && (
            <span className="dialogo-aparte">
              <button type="button" className="boton boton-suave" disabled={ocupado || problema !== null} onClick={() => guardar(!objetivo.archivado)}>{objetivo.archivado ? tx.comun.recuperar : tx.comun.archivar}</button>
              <button
                type="button" className="boton boton-suave" disabled={ocupado}
                onClick={() => (objetivo.pasos.length ? setBorrando(true) : borrar(objetivo))}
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
