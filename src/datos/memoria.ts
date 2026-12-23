import type { Habito, Pausa } from '../habitos/tipos'
import type { Datos } from './datos'

/** Datos que viven en la página y se pierden al cerrarla: para `npm run dev`, las capturas y los tests. */
export function crearDatosEnMemoria(habitosIniciales: Habito[] = [], pausasIniciales: Pausa[] = []): Datos {
  let habitos = habitosIniciales
  let pausas = pausasIniciales
  let siguiente = 1 + Math.max(0, ...habitos.map((h) => h.id), ...pausas.map((p) => p.id))
  const cambiar = (id: number, f: (h: Habito) => Habito) => {
    habitos = habitos.map((h) => (h.id === id ? f(h) : h))
    return Promise.resolve()
  }
  const noDisponible = () => Promise.reject(new Error('Esto solo funciona en la app de escritorio.'))
  return {
    cargar: () => Promise.resolve({ clase: 'lista', habitos, pausas, avisoCopia: null }),
    crearHabito({ tipo, datos, config, registros }) {
      const id = siguiente++
      habitos = [...habitos, { id, tipo, orden: id, ...datos, configs: [config], registros: new Map(registros), noHechos: new Set() }]
      return Promise.resolve(id)
    },
    editarHabito: (id, { datos, inicio, config }) =>
      cambiar(id, (h) => {
        let configs = [...h.configs]
        if (inicio) configs[0] = { ...configs[0]!, desde: inicio }
        if (config) configs = [...configs.filter((c) => c.desde !== config.desde), config].sort((a, b) => (a.desde < b.desde ? -1 : 1))
        return { ...h, ...datos, configs }
      }),
    borrarHabito(id) {
      habitos = habitos.filter((h) => h.id !== id)
      return Promise.resolve()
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
      pausas = [...pausas.filter((p) => !fuera.has(p.id)), ...nuevas].sort((a, b) => (a.desde < b.desde ? -1 : 1))
      return Promise.resolve()
    },
    listarCopias: () => Promise.resolve([]),
    restaurarCopia: noDisponible,
    exportar: noDisponible,
    importar: noDisponible,
    empezarDeCero: noDisponible,
  }
}
