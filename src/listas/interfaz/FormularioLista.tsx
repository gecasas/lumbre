import { useRef, useState, type CSSProperties } from 'react'
import { Dialogo } from '../../componentes/Dialogo'
import { Asa } from '../../componentes/Asa'
import { ElegirColor } from '../../componentes/ElegirColor'
import { Opciones } from '../../componentes/Opciones'
import { useAccion } from '../../componentes/useAccion'
import { useReordenar } from '../../componentes/useReordenar'
import { useApp } from '../../estado/contexto'
import { colorCss } from '../../habitos/colores'
import { Icono } from '../../navegacion/Icono'
import { plural } from '../../reloj/textos'
import { limpios, nombreDeCopia, NOMBRES_CAMPO, NOMBRES_TIPO, problemaLista, ultimoOrden } from '../campos'
import { aCsv } from '../csv'
import { dePlantilla, PLANTILLAS } from '../plantillas'
import { CAMPOS, ICONOS_LISTA, type CampoFijo, type CampoGuardado, type Elemento, type Lista, type ListaGuardada, type TipoCampo } from '../tipos'
import { ordenar } from '../ver'
import { DibujoLista } from './DibujoLista'
import { ElegirPlantilla } from './Portada'

const NOMBRES_ICONO: Record<(typeof ICONOS_LISTA)[number], string> = {
  cine: 'Claqueta', tele: 'Televisor', libro: 'Libro', mando: 'Mando', cubiertos: 'Cubiertos', maleta: 'Maleta', regalo: 'Regalo', papel: 'Papel', musica: 'Música', copa: 'Copa', planta: 'Planta', corazon: 'Corazón', bombilla: 'Bombilla', casa: 'Casa',
}
const PARA_QUE: Record<CampoFijo, string> = {
  estado: 'Lo pendiente y lo hecho', nota: 'Con estrellas o de 0 a 10', hecho: 'Aparte de cuándo lo apuntaste', favorito: 'Para encontrarlo antes', comentario: 'Lo que quieras contar', ubicacion: 'Con un botón para buscarla en el mapa', precio: 'En euros', enlace: 'Una página de internet', etiquetas: 'Para agrupar a tu manera',
}
interface Borrador extends CampoGuardado { clave: number }

export function FormularioLista({ lista, plantilla, alCerrar }: { lista?: Lista; plantilla?: string; alCerrar: () => void }) {
  const { listas, hoy } = useApp()
  const partir = (id: string) => dePlantilla(PLANTILLAS.find((p) => p.id === id) ?? PLANTILLAS.at(-1)!, ultimoOrden(listas), hoy)
  const [inicial, setInicial] = useState<ListaGuardada | null>(() => lista ?? (plantilla ? partir(plantilla) : null))
  if (!inicial)
    return (
      <Dialogo titulo="¿Qué quieres recordar?" ancho alCerrar={alCerrar}>
        <p className="suave">Cada una trae los campos que le pegan. Se pueden cambiar cuando quieras.</p>
        <ElegirPlantilla alElegir={(id) => setInicial(partir(id))} />
      </Dialogo>
    )
  return <Formulario key="formulario" inicial={inicial} {...(lista && { lista })} alCerrar={alCerrar} />
}

function Formulario({ inicial, lista, alCerrar }: { inicial: ListaGuardada; lista?: Lista; alCerrar: () => void }) {
  const { tienda, elementos, abrirLista, avisar } = useApp()
  const [l, setL] = useState(inicial)
  const siguiente = useRef(0)
  const [propios, setPropios] = useState<Borrador[]>(() => inicial.propios.map((c, i) => ({ ...c, clave: c.id ?? -1000 - i })))
  const [borrando, setBorrando] = useState(false)
  const { ocupado, error, ejecutar } = useAccion()
  const cambiar = (cambio: Partial<ListaGuardada>) => setL({ ...l, ...cambio })
  const datos: ListaGuardada = {
    ...l, nombre: l.nombre.trim(), estadoPendiente: l.estadoPendiente.trim() || inicial.estadoPendiente, estadoCurso: l.estadoCurso.trim(), estadoHecho: l.estadoHecho.trim() || inicial.estadoHecho,
    propios: limpios(propios.map(({ id, nombre, tipo, opciones, activo }) => ({ id, nombre, tipo, opciones, activo }))),
  }
  const problema = problemaLista(datos)
  const suyos = lista ? elementos.filter((e) => e.listaId === lista.id) : []

  const guardar = () => void ejecutar(async () => {
    const id = await tienda.hacer((d) => d.guardarLista(datos))
    alCerrar()
    if (lista) return avisar({ texto: `Guardada: ${datos.nombre}.` })
    abrirLista(id)
    avisar({ texto: `Lista creada: ${datos.nombre}.`, deshacer: () => tienda.hacer((d) => d.borrarLista(id)) })
  })

  if (lista && borrando) return <Borrar lista={lista} suyos={suyos} alCerrar={alCerrar} alVolver={() => setBorrando(false)} />
  return (
    <Dialogo titulo={lista ? 'Editar lista' : 'Nueva lista'} alCerrar={alCerrar}>
      <form className="formulario formulario-lista" style={{ '--color': colorCss(l.color) } as CSSProperties} onSubmit={(e) => { e.preventDefault(); if (!problema) guardar() }}>
        <label className="campo campo-ancho">Nombre<input data-foco value={l.nombre} maxLength={60} placeholder="Mi lista" onChange={(e) => cambiar({ nombre: e.target.value })} /></label>
        <div className="campo campo-ancho">
          Icono
          <div className="opciones iconos" role="radiogroup" aria-label="Icono">
            {ICONOS_LISTA.map((i) => (
              <label key={i} className="opcion" title={NOMBRES_ICONO[i]}>
                <input type="radio" name="icono" aria-label={NOMBRES_ICONO[i]} checked={i === l.icono} onChange={() => cambiar({ icono: i })} />
                <span><DibujoLista icono={i} /></span>
              </label>
            ))}
          </div>
        </div>
        <div className="campo-ancho"><ElegirColor color={l.color} alCambiar={(color) => cambiar({ color })} /></div>

        <fieldset className="campo-ancho lista-campos">
          <legend>Qué guarda de cada cosa</legend>
          <p className="suave">El día en que lo apuntas se guarda siempre. Quitar un campo solo lo esconde: lo escrito vuelve si lo pones otra vez.</p>
          {CAMPOS.map((c) => {
            const puesto = l.campos.includes(c)
            return (
              <div key={c} className="lista-campo">
                <label className="casilla-texto">
                  <input type="checkbox" checked={puesto} onChange={() => cambiar({ campos: puesto ? l.campos.filter((x) => x !== c) : [...l.campos, c] })} />
                  <span>{NOMBRES_CAMPO[c]}<small>{PARA_QUE[c]}</small></span>
                </label>
                {puesto && c === 'nota' && <Opciones nombre="escala" etiqueta="Escala de la nota" valor={l.escala} opciones={[['estrellas', '5 estrellas'], ['diez', 'De 0 a 10']]} alCambiar={(escala) => cambiar({ escala })} />}
                {puesto && c === 'estado' && (
                  <div className="lista-estados">
                    <label className="campo">Pendiente<input value={l.estadoPendiente} maxLength={30} onChange={(e) => cambiar({ estadoPendiente: e.target.value })} /></label>
                    <label className="campo">A medias, si quieres<input value={l.estadoCurso} maxLength={30} placeholder="No se usa" onChange={(e) => cambiar({ estadoCurso: e.target.value })} /></label>
                    <label className="campo">Hecho<input value={l.estadoHecho} maxLength={30} onChange={(e) => cambiar({ estadoHecho: e.target.value })} /></label>
                  </div>
                )}
              </div>
            )
          })}
        </fieldset>

        <CamposPropios campos={propios} suyos={suyos} alCambiar={setPropios} nuevaClave={() => --siguiente.current} />

        {(error ?? (l.nombre ? problema : null)) && <p role="alert" className="error campo-ancho">{error ?? problema}</p>}
        <footer className="dialogo-pie campo-ancho">
          <button className="boton boton-principal" disabled={ocupado || problema !== null}>{lista ? 'Guardar' : 'Crear lista'}</button>
          <button type="button" className="boton" onClick={alCerrar}>Cancelar</button>
          {lista && <MasAcciones lista={lista} suyos={suyos} ocupado={ocupado} ejecutar={ejecutar} alCerrar={alCerrar} alBorrar={() => setBorrando(true)} />}
        </footer>
      </form>
    </Dialogo>
  )
}

/** Lo que se hace con la lista entera. Actúa sobre lo guardado, no sobre lo que se esté escribiendo. */
function MasAcciones({ lista, suyos, ocupado, ejecutar, alCerrar, alBorrar }: { lista: Lista; suyos: readonly Elemento[]; ocupado: boolean; ejecutar: (f: () => Promise<unknown>) => Promise<void>; alCerrar: () => void; alBorrar: () => void }) {
  const { tienda, listas, hoy, abrirLista, avisar } = useApp()
  const duplicar = () => void ejecutar(async () => {
    const nombre = nombreDeCopia(lista.nombre, listas.map((x) => x.nombre))
    const id = await tienda.hacer((d) => d.duplicarLista(lista.id, nombre, hoy, true))
    alCerrar()
    abrirLista(id)
    avisar({ texto: `Duplicada: ${nombre}.`, deshacer: async () => { await tienda.hacer((d) => d.borrarLista(id)); abrirLista(lista.id) } })
  })
  const archivar = () => {
    tienda.cambiarLista({ ...lista, archivada: !lista.archivada })
    alCerrar()
    if (!lista.archivada) abrirLista(null)
    avisar({ texto: `${lista.archivada ? 'Recuperada' : 'Archivada'}: ${lista.nombre}.`, deshacer: () => tienda.cambiarLista(lista) })
  }
  const exportar = () => void ejecutar(async () => {
    const ruta = await tienda.exportarCsv(lista.nombre, aCsv(lista, ordenar(lista, suyos)))
    alCerrar()
    avisar({ texto: `Guardada en ${ruta}` })
  })
  return (
    <span className="dialogo-aparte lista-acciones">
      <button type="button" className="boton boton-suave" disabled={ocupado} onClick={duplicar}>Duplicar</button>
      {suyos.length > 0 && <button type="button" className="boton boton-suave" disabled={ocupado} onClick={exportar}>Exportar a CSV</button>}
      <button type="button" className="boton boton-suave" disabled={ocupado} onClick={archivar}>{lista.archivada ? 'Recuperar' : 'Archivar'}</button>
      <button type="button" className="boton boton-suave" disabled={ocupado} onClick={alBorrar}>Borrar</button>
    </span>
  )
}

function Borrar({ lista, suyos, alCerrar, alVolver }: { lista: Lista; suyos: readonly Elemento[]; alCerrar: () => void; alVolver: () => void }) {
  const { tienda, elementos, abrirLista, avisar } = useApp()
  const { ocupado, error, ejecutar } = useAccion()
  const borrar = () => void ejecutar(async () => {
    // Lo que se movió a otra lista puede guardar algo en los campos de esta: también vuelve al deshacer.
    const campos = new Set(lista.propios.map((c) => c.id))
    const deFuera = elementos.filter((e) => e.listaId !== lista.id && Object.keys(e.valores).some((c) => campos.has(Number(c))))
    await tienda.hacer((d) => d.borrarLista(lista.id))
    alCerrar()
    abrirLista(null)
    avisar({
      texto: `Borrada: ${lista.nombre}.`,
      deshacer: () => tienda.hacer(async (d) => {
        await d.reponer(lista, [...suyos])
        if (!deFuera.length) return
        // Solo se devuelve lo que se perdió: lo demás puede haber cambiado desde entonces.
        const c = await d.cargar()
        const ahora = new Map(c.clase === 'lista' ? c.elementos.map((e) => [e.id, e]) : [])
        await d.guardarElementos(deFuera.flatMap((e) => { const hoy = ahora.get(e.id); return hoy ? [{ ...hoy, valores: { ...e.valores, ...hoy.valores } }] : [] }))
      }),
    })
  })
  return (
    <Dialogo titulo="Borrar lista" alCerrar={alCerrar}>
      <p>Se borrará <strong>{lista.nombre}</strong>{suyos.length > 0 && <> con {plural(suyos.length, 'elemento', 'elementos')}</>}.</p>
      <p className="suave">Si solo quieres dejar de verla, archívala: lo conserva todo.</p>
      {error && <p role="alert" className="error">{error}</p>}
      <footer className="dialogo-pie">
        <button className="boton boton-peligro" disabled={ocupado} onClick={borrar}>Borrar</button>
        <button className="boton" autoFocus onClick={alVolver}>No borrar</button>
      </footer>
    </Dialogo>
  )
}

const TIPOS = Object.entries(NOMBRES_TIPO) as [TipoCampo, string][]

function CamposPropios({ campos, suyos, alCambiar, nuevaClave }: { campos: readonly Borrador[]; suyos: readonly Elemento[]; alCambiar: (campos: Borrador[]) => void; nuevaClave: () => number }) {
  const [quitando, setQuitando] = useState<number | null>(null)
  const poner = (clave: number, cambio: Partial<Borrador>) => alCambiar(campos.map((c) => (c.clave === clave ? { ...c, ...cambio } : c)))
  const { mandos, mover } = useReordenar(campos.map((c) => c.clave), (claves) => alCambiar(claves.map((k) => campos.find((c) => c.clave === k)!)), { soloAsa: true })
  const quitar = (clave: number) => {
    setQuitando(null)
    alCambiar(campos.filter((c) => c.clave !== clave))
  }
  return (
    <fieldset className="campo-ancho lista-campos">
      <legend>Campos tuyos</legend>
      <ul className="campos-propios" {...mandos}>
        {campos.map((c, i) => {
          const escritos = c.id === null ? 0 : suyos.filter((e) => e.valores[c.id!] !== undefined).length
          return (
            <li key={c.clave} data-orden={c.clave} data-activo={c.activo}>
              <div className="campo-propio">
                {campos.length > 1 && <Asa nombre={c.nombre || 'el campo'} />}
                <label className="campo"><span className="oculto">Nombre del campo {i + 1}</span><input value={c.nombre} maxLength={40} placeholder="Nombre del campo" onChange={(e) => poner(c.clave, { nombre: e.target.value })} /></label>
                {c.id !== null && <span className="suave">{NOMBRES_TIPO[c.tipo]}{!c.activo && ', oculto'}</span>}
                <button type="button" className="boton-icono" aria-label={`Subir ${c.nombre || 'el campo'}`} disabled={i === 0} onClick={() => mover(c.clave, i - 1)}><Icono id="arriba" /></button>
                <button type="button" className="boton-icono" aria-label={`Bajar ${c.nombre || 'el campo'}`} disabled={i === campos.length - 1} onClick={() => mover(c.clave, i + 1)}><Icono id="abajo" /></button>
                {c.id !== null && <button type="button" className="boton boton-suave" aria-label={`${c.activo ? 'Ocultar' : 'Mostrar'} ${c.nombre}`} onClick={() => poner(c.clave, { activo: !c.activo })}>{c.activo ? 'Ocultar' : 'Mostrar'}</button>}
                <button type="button" className="boton-icono" aria-label={`Quitar ${c.nombre || 'el campo'}`} onClick={() => (escritos ? setQuitando(c.clave) : quitar(c.clave))}><Icono id="cerrar" /></button>
              </div>
              {/* El tipo de uno que ya existe no se cambia: lo escrito podría dejar de valer. */}
              {c.id === null && <Opciones nombre={`tipo${c.clave}`} etiqueta={`Tipo de ${c.nombre || 'el campo'}`} valor={c.tipo} opciones={TIPOS} alCambiar={(tipo) => poner(c.clave, { tipo })} />}
              {c.tipo === 'opciones' && <label className="campo">Opciones, una por línea<textarea rows={3} value={c.opciones.join('\n')} maxLength={4000} placeholder={'En el cine\nEn casa'} onChange={(e) => poner(c.clave, { opciones: e.target.value.split('\n') })} /></label>}
              {quitando === c.clave && (
                <p role="alert" className="campo-quitar">
                  {plural(escritos, 'elemento tiene', 'elementos tienen')} algo escrito aquí. Si lo quitas y guardas la lista, se borra.
                  <button type="button" className="boton boton-peligro" onClick={() => quitar(c.clave)}>Quitarlo</button>
                  <button type="button" className="boton" onClick={() => { setQuitando(null); poner(c.clave, { activo: false }) }}>Mejor ocultarlo</button>
                </p>
              )}
            </li>
          )
        })}
      </ul>
      <button type="button" className="boton boton-suave" disabled={campos.length >= 20} onClick={() => alCambiar([...campos, { clave: nuevaClave(), id: null, nombre: '', tipo: 'texto', opciones: [], activo: true }])}><Icono id="mas" />Añadir un campo</button>
    </fieldset>
  )
}
