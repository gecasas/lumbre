import type { Habito } from '../habitos/tipos'
import { CONTENIDO_VACIO, type Contenido, type Datos } from './datos'

/** Datos que viven en la página y se pierden al cerrarla: para `npm run dev`, las capturas y los tests. */
export function crearDatosEnMemoria(inicial: Partial<Contenido> = {}): Datos {
  const c: Contenido = { ...CONTENIDO_VACIO, ...inicial }
  let siguiente = 1 + Math.max(0, ...[c.habitos, c.pausas, c.tarjetas, c.pendientes, c.eventos, c.vacaciones, c.movimientos, c.categorias, c.objetivos, c.objetivos.flatMap((o) => o.pasos)].flatMap((l) => l.map((x) => x.id)))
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
  const noDisponible = () => Promise.reject(new Error('Esto solo funciona en la app de escritorio.'))
  return {
    cargar: () => Promise.resolve({ clase: 'lista', ...c, avisoCopia: null }),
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
    listarCopias: () => Promise.resolve([]),
    restaurarCopia: noDisponible,
    exportar: noDisponible,
    importar: noDisponible,
    empezarDeCero: noDisponible,
  }
}
