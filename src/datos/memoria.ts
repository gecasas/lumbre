import type { Habito } from '../habitos/tipos'
import { CONTENIDO_VACIO, type Contenido, type Datos } from './datos'
import { tx } from '../idioma'

/** Datos que viven en la página y se pierden al cerrarla: para `npm run dev`, las capturas y los tests. */
export function crearDatosEnMemoria(inicial: Partial<Contenido> = {}, ics: (id: number) => string = () => ''): Datos {
  const c: Contenido = { ...CONTENIDO_VACIO, ...inicial }
  let siguiente = 1 + Math.max(0, ...[c.habitos, c.pausas, c.tarjetas, c.pendientes, c.eventos, c.vacaciones, c.movimientos, c.categorias, c.objetivos, c.objetivos.flatMap((o) => o.pasos), c.listas, c.listas.flatMap((l) => l.propios), c.elementos, c.calendarios, c.ocultos].flatMap((l) => l.map((x) => x.id)))
  const hecho = () => Promise.resolve()
  const cambiar = (id: number, f: (h: Habito) => Habito) => {
    c.habitos = c.habitos.map((h) => (h.id === id ? f(h) : h))
    return hecho()
  }
  const ultimoSitio = () => 1 + Math.max(0, ...c.habitos.map((h) => h.sitio ?? 0), ...c.tarjetas.map((t) => t.orden))
  const colocar = (h: Habito): Habito => ({ ...h, sitio: h.enTarjeta ? (h.sitio ?? ultimoSitio()) : null })
  /** Cambia el que tenga ese número o lo añade. */
  const poner = <T extends { id: number }>(lista: T[], x: Omit<T, 'id'> & { id: number | null }): [T[], number] => {
    const nuevo = { ...x, id: x.id ?? siguiente++ } as T
    return [lista.some((y) => y.id === nuevo.id) ? lista.map((y) => (y.id === nuevo.id ? nuevo : y)) : [...lista, nuevo], nuevo.id]
  }
  const noDisponible = () => Promise.reject(new Error(tx.estado.soloEscritorio))
  return {
    cargar: () => Promise.resolve({ clase: 'lista', ...c, avisoCopia: null }),
    hablar: hecho,
    crearHabito({ tipo, datos, config, registros }) {
      const id = siguiente++
      c.habitos = [...c.habitos, colocar({ id, tipo, orden: id, sitio: null, ...datos, configs: [config], registros: new Map(registros), noHechos: new Set() })]
      return Promise.resolve(id)
    },
    async crearVarios({ habitos, tarjetas }, ajuste) {
      for (const h of habitos) await this.crearHabito(h)
      for (const t of tarjetas) await this.crearTarjeta(t)
      if (ajuste) await this.ajustar(...ajuste)
    },
    editarHabito: (id, { datos, inicio, config }) =>
      cambiar(id, (h) => {
        let configs = [...h.configs]
        if (inicio) configs[0] = { ...configs[0]!, desde: inicio }
        if (config) configs = [...configs.filter((x) => x.desde !== config.desde), config].sort((a, b) => (a.desde < b.desde ? -1 : 1))
        return colocar({ ...h, ...datos, configs })
      }),
    borrarHabito(id) {
      c.habitos = c.habitos.filter((h) => h.id !== id)
      return hecho()
    },
    marcar: (id, fecha, valor) =>
      cambiar(id, (h) => {
        const registros = new Map(h.registros)
        const noHechos = new Set(h.noHechos)
        if (valor > 0) {
          registros.set(fecha, valor)
          noHechos.delete(fecha)
        } else registros.delete(fecha)
        return { ...h, registros, noHechos }
      }),
    noHecho: (id, fecha) => cambiar(id, (h) => ({ ...h, noHechos: new Set(h.noHechos).add(fecha) })),
    cambiarPausas({ guardar = [], borrar = [] }) {
      const nuevas = guardar.map((p) => ({ ...p, id: p.id ?? siguiente++ }))
      const fuera = new Set([...borrar, ...nuevas.map((p) => p.id)])
      c.pausas = [...c.pausas.filter((p) => !fuera.has(p.id)), ...nuevas].sort((a, b) => (a.desde < b.desde ? -1 : 1))
      return hecho()
    },
    crearTarjeta(datos) {
      const id = siguiente++
      c.tarjetas = [...c.tarjetas, { id, orden: ultimoSitio(), ...datos, apuntes: new Map() }]
      return Promise.resolve(id)
    },
    editarTarjeta(id, datos) {
      c.tarjetas = c.tarjetas.map((t) => (t.id === id ? { ...t, ...datos } : t))
      return hecho()
    },
    borrarTarjeta(id) {
      c.tarjetas = c.tarjetas.filter((t) => t.id !== id)
      return hecho()
    },
    apuntar(id, fecha, valor) {
      c.tarjetas = c.tarjetas.map((t) => {
        if (t.id !== id) return t
        const apuntes = new Map(t.apuntes)
        if (valor === null) apuntes.delete(fecha)
        else apuntes.set(fecha, valor)
        return { ...t, apuntes }
      })
      return hecho()
    },
    ordenarTarjetas(orden) {
      orden.forEach((x, i) => {
        if ('habito' in x) c.habitos = c.habitos.map((h) => (h.id === x.habito ? { ...h, sitio: i + 1 } : h))
        else c.tarjetas = c.tarjetas.map((t) => (t.id === x.suelta ? { ...t, orden: i + 1 } : t))
      })
      return hecho()
    },
    guardarAnimo(a) {
      const animos = new Map(c.animos)
      if (a.animo === null && a.energia === null && !a.nota) animos.delete(a.fecha)
      else animos.set(a.fecha, a)
      c.animos = animos
      return hecho()
    },
    guardarPendientes(lista, eventos = []) {
      for (const e of eventos) c.eventos = poner(c.eventos, { ...e, id: null })[0]
      const guardados = lista.map((p) => ({ ...p, id: p.id ?? siguiente++ }))
      const nuevos = new Map(guardados.map((p) => [p.id, p]))
      c.pendientes = [...c.pendientes.map((p) => nuevos.get(p.id) ?? p), ...guardados.filter((p) => !c.pendientes.some((x) => x.id === p.id))]
      return hecho()
    },
    borrarPendiente(id) {
      c.pendientes = c.pendientes.filter((p) => p.id !== id)
      return hecho()
    },
    ajustar(clave, valor) {
      const ajustes = new Map(c.ajustes)
      if (valor === null) ajustes.delete(clave)
      else ajustes.set(clave, valor)
      c.ajustes = ajustes
      return hecho()
    },
    guardarEvento(e) {
      const [lista, id] = poner(c.eventos, e)
      c.eventos = lista
      return Promise.resolve(id)
    },
    borrarEvento(id) {
      c.eventos = c.eventos.filter((e) => e.id !== id)
      return hecho()
    },
    guardarVacaciones(v) {
      const [lista, id] = poner(c.vacaciones, v)
      c.vacaciones = lista.sort((a, b) => (a.desde < b.desde ? -1 : 1))
      return Promise.resolve(id)
    },
    borrarVacaciones(id) {
      c.vacaciones = c.vacaciones.filter((v) => v.id !== id)
      return hecho()
    },
    pasarACalendario(pendiente, evento) {
      c.pendientes = c.pendientes.filter((p) => p.id !== pendiente)
      return this.guardarEvento({ ...evento, id: null })
    },
    volverAPendiente(evento, pendiente) {
      c.eventos = c.eventos.filter((e) => e.id !== evento)
      return this.guardarPendientes([{ ...pendiente, id: null }])
    },
    guardarMovimiento(m) {
      const [lista, id] = poner(c.movimientos, m)
      c.movimientos = lista
      return Promise.resolve(id)
    },
    borrarMovimiento(id) {
      c.movimientos = c.movimientos.filter((m) => m.id !== id)
      return hecho()
    },
    guardarCategoria(x) {
      const [lista, id] = poner(c.categorias, x)
      c.categorias = lista
      return Promise.resolve(id)
    },
    borrarCategoria(id) {
      c.categorias = c.categorias.filter((x) => x.id !== id)
      c.movimientos = c.movimientos.map((m) => (m.categoriaId === id ? { ...m, categoriaId: null } : m))
      return hecho()
    },
    ponerLimite(l) {
      c.limites = [...c.limites.filter((x) => x.desde !== l.desde), l].sort((a, b) => (a.desde < b.desde ? -1 : 1))
      return hecho()
    },
    guardarObjetivo(o) {
      const [lista, id] = poner(c.objetivos, { ...o, pasos: o.pasos.map((p) => ({ ...p, id: p.id ?? siguiente++ })) })
      c.objetivos = lista
      return Promise.resolve(id)
    },
    borrarObjetivo(id) {
      c.objetivos = c.objetivos.filter((o) => o.id !== id)
      return hecho()
    },
    ordenarObjetivos(orden) {
      c.objetivos = [...c.objetivos].sort((a, b) => orden.indexOf(a.id) - orden.indexOf(b.id))
      return hecho()
    },
    marcarPaso(id, dia) {
      c.objetivos = c.objetivos.map((o) => ({ ...o, pasos: o.pasos.map((p) => (p.id === id ? { ...p, hecho: dia } : p)) }))
      return hecho()
    },
    guardarLista(l) {
      const [listas, id] = poner(c.listas, { ...l, propios: l.propios.map((p) => ({ ...p, id: p.id ?? siguiente++ })) })
      c.listas = listas
      return Promise.resolve(id)
    },
    borrarLista(id) {
      const suyos = new Set(c.listas.find((l) => l.id === id)?.propios.map((p) => p.id))
      c.listas = c.listas.filter((l) => l.id !== id)
      c.elementos = c.elementos.filter((e) => e.listaId !== id).map((e) => ({ ...e, valores: Object.fromEntries(Object.entries(e.valores).filter(([campo]) => !suyos.has(Number(campo)))) }))
      return hecho()
    },
    ordenarListas(orden) {
      c.listas = c.listas.map((l) => ({ ...l, orden: orden.includes(l.id) ? orden.indexOf(l.id) + 1 : l.orden })).sort((a, b) => a.orden - b.orden || a.id - b.id)
      return hecho()
    },
    async duplicarLista(id, nombre, creada, conElementos) {
      const l = c.listas.find((x) => x.id === id)
      if (!l) throw new Error('Esa lista ya no existe.')
      const nueva = await this.guardarLista({ ...l, id: null, nombre, creada, archivada: false, propios: l.propios.map((p) => ({ ...p, id: null })) })
      const copia = c.listas.find((x) => x.id === nueva)!
      const pareja = new Map(l.propios.map((p, i) => [p.id, copia.propios[i]!.id]))
      if (conElementos) await this.guardarElementos(c.elementos.filter((e) => e.listaId === id).map((e) => ({
        ...e, id: null, listaId: nueva, valores: Object.fromEntries(Object.entries(e.valores).flatMap(([campo, v]) => (pareja.has(Number(campo)) ? [[pareja.get(Number(campo))!, v]] : []))),
      })))
      c.listas = [...c.listas].sort((a, b) => a.orden - b.orden || a.id - b.id)
      return nueva
    },
    guardarElementos(elementos) {
      const guardados = elementos.map((e) => ({ ...e, id: e.id ?? siguiente++ }))
      const nuevos = new Map(guardados.map((e) => [e.id, e]))
      const habia = new Set(c.elementos.map((e) => e.id))
      c.elementos = [...c.elementos.map((e) => nuevos.get(e.id) ?? e), ...guardados.filter((e) => !habia.has(e.id))]
      return Promise.resolve(guardados.map((e) => e.id))
    },
    borrarElementos(ids) {
      const fuera = new Set(ids)
      c.elementos = c.elementos.filter((e) => !fuera.has(e.id))
      return hecho()
    },
    ordenarElementos(orden) {
      const sitio = new Map(orden.map((id, i) => [id, i + 1]))
      c.elementos = c.elementos.map((e) => ({ ...e, orden: sitio.get(e.id) ?? e.orden }))
      return hecho()
    },
    reponer(lista, elementos) {
      if (lista) c.listas = [...c.listas, lista].sort((a, b) => a.orden - b.orden || a.id - b.id)
      c.elementos = [...c.elementos, ...elementos].sort((a, b) => a.id - b.id)
      return hecho()
    },
    exportarCsv: noDisponible,
    abrirEnlace: noDisponible,
    listarCopias: () => Promise.resolve([]),
    listarSegunda: () => Promise.resolve([]),
    porReconectar: () => Promise.resolve({ nombres: c.calendarios.map((x) => x.nombre), sinNombre: 0 }),
    restaurarCopia: noDisponible,
    estadoCopias: () => Promise.resolve({ ruta: '/home/ejemplo/Lumbre/copias', ultima: '2026-12-30', cuantas: 14, segunda: { clase: 'sin_elegir', ruta: null, detalle: null, ultima: null, cuantas: 0 } }),
    copiarAhora: noDisponible,
    elegirSegunda: noDisponible,
    usarSegunda: noDisponible,
    alCambiarCopias: () => () => undefined,
    conectarGoogle: noDisponible,
    cambiarEnlaceGoogle: noDisponible,
    editarGoogle(calendario) {
      c.calendarios = c.calendarios.map((x) => (x.id === calendario.id ? calendario : x))
      return hecho()
    },
    quitarGoogle(id) {
      c.calendarios = c.calendarios.filter((x) => x.id !== id)
      c.ocultos = c.ocultos.filter((x) => x.calendarioId !== id)
      return hecho()
    },
    actualizarGoogle: () => Promise.resolve({ actualizado: Date.now() }),
    leerGoogle: (id) => Promise.resolve(new TextEncoder().encode(ics(id)).buffer),
    estadoGoogle: () => Promise.resolve(c.calendarios.map((x) => [x.id, Date.now()])),
    ocultarGoogle(oculto) {
      const id = siguiente++
      c.ocultos = [...c.ocultos, { ...oculto, id }]
      return Promise.resolve(id)
    },
    recuperarGoogle(id) {
      c.ocultos = c.ocultos.filter((x) => x.id !== id)
      return hecho()
    },
    exportar: noDisponible,
    importar: noDisponible,
    empezarDeCero: noDisponible,
    lugar: () => Promise.resolve(null),
    abrirCarpeta: noDisponible,
    mudanzaVista: () => Promise.resolve(),
    aceptar: noDisponible,
    salir: noDisponible,
    reintentar: noDisponible,
  }
}
