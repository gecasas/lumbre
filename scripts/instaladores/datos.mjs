// Datos inventados para la versión anterior, y cómo comprobar que siguen iguales después de actualizar.
import { DatabaseSync } from 'node:sqlite'

const dia = (hace) => {
  const d = new Date()
  d.setHours(12, 0, 0, 0)
  d.setDate(d.getDate() - hace)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const dias = (desde, hasta) => Array.from({ length: desde - hasta + 1 }, (_, i) => dia(desde - i))

/** Con las mismas órdenes que da la interfaz, para que lo guarde la versión anterior y no la prueba. */
export async function llenar(app, version) {
  const ordenes = []
  const pedir = (orden, datos) => ordenes.push([orden, datos])
  const habito = (nombre, tipo, color, meta, registros, mas = {}) => pedir('crear_habito', { nuevo: {
    tipo, datos: { nombre, color, unidad: '', paso: 100, enRueda: true, enTarjeta: false, ...mas }, config: { desde: dia(120), activo: true, dias: 127, margen: 1, meta }, registros,
  } })
  habito('Gimnasio «José»', 'si_no', 'coral', 100, dias(100, 1).filter((_, i) => i !== 40).map((d) => [d, 100]))
  habito('Leer antes de dormir', 'si_no', 'menta', 100, dias(6, 1).map((d) => [d, 100]))
  habito('Bollería', 'dejar', 'ambar', 100, [[dia(31), 100]])
  habito('Café', 'contador', 'cielo', 200, dias(20, 0).map((d) => [d, 200]), { unidad: 'tazas', enTarjeta: true })
  // Los de la plantilla son del 1 al 5; el sexto es el gimnasio.
  pedir('no_hecho', { id: 7, fecha: dia(9) })
  pedir('editar_habito', { id: 7, cambios: { config: { desde: dia(3), activo: true, dias: 127, margen: 2, meta: 100 } } })
  pedir('cambiar_pausas', { cambio: { guardar: [{ id: null, desde: dia(80), hasta: dia(74), motivo: 'viaje', nota: 'Al norte' }], borrar: [] } })
  pedir('crear_tarjeta', { datos: { nombre: 'Peso', color: 'arena', unidad: 'kg', paso: 10, archivada: false } })
  dias(10, 0).forEach((d, i) => {
    pedir('apuntar', { id: 1, fecha: d, valor: 7000 + i })
    pedir('guardar_animo', { animo: { fecha: d, animo: (i % 5) + 1, energia: i % 2 ? null : 3, nota: i % 3 ? '' : 'Día «raro», con ñ y 🙂' } })
  })
  pedir('guardar_pendientes', { lista: [{ id: null, texto: 'Ordenar el trastero', fecha: null, hora: null, hecho: null }, { id: null, texto: 'Devolver el libro', fecha: null, hora: null, hecho: dia(2) }], eventos: [] })
  pedir('guardar_evento', { evento: { id: null, titulo: 'Dentista', clase: 'cita', fecha: dia(-6), hora: '16:30', minutos: 60, nota: 'Llevar la tarjeta', tarea: null } })
  pedir('guardar_evento', { evento: { id: null, titulo: 'Renovar el carné', clase: 'evento', fecha: dia(2), hora: null, minutos: null, nota: '', tarea: 'pendiente' } })
  pedir('guardar_categoria', { categoria: { id: null, nombre: 'Comida', color: 'menta', archivada: false } })
  pedir('guardar_movimiento', { movimiento: { id: null, fecha: dia(1), concepto: 'Compra', centimos: -1999, categoriaId: 1 } })
  pedir('guardar_movimiento', { movimiento: { id: null, fecha: dia(5), concepto: 'Nómina', centimos: 123456, categoriaId: null } })
  pedir('poner_limite', { limite: { desde: `${dia(0).slice(0, 7)}-01`, centimos: 75000 } })
  pedir('guardar_objetivo', { objetivo: { id: null, nombre: 'Correr 10 km', color: 'coral', nota: 'Sin prisa', archivado: false, pasos: ['Correr 2 km', 'Correr 5 km', 'Correr los 10'].map((texto, i) => ({ id: null, texto, hecho: i ? null : dia(12) })) } })
  pedir('ajustar', { clave: 'bloque.rueda', valor: 'no' })
  if (version === '0.5.1') {
    // La 0.5.1 no tenía estilos. Una copia de otra versión sí puede traer uno de los retirados.
    pedir('ajustar', { clave: 'estilo', valor: 'terminal' })
  } else {
    pedir('guardar_vacaciones', { vacaciones: { id: null, nombre: 'Playa', desde: dia(-20), hasta: dia(-27) } })
    pedir('ajustar', { clave: 'cumpleanos', valor: '03-14' })
    pedir('ajustar', { clave: 'estilo', valor: 'editorial' })
    pedir('ajustar', { clave: 'colores', valor: 'azulejo' })
  }
  await app.evaluar(`(async () => { for (const [orden, datos] of ${JSON.stringify(ordenes)}) await window.__TAURI_INTERNALS__.invoke(orden, datos).catch((e) => { throw new Error(orden + ': ' + e) }) })()`)
}

/** Todas las tablas, fila a fila y con sus números internos. */
export function volcado(ruta) {
  const base = new DatabaseSync(ruta, { readOnly: true })
  const tablas = base.prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name`).all().map((t) => t.name)
  const todo = Object.fromEntries(tablas.map((t) => [t, base.prepare(`SELECT * FROM "${t}"`).all().map((f) => Object.values(f))]))
  base.close()
  return todo
}

/** El último parte del tiempo y la memoria de las sorpresas los cambia la app sola. */
const DE_LA_APP = /^(tiempo\.parte|sorpresas?\.)/

/** Qué falta, qué cambia y qué sobra. Si no es `exacta`, puede haber tablas y ajustes nuevos. */
export function comparar(antes, ahora, exacta) {
  const mal = []
  for (const [tabla, filas] of Object.entries(antes)) {
    const mias = (t) => (t ?? []).filter((f) => tabla !== 'ajuste' || exacta || !DE_LA_APP.test(f[0])).map((f) => JSON.stringify(f))
    const [a, b] = [new Set(mias(filas)), new Set(mias(ahora[tabla]))]
    for (const f of a) if (!b.has(f)) mal.push(`falta en ${tabla}: ${f}`)
    if (exacta || tabla !== 'ajuste') for (const f of b) if (!a.has(f)) mal.push(`sobra en ${tabla}: ${f}`)
  }
  return mal
}
