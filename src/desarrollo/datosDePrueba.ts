/**
 * Solo en desarrollo y en la compilación `medir`. Los ejemplos viven en la memoria de la página: no
 * hay ningún camino que los lleve a una base de datos.
 *
 * `?ejemplo=normal|ano|mil|riesgo|ayer|pausa|fuegos|niveles|pocos` en el navegador, o lo mismo en `LUMBRE_ESCENA`.
 */
import { albumDePrueba } from './albumDePrueba'
import type { Evento } from '../calendario/tipos'
import type { Contenido, Datos } from '../datos/datos'
import { calendariosInventados } from './googleDePrueba'
import { crearDatosEnMemoria } from '../datos/memoria'
import { crearDatosTauri } from '../datos/tauri'
import type { Categoria, Movimiento } from '../dinero/tipos'
import { TODOS_LOS_DIAS, UNO, type Config, type Habito, type Pausa, type TipoHabito } from '../habitos/tipos'
import type { Animo, Nivel, Pendiente, Tarjeta } from '../hoy/tipos'
import type { Objetivo } from '../objetivos/tipos'
import { crearListas } from './listasDePrueba'
import { aNumero, diaSemana, fechaLocal, sumarDias, type Fecha } from '../reloj/fechas'

const LABORABLES = 0b0011111

export async function elegirDatos(): Promise<Datos> {
  const enTauri = '__TAURI_INTERNALS__' in window
  let busqueda = location.search
  if (enTauri && import.meta.env.MODE === 'medir') {
    const { invoke } = await import('@tauri-apps/api/core')
    busqueda = await invoke<string>('escena')
  }
  const p = new URLSearchParams(busqueda)
  const ejemplo = p.get('ejemplo')
  if (enTauri && !ejemplo) return crearDatosTauri()
  if (ejemplo === 'vacio') return crearDatosEnMemoria()
  const hoy = p.get('fecha') ?? p.get('reloj')?.slice(0, 10) ?? fechaLocal(new Date())
  // `&estilo=limpio&colores=cal` abre ya con ese aspecto, para las capturas y las medidas.
  // `&preguntar=si` deja sin contestar la pregunta del cumpleaños.
  const ajustes = new Map([['cumpleanos', '12-17'], ...['estilo', 'colores'].flatMap((c) => { const v = p.get(c); return v ? [[c, v] as [string, string]] : [] })] as [string, string][])
  // `&idioma=en` los abre en inglés; lo escrito en ellos sigue en español.
  const idioma = p.get('idioma')
  if (idioma) ajustes.set('idioma', idioma)
  if (p.get('preguntar')) ajustes.delete('cumpleanos')
  // `&album=medias` trae cinco avisos pendientes; `&album=completo`, todo visto.
  const album = p.get('album')
  if (album === 'medias' || album === 'completo') for (const [c, v] of albumDePrueba(album)) ajustes.set(c, v)
  // `&google=si` añade calendarios inventados.
  const google = p.get('google') ? calendariosInventados(hoy) : []
  return crearDatosEnMemoria({ ...contenidoDeEjemplo(ejemplo ?? 'normal', hoy), ajustes, calendarios: google.map((c, i) => ({ id: i + 1, clave: c.id, nombre: c.nombre, color: c.color, visible: true })) }, (id) => google[id - 1]?.ics ?? '')
}
export function contenidoDeEjemplo(ejemplo: string, hoy: Fecha): Partial<Contenido> {
  const [habitos, pausas] = ejemplo === 'ano' || ejemplo === 'mil' ? crearAno(hoy) : crearEjemplo(ejemplo, hoy)
  return { habitos, pausas, ...(ejemplo === 'pocos' ? {} : { ...crearResto(hoy, ejemplo === 'ano' || ejemplo === 'mil' ? 365 : 40), ...crearListas(hoy, ejemplo === 'mil' ? 1000 - 21 : 0) }) }
}

interface Receta {
  nombre: string
  tipo?: TipoHabito
  color: string
  /** Días de racha hasta ayer. */
  racha: number
  dias?: number
  margen?: Config['margen']
  meta?: number
  paso?: number
  unidad?: string
  /** Valor de hoy, si ya hay. */
  hoy?: number
  /** Días seguidos sin hacer justo antes de hoy. */
  fallos?: number
  /** Ya se contestó «No lo hice» por ayer. */
  contestado?: boolean
}

function crearEjemplo(ejemplo: string, hoy: Fecha): [Habito[], Pausa[]] {
  const receta = (r: Receta, i: number): Habito => {
    const { tipo = 'si_no', dias = TODOS_LOS_DIAS, margen = 0, meta = UNO, fallos = 0 } = r
    const registros = new Map<Fecha, number>()
    const toca = (f: Fecha) => ((dias >> diaSemana(aNumero(f))) & 1) === 1
    let dia = sumarDias(hoy, -1 - fallos)
    if (tipo === 'dejar') registros.set(sumarDias(hoy, -r.racha - (r.hoy ? 0 : 1)), UNO)
    else {
      for (let n = 0; n < r.racha; dia = sumarDias(dia, -1)) if (toca(dia)) registros.set(dia, meta + (n++ % 4 === 3 ? (r.paso ?? 0) : 0))
      // Antes de la racha, tres días sueltos y un hueco: así «Mejor» no coincide siempre.
      for (let n = 0; n < 12; n++) if (n % 5 > 1) registros.set(sumarDias(dia, -4 - n), meta)
      if (r.hoy) registros.set(hoy, r.hoy)
    }
    return {
      id: i + 1, orden: i, tipo, sitio: r.unidad ? i : null, enTarjeta: r.unidad !== undefined, nombre: r.nombre, color: r.color, unidad: r.unidad ?? '', paso: r.paso ?? UNO, enRueda: true,
      configs: [{ desde: sumarDias(dia, tipo === 'dejar' ? -r.racha - 60 : -30), activo: true, dias, margen, meta }],
      registros, noHechos: new Set(r.contestado ? [sumarDias(hoy, -1)] : []),
    }
  }
  const agua: Receta = { nombre: 'Beber agua', tipo: 'contador', color: 'cielo', racha: 8, meta: 800, unidad: 'vasos', hoy: 500 }
  const sueno: Receta = { nombre: 'Dormir', tipo: 'cantidad', color: 'azul', racha: 3, meta: 750, paso: 50, unidad: 'h', hoy: 800, margen: 1 }
  const lectura: Receta = { nombre: 'Leer', tipo: 'cantidad', color: 'arena', racha: 41, meta: 2000, paso: 500, unidad: 'páginas', hoy: 1000 }
  const bolleria: Receta = { nombre: 'Bollería', tipo: 'dejar', color: 'ambar', racha: 112 }
  const pantalla: Receta = { nombre: 'Móvil en la cama', tipo: 'dejar', color: 'rosa', racha: 5 }
  const gimnasio: Receta = { nombre: 'Gimnasio', color: 'coral', racha: 16, dias: LABORABLES, margen: 2, hoy: UNO }
  const estudiar: Receta = { nombre: 'Estudiar una hora', color: 'menta', racha: 34, dias: LABORABLES, margen: 1, hoy: UNO }
  const estirar: Receta = { nombre: 'Estirar al despertar', color: 'lima', racha: 6 }
  const base = [gimnasio, estudiar, estirar, agua, sueno, lectura, bolleria, pantalla]
  const pausa = (desde: number, hasta: number | null, motivo: Pausa['motivo'], nota = ''): Pausa => ({
    id: 100 - desde, desde: sumarDias(hoy, desde), hasta: hasta === null ? null : sumarDias(hoy, hasta), motivo, nota,
  })
  const crear = (lista: Receta[]) => lista.map(receta)
  switch (ejemplo) {
    case 'riesgo':
      return [crear([{ ...gimnasio, hoy: 0, fallos: 2, dias: TODOS_LOS_DIAS, racha: 48, contestado: true }, { ...estudiar, dias: TODOS_LOS_DIAS, hoy: 0, fallos: 1, contestado: true }, estirar, agua, sueno, lectura, bolleria]), []]
    // A un día de cada fuego nuevo, y uno de «dejar algo» que lo estrena hoy.
    case 'niveles':
      return [crear([...[0, 2, 6, 13, 29, 99, 364].map((racha, i): Receta => ({ nombre: `Hábito de ${racha} días`, color: ['coral', 'menta', 'lima', 'cielo', 'azul', 'arena', 'ambar'][i]!, racha })),
        { ...agua, racha: 6, hoy: 700 }, { ...lectura, racha: 40, hoy: 1500 }, { ...bolleria, racha: 6 }]), []]
    case 'ayer':
      return [crear([{ ...gimnasio, dias: TODOS_LOS_DIAS, margen: 0, racha: 32, fallos: 1, hoy: 0 }, estudiar, estirar, { ...agua, racha: 15, fallos: 1 }, sueno, lectura, bolleria]), []]
    case 'pausa':
      // El mismo historial que un día normal: lo marcado desde que empezó la pausa sigue sumando.
      return [crear(base.map((r) => ({ ...r, hoy: 0 }))), [pausa(-3, null, 'viaje', 'Viaje a Granada'), pausa(-90, -80, 'vacaciones')]]
    case 'pocos':
      return [crear([{ ...estirar, racha: 2 }, { ...agua, racha: 3 }]).map((h) => ({ ...h, configs: [{ ...h.configs[0]!, desde: sumarDias(hoy, -3) }] })), []]
    case 'fuegos':
      return [crear([1, 3, 7, 14, 30, 100, 365].flatMap((n, i) => [
        { nombre: `${n} ${n === 1 ? 'día' : 'días'}, hecho`, color: ['ambar', 'coral', 'arena', 'rosa', 'coral', 'menta', 'cielo'][i]!, racha: n - 1, hoy: UNO, contestado: true },
        { nombre: `${n} ${n === 1 ? 'día' : 'días'}, sin marcar hoy`, color: 'arena', racha: n },
      ])), []]
    default:
      return [crear(base), [pausa(-90, -80, 'vacaciones')]]
  }
}

/** Siempre lo mismo para el mismo número: las capturas se pueden comparar. */
const azar = (n: number): number => {
  const x = Math.sin(n * 12.9898 + 4.1) * 43758.5453
  return x - Math.floor(x)
}

/** Lo que no son hábitos, durante los últimos `dias`. */
function crearResto(hoy: Fecha, dias: number): Partial<Contenido> {
  const animos = new Map<Fecha, Animo>()
  const cafes = new Map<Fecha, number>()
  const notas = ['Entrega acabada, por fin', '', '', 'He dormido fatal', '', 'Paseo por el puerto', '']
  for (let i = dias; i >= 1; i--) {
    const fecha = sumarDias(hoy, -i)
    const nivel = (k: number) => Math.min(5, 1 + Math.floor(1 + azar(i * 7 + k) * 4 + Math.sin(i / 9) * 0.8)) as Nivel
    if (azar(i) > 0.12) animos.set(fecha, { fecha, animo: nivel(1), energia: nivel(2), nota: notas[i % 7]! })
    if (azar(i * 3) > 0.15) cafes.set(fecha, Math.floor(azar(i * 5) * 4) * UNO)
  }
  animos.set(hoy, { fecha: hoy, animo: 4, energia: 3, nota: '' })
  const tarjetas: Tarjeta[] = [{ id: 501, orden: 90, nombre: 'Café', color: 'coral', unidad: 'tazas', paso: UNO, archivada: false, apuntes: cafes }]
  const p = (id: number, texto: string, fecha: number | null = null, hora: string | null = null, hecho = false): Pendiente => ({
    id, texto, hora, fecha: fecha === null ? null : sumarDias(hoy, fecha), hecho: hecho ? hoy : null,
  })
  const pendientes = [p(601, 'Pedir cita para el pelo'), p(603, 'Ordenar el trastero'), p(604, 'Mirar un monitor de segunda mano'), p(605, 'Devolver el libro', null, null, true)]
  return { animos, tarjetas, pendientes, ...crearFase4(hoy, dias) }
}

/** Eventos, cuentas y objetivos: con `dias` de historia y un par de meses por delante. */
function crearFase4(hoy: Fecha, dias: number): Pick<Contenido, 'eventos' | 'vacaciones' | 'movimientos' | 'categorias' | 'limites' | 'objetivos'> {
  let id = 1000
  const ev = (d: number, titulo: string, clase: Evento['clase'] = 'evento', hora: string | null = null, minutos = 60, nota = '', tarea: Evento['tarea'] = null): Evento => ({ id: id++, titulo, clase, fecha: sumarDias(hoy, d), hora, minutos: hora ? minutos : null, nota, tarea })
  const eventos = [
    ev(0, 'Tutoría del proyecto', 'evento', '18:00', 45), ev(1, 'Cena en casa de los abuelos', 'evento', '21:00', 180), ev(-1, 'Comprar los regalos', 'evento', '17:30', 120), ev(-2, 'Revisión de Bases de datos', 'examen', '09:00', 90),
    ev(6, 'Dentista', 'cita', '16:30', 60, 'Llevar la radiografía'), ev(8, 'Nochevieja', 'evento', '22:00', 240), ev(8, 'Recoger el traje', 'evento', '12:00', 30), ev(8, 'Llamar al casero', 'evento', '10:00', 30), ev(8, 'Compra para la cena', 'evento', '11:00'), ev(8, 'Vuelta en bici', 'evento', '08:30', 90),
    ev(-1, 'Reunión del grupo', 'evento', '18:30', 60), ev(-1, 'Llamada con Marta', 'evento', '18:45', 30), ev(2, 'Comida de Navidad'), ev(23, 'Práctica de Redes', 'entrega'), ev(26, 'Examen de Redes', 'examen', '10:00', 120), ev(29, 'Examen de Sistemas', 'examen', '09:00', 180), ev(33, 'Revisión del coche', 'cita', '08:30'),
    ev(-2, 'Renovar el carné de la biblioteca', 'evento', null, 0, '', 'pendiente'), ev(-9, 'Llamar al seguro', 'evento', '12:00', 60, '', 'pendiente'), ev(-4, 'Comprar pilas', 'evento', null, 0, '', 'hecha'),
  ]
  const titulos: [string, Evento['clase'], string | null][] = [['Tutoría', 'evento', '12:00'], ['Entrega de ejercicios', 'entrega', null], ['Examen parcial', 'examen', '09:00'], ['Peluquería', 'cita', '17:00'], ['Cena con amigos', 'evento', '21:30']]
  for (let i = 5; i < dias; i++) if (azar(i * 17) > 0.55) eventos.push(ev(-i, ...titulos[Math.floor(azar(i * 19) * 5)]!))

  const nombres: [string, string][] = [['Comida', 'menta'], ['Casa', 'arena'], ['Transporte', 'cielo'], ['Ocio', 'rosa'], ['Estudios', 'ambar'], ['Nómina', 'lima']]
  const categorias: Categoria[] = nombres.map(([nombre, color], i) => ({ id: 901 + i, nombre, color, archivada: false }))
  const gastos: [string, number, number][] = [['Compra de la semana', 3400, 0], ['Gasolina', 4500, 2], ['Cine', 850, 3], ['Café con apuntes', 260, 3], ['Bonobús', 1220, 2], ['Fotocopias', 430, 4], ['Farmacia', 960, -1]]
  const movimientos: Movimiento[] = []
  const mov = (fecha: Fecha, concepto: string, centimos: number, c: number) => movimientos.push({ id: id++, fecha, concepto, centimos, categoriaId: c < 0 ? null : 901 + c })
  for (let i = dias; i >= 0; i--) {
    const fecha = sumarDias(hoy, -i)
    if (fecha.endsWith('-01')) mov(fecha, 'Alquiler', -28000, 1)
    if (fecha.endsWith('-02')) mov(fecha, 'Media jornada', 62000 + Math.round(azar(i) * 9000), 5)
    if (azar(i * 13) > 0.5) {
      const [concepto, base, c] = gastos[Math.floor(azar(i * 23) * gastos.length)]!
      mov(fecha, concepto, -Math.round(base * (0.7 + azar(i * 29) * 0.7)), c)
    }
  }
  const ob = (nombre: string, color: string, hechos: number, pasos: string[], nota = ''): Objetivo => ({
    id: id++, nombre, color, nota, archivado: false, pasos: pasos.map((texto, i) => ({ id: id++, texto, hecho: i < hechos ? sumarDias(hoy, -20 + i) : null })),
  })
  const objetivos = [
    ob('Aprobar el curso', 'menta', 3, ['Primera evaluación', 'Recuperar Sistemas', 'Apuntarme al proyecto', 'Entregar la práctica de Redes', 'Exámenes de enero', 'Segunda evaluación', 'Presentar el proyecto']),
    ob('Correr 10 km', 'coral', 2, ['Correr 2 km sin parar', 'Correr 4 km', 'Correr 6 km', 'Correr 8 km', 'Correr los 10']),
    ob('Sacarme el B2 de inglés', 'azul', 0, ['Mirar convocatorias', 'Hacer un simulacro', 'Pagar la matrícula'], 'La convocatoria suele salir en febrero'),
    ob('Montar el ordenador', 'arena', 3, ['Elegir piezas', 'Comprarlas', 'Montarlo']),
    ob('Hacer el Camino', 'ambar', 6, ['Elegir la ruta', 'Mirar los trenes', 'Reservar los albergues', 'Comprar la mochila', 'Estrenar las botas', 'Andar 10 km', 'Andar 15 km', 'Andar 20 km con peso', 'Sacar la credencial', 'Hacer la lista', 'Preparar el botiquín', 'Llegar a Santiago']),
  ]
  const vacaciones = [
    { id: id++, nombre: 'Playa', desde: sumarDias(hoy, -127), hasta: sumarDias(hoy, -114) },
    { id: id++, nombre: 'Pueblo', desde: sumarDias(hoy, 3), hasta: sumarDias(hoy, 14) },
  ]
  return { eventos, vacaciones, movimientos, categorias, limites: [{ desde: `${sumarDias(hoy, -dias).slice(0, 7)}-01`, centimos: 75000 }], objetivos }
}

/** Los mismos hábitos con un año entero de registros, con días buenos y malos. */
function crearAno(hoy: Fecha): [Habito[], Pausa[]] {
  const [habitos] = crearEjemplo('normal', hoy)
  const desde = sumarDias(hoy, -364)
  const pausa = (id: number, a: number, b: number, motivo: Pausa['motivo']): Pausa => ({ id, desde: sumarDias(hoy, -a), hasta: sumarDias(hoy, -b), motivo, nota: '' })
  return [
    habitos.map((h) => {
      const c = { ...h.configs[0]!, desde }
      const registros = new Map(h.registros)
      for (let i = 364; i > 45; i--) {
        const fecha = sumarDias(hoy, -i)
        const suerte = azar(i * 11 + h.id) + Math.sin(i / 25) * 0.25
        if (h.tipo === 'dejar') {
          if (suerte > 1.1) registros.set(fecha, UNO)
        } else if (((c.dias >> diaSemana(aNumero(fecha))) & 1) === 1 && suerte > 0.3) registros.set(fecha, h.tipo === 'si_no' || suerte > 0.6 ? c.meta : Math.round(c.meta / 200) * 100)
      }
      return { ...h, configs: [c], registros }
    }),
    [pausa(801, 140, 127, 'vacaciones'), pausa(802, 40, 36, 'viaje')],
  ]
}
