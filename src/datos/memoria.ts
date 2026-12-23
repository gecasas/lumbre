import type { Habito } from '../habitos/tipos'
import type { Contenido, Datos } from './datos'

const VACIO: Contenido = { habitos: [], pausas: [], tarjetas: [], animos: new Map(), pendientes: [], ajustes: new Map() }

/** Datos que viven en la página y se pierden al cerrarla: para `npm run dev`, las capturas y los tests. */
export function crearDatosEnMemoria(inicial: Partial<Contenido> = {}): Datos {
  const c: Contenido = { ...VACIO, ...inicial }
  let siguiente = 1 + Math.max(0, ...[c.habitos, c.pausas, c.tarjetas, c.pendientes].flatMap((l) => l.map((x) => x.id)))
  const hecho = () => Promise.resolve()
  const cambiar = (id: number, f: (h: Habito) => Habito) => {
    c.habitos = c.habitos.map((h) => (h.id === id ? f(h) : h))
    return hecho()
  }
  const ultimoSitio = () => 1 + Math.max(0, ...c.habitos.map((h) => h.sitio ?? 0), ...c.tarjetas.map((t) => t.orden))
  const colocar = (h: Habito): Habito => ({ ...h, sitio: h.enTarjeta ? (h.sitio ?? ultimoSitio()) : null })
  const noDisponible = () => Promise.reject(new Error('Esto solo funciona en la app de escritorio.'))
  return {
    cargar: () => Promise.resolve({ clase: 'lista', ...c, avisoCopia: null }),
    crearHabito({ tipo, datos, config, registros }) {
      const id = siguiente++
      c.habitos = [...c.habitos, colocar({ id, tipo, orden: id, sitio: null, ...datos, configs: [config], registros: new Map(registros), noHechos: new Set() })]
      return Promise.resolve(id)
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
    guardarPendientes(lista) {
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
    listarCopias: () => Promise.resolve([]),
    restaurarCopia: noDisponible,
    exportar: noDisponible,
    importar: noDisponible,
    empezarDeCero: noDisponible,
  }
}
