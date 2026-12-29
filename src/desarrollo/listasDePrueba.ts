/** Listas inventadas para `npm run dev`, las capturas y los tests. Entran con los demás ejemplos: nunca en una base de datos. */
import { dePlantilla, PLANTILLAS } from '../listas/plantillas'
import type { Elemento, Estado, Lista } from '../listas/tipos'
import { sumarDias, type Fecha } from '../reloj/fechas'

/** Nombre, días desde que se apuntó, estado, días desde que se hizo, nota y lo demás. */
type Receta = [nombre: string, apuntado: number, estado?: Estado, hecho?: number | null, nota?: number | null, mas?: Partial<Omit<Elemento, 'valores'>> & { propio?: string }]

const PELIS: Receta[] = [
  ['Volver', 300, 'hecho', 298, 100, { favorito: true, etiquetas: ['drama', 'en familia'], comentario: 'La escena del mercado. Y Carmen Maura escondida debajo de la cama.\nMi madre se rió y lloró, por este orden.', propio: 'En casa' }],
  ['El viaje de Chihiro', 262, 'hecho', 250, 100, { favorito: true, etiquetas: ['animación'], comentario: 'La tercera vez y sigo descubriendo cosas.', propio: 'En casa' }],
  ['La sociedad de la nieve', 240, 'hecho', 236, 90, { etiquetas: ['drama', 'hechos reales'], comentario: 'Silencio en la sala al encenderse las luces.', propio: 'En el cine' }],
  ['Campeones', 210, 'hecho', 205, 80, { etiquetas: ['comedia', 'en familia'], propio: 'En casa' }],
  ['As bestas', 190, 'hecho', 180, 90, { etiquetas: ['drama'], comentario: 'Qué tensión en la partida de dominó.', propio: 'En casa' }],
  ['Tarde para la ira', 170, 'hecho', 160, 70, { etiquetas: ['drama'] }],
  ['¡Lumière! Empieza la aventura', 150, 'hecho', 149, 60],
  ['El día de la bestia', 131, 'hecho', 120, 85, { favorito: true, etiquetas: ['comedia', 'terror'], comentario: 'De tradición, en Navidad.' }],
  ['Los Goonies', 101, 'hecho', 95, 80, { etiquetas: ['en familia'] }],
  ['Isla de perros', 88, 'hecho', 60, 75, { etiquetas: ['animación'] }],
  ['El secreto de sus ojos', 70, 'hecho', 41, 95, { etiquetas: ['drama'], comentario: 'El plano del estadio.' }],
  ['Fast & Furious 27: «A todo gas y sin frenos» — edición extendida del director con comentarios 🚗💨', 40, 'hecho', 22, 25, { comentario: 'Me lo pidió mi primo. 😅', etiquetas: ['acción'] }],
  ['Ágora', 30, 'hecho', 3, 65, { etiquetas: ['drama'] }],
  ['Cinco lobitos', 28], ['Perfect Days', 21, 'pendiente', null, null, { comentario: 'Recomendada por Marta.', favorito: true }], ['El bosque animado', 19], ['Mars Express', 12, 'pendiente', null, null, { etiquetas: ['animación'] }], ['Los santos inocentes', 9], ['La La Land', 3], ['Un amor', 1], ['Robot Dreams', 0, 'pendiente', null, null, { etiquetas: ['animación'] }],
]
const COMER: Receta[] = [
  ['La freiduría del puerto', 200, 'hecho', 199, 88, { ubicacion: 'Paseo marítimo, Málaga', precio: 1850, favorito: true, etiquetas: ['pescado'], comentario: 'Pedir los boquerones al limón y nada más. Bueno, y las berenjenas con miel.', propio: 'Boquerones al limón' }],
  ['El japonés de la esquina', 140, 'hecho', 122, 74, { ubicacion: 'Calle Ancha, Málaga', precio: 2400, etiquetas: ['japonés'], propio: 'Gyozas' }],
  ['Venta de los montes', 90, 'hecho', 64, 91, { ubicacion: 'Carretera de los montes', precio: 1600, favorito: true, etiquetas: ['de cuchara', 'domingo'], comentario: 'Plato de los montes para dos y siesta para cuatro.', propio: 'Plato de los montes' }],
  ['Desayuno en la plaza', 45, 'hecho', 3, 67, { ubicacion: 'Plaza de la Merced, Málaga', precio: 420, etiquetas: ['desayuno'] }],
  ['La pizzería napolitana nueva', 14, 'pendiente', null, null, { ubicacion: 'Soho, Málaga', etiquetas: ['italiano'] }], ['Arrocería que dijo Pablo', 6, 'pendiente', null, null, { ubicacion: 'El Palo, Málaga' }],
]
const LIBROS: Receta[] = [
  ['Nada', 320, 'hecho', 290, 95, { propio: 'Carmen Laforet', favorito: true }], ['La sombra del viento', 280, 'hecho', 240, 80, { propio: 'Carlos Ruiz Zafón' }], ['Los girasoles ciegos', 180, 'hecho', 150, 90, { propio: 'Alberto Méndez' }], ['El infinito en un junco', 60, 'curso', null, null, { propio: 'Irene Vallejo' }], ['Patria', 33, 'pendiente', null, null, { propio: 'Fernando Aramburu' }], ['Solenoide', 5, 'pendiente', null, null, { propio: 'Mircea Cărtărescu' }],
]
const JUEGOS: Receta[] = [
  ['Blasphemous', 220, 'hecho', 170, 87, { precio: 2499, propio: 'PC' }], ['Hollow Knight', 160, 'hecho', 100, 96, { favorito: true, precio: 1499, propio: 'Switch', comentario: 'Cuarenta horas perdido y feliz.' }], ['Stardew Valley', 75, 'curso', null, null, { propio: 'PC' }], ['GRIS', 20, 'pendiente', null, null, { propio: 'PC' }], ['Celeste', 8, 'pendiente', null, null, { propio: 'Switch' }],
]
const REGALOS: Receta[] = [
  ['Taza de cerámica azul', 55, 'curso', null, null, { precio: 1800, propio: 'Mamá', enlace: 'https://ejemplo.es/tazas' }], ['Entradas para un concierto', 25, 'pendiente', null, null, { precio: 4500, propio: 'Marta' }], ['Vale por una tarde de bricolaje', 11, 'pendiente', null, null, { precio: 0, propio: 'El abuelo' }],
]

const LARGOS = ['La noche', 'El camino', 'Una casa', 'Los días', 'Aquel verano', 'La última función', 'Cuaderno', 'Tres hermanas', 'El faro', 'Mar adentro']
const COLAS = ['de los lobos', 'sin nombre', 'en la niebla', 'del fin del mundo', 'de Ágata', 'más larga', 'y otras historias', 'bajo cero', 'de papel', 'sin ti']

/** `cuantas` películas más, para ver cómo va una lista larga. */
export function crearListas(hoy: Fecha, cuantas = 0): { listas: Lista[]; elementos: Elemento[] } {
  let id = 5000
  const listas: Lista[] = []
  const elementos: Elemento[] = []
  const crear = (plantilla: string, recetas: readonly Receta[], cambio: Partial<Lista> = {}) => {
    const g = dePlantilla(PLANTILLAS.find((p) => p.id === plantilla)!, listas.length + 1, sumarDias(hoy, -330))
    const l: Lista = { ...g, id: id++, propios: g.propios.map((c) => ({ ...c, id: id++ })), ...cambio }
    listas.push(l)
    recetas.forEach(([nombre, apuntado, estado = 'pendiente', hecho = null, nota = null, { propio, ...mas } = {}], i) => elementos.push({
      id: id++, listaId: l.id, nombre, orden: i + 1, apuntado: sumarDias(hoy, -apuntado), comentario: '', nota, estado, hecho: hecho === null ? null : sumarDias(hoy, -hecho), ubicacion: '', precio: null, enlace: '', etiquetas: [], favorito: false,
      valores: propio && l.propios[0] ? { [l.propios[0].id]: propio } : {}, ...mas,
    }))
  }
  const muchas = Array.from({ length: cuantas }, (_, i): Receta => [`${LARGOS[i % 10]} ${COLAS[Math.floor(i / 10) % 10]}${i >= 100 ? ` ${Math.floor(i / 100) + 1}` : ''}`, (i * 7) % 700, i % 3 ? 'hecho' : 'pendiente', i % 3 ? (i * 7) % 700 : null, i % 3 ? 30 + ((i * 13) % 8) * 10 : null, { etiquetas: i % 4 ? ['drama'] : [], favorito: i % 11 === 0, ...(i % 5 === 0 && { comentario: 'Una de tantas, con su comentario para que la ficha tenga algo que contar.' }) }])
  crear('peliculas', [...PELIS, ...muchas])
  crear('comer', COMER)
  crear('libros', LIBROS)
  crear('videojuegos', JUEGOS)
  crear('regalos', REGALOS)
  crear('lugares', [])
  crear('blanco', [['Un nombre para el proyecto', 90]], { nombre: 'Ideas sueltas del verano', icono: 'bombilla', archivada: true })
  return { listas, elementos }
}
