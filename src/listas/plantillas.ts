import type { Fecha } from '../reloj/fechas'
import type { CampoFijo, IconoLista, Lista, ListaGuardada, TipoCampo } from './tipos'

export interface Plantilla {
  id: string
  nombre: string
  nota: string
  icono: IconoLista
  color: string
  escala: Lista['escala']
  estados: readonly [pendiente: string, curso: string, hecho: string]
  campos: readonly CampoFijo[]
  propios: readonly { nombre: string; tipo: TipoCampo; opciones?: readonly string[] }[]
}

export const PLANTILLAS: readonly Plantilla[] = [
  {
    id: 'peliculas', nombre: 'Películas', nota: 'Las vistas y las que faltan', icono: 'cine', color: 'coral', escala: 'estrellas', estados: ['Quiero verla', '', 'Vista'],
    campos: ['estado', 'nota', 'hecho', 'favorito', 'comentario', 'etiquetas'], propios: [{ nombre: 'Dónde la vi', tipo: 'opciones', opciones: ['En el cine', 'En casa'] }],
  },
  {
    id: 'series', nombre: 'Series', nota: 'Y por qué temporada vas', icono: 'tele', color: 'azul', escala: 'estrellas', estados: ['Quiero verla', 'Viéndola', 'Vista'],
    campos: ['estado', 'nota', 'hecho', 'favorito', 'comentario', 'etiquetas'], propios: [{ nombre: 'Temporada', tipo: 'numero' }],
  },
  {
    id: 'libros', nombre: 'Libros', nota: 'Con su autor y tu opinión', icono: 'libro', color: 'ambar', escala: 'estrellas', estados: ['Quiero leerlo', 'Leyéndolo', 'Leído'],
    campos: ['estado', 'nota', 'hecho', 'favorito', 'comentario', 'etiquetas'], propios: [{ nombre: 'Autor', tipo: 'texto' }],
  },
  {
    id: 'videojuegos', nombre: 'Videojuegos', nota: 'Pendientes, a medias y terminados', icono: 'mando', color: 'menta', escala: 'diez', estados: ['Quiero jugarlo', 'Jugando', 'Terminado'],
    campos: ['estado', 'nota', 'hecho', 'favorito', 'comentario', 'precio'], propios: [{ nombre: 'Plataforma', tipo: 'opciones', opciones: ['PC', 'PlayStation', 'Xbox', 'Switch', 'Móvil'] }],
  },
  {
    id: 'comer', nombre: 'Sitios para comer', nota: 'Dónde, cuánto y si repetirías', icono: 'cubiertos', color: 'lima', escala: 'diez', estados: ['Quiero ir', '', 'He ido'],
    campos: ['estado', 'nota', 'hecho', 'favorito', 'comentario', 'ubicacion', 'precio', 'etiquetas'], propios: [{ nombre: 'Qué pedir', tipo: 'texto' }],
  },
  {
    id: 'lugares', nombre: 'Lugares y viajes', nota: 'Donde has estado y donde irás', icono: 'maleta', color: 'cielo', escala: 'estrellas', estados: ['Quiero ir', '', 'He ido'],
    campos: ['estado', 'nota', 'hecho', 'favorito', 'comentario', 'ubicacion', 'enlace', 'etiquetas'], propios: [],
  },
  {
    id: 'regalos', nombre: 'Ideas de regalo', nota: 'Para no pensar en diciembre', icono: 'regalo', color: 'rosa', escala: 'estrellas', estados: ['Idea', 'Comprado', 'Regalado'],
    campos: ['estado', 'hecho', 'comentario', 'precio', 'enlace'], propios: [{ nombre: 'Para quién', tipo: 'texto' }],
  },
  {
    id: 'blanco', nombre: 'En blanco', nota: 'Tú decides qué lleva', icono: 'papel', color: 'arena', escala: 'estrellas', estados: ['Pendiente', '', 'Hecho'],
    campos: ['comentario'], propios: [],
  },
]

/** La lista que saldría de esa plantilla, aún sin guardar. */
export function dePlantilla(p: Plantilla, orden: number, hoy: Fecha): ListaGuardada {
  const [estadoPendiente, estadoCurso, estadoHecho] = p.estados
  return {
    id: null, nombre: p.id === 'blanco' ? '' : p.nombre, icono: p.icono, color: p.color, orden, archivada: false, creada: hoy,
    escala: p.escala, estadoPendiente, estadoCurso, estadoHecho, alAnadir: 'pendiente', vista: 'compacta', ordenar: 'apuntado', alReves: false,
    campos: [...p.campos], propios: p.propios.map((c) => ({ id: null, nombre: c.nombre, tipo: c.tipo, opciones: [...(c.opciones ?? [])], activo: true })),
  }
}

/** Qué se escribe en cada clase de lista. Lo dice su icono: vale también para las que no salieron de una plantilla. */
const PISTAS: Readonly<Record<IconoLista, readonly [pedir: string, vacia: string, ejemplos: readonly string[]]>> = {
  cine: ['Una película', 'La próxima vez que alguien pregunte «¿qué vemos?», la respuesta estará aquí.', ['Volver', 'El viaje de Chihiro', 'Campeones']],
  tele: ['Una serie', 'Apunta la que te recomendaron ayer, antes de que se te olvide.', ['Patria', 'The Bear', 'El Ministerio del Tiempo']],
  libro: ['Un libro', 'Empieza por el último que te gustó. O por el que lleva meses en la mesilla.', ['Nada', 'La sombra del viento', 'Los girasoles ciegos']],
  mando: ['Un juego', 'Los terminados, los que esperan y ese que nunca acabas.', ['Blasphemous', 'Hollow Knight', 'Stardew Valley']],
  cubiertos: ['Un sitio', 'Aquel bar de la ración perfecta merece estar escrito en alguna parte.', ['La freiduría del puerto', 'El japonés de la esquina', 'Desayuno en la plaza']],
  maleta: ['Un lugar', 'Un pueblo a media hora también cuenta como viaje.', ['Ronda', 'Lisboa', 'El Caminito del Rey']],
  regalo: ['Una idea', 'Cuando alguien diga «qué bonito», apúntalo aquí y hazte el despistado.', ['Taza de cerámica', 'Entradas para un concierto', 'Aquel libro que mencionó']],
  papel: ['Algo que recordar', 'Lo que quieras no olvidar. Escribe lo primero y ya le darás forma.', ['Lo primero que se te ocurra', 'Algo que te contaron', 'Una cosa por probar']],
  musica: ['Un disco o un concierto', 'Lo que suena en bucle estos días, para reencontrarlo dentro de un año.', ['El mal querer', 'Omega', 'Un concierto de verano']],
  copa: ['Algo de beber', 'El vino de aquella cena tenía un nombre. La próxima vez lo sabrás.', ['Moscatel de Málaga', 'Un vermut de barrio', 'Café de especialidad']],
  planta: ['Una planta', 'Quién vive en casa y qué le sienta bien.', ['Jazmín', 'Potos del salón', 'Albahaca']],
  corazon: ['Algo que te gusta', 'Cosas buenas, para los días en que cuesta acordarse.', ['El primer café', 'Una llamada larga', 'Volver andando']],
  bombilla: ['Una idea', 'Las buenas llegan en la ducha. Escríbelas al salir.', ['Un nombre para el proyecto', 'Algo que construir', 'Una pregunta']],
  casa: ['Algo de casa', 'Lo que falta, lo que hay que arreglar o lo que quedaría bien en esa pared.', ['Lámpara del pasillo', 'Arreglar la persiana', 'Estantería']],
}
export function pistasDe(icono: string): { pedir: string; vacia: string; ejemplos: readonly string[] } {
  const [pedir, vacia, ejemplos] = PISTAS[icono as IconoLista] ?? PISTAS.papel
  return { pedir, vacia, ejemplos }
}
