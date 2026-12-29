import { describe, expect, it } from 'vitest'
import { crearDatosEnMemoria } from '../datos/memoria'
import { crearTienda } from '../estado/tienda'
import { cambiarEstado, elementoNuevo, estadosDe, fechaHecho, igualSalvoOrden, leerEtiquetas, leerNota, leerPrecio, leerValor, limpios, llano, mostrarMedia, mostrarNota, mostrarValor, mover, nombreDeCopia, paraEditarValor, problemaElemento, problemaLista } from './campos'
import { aCsv } from './csv'
import { enElMapa, leerEnlace, sitioDe } from './enlaces'
import { leerPegado, sonVarias } from './pegar'
import { dePlantilla, pistasDe, PLANTILLAS } from './plantillas'
import { candidatos, delDia, elegir, resumir } from './resumen'
import { ICONOS_LISTA, type Elemento, type Lista } from './tipos'
import { buscarEnTodas, filtrar, ordenar, ordenVisible, repartir, repetido, SIN_FILTRO, ultimo } from './ver'

const HOY = '2026-12-29'
const guardada = dePlantilla(PLANTILLAS[0]!, 1, HOY)
const cine: Lista = { ...guardada, id: 1, propios: guardada.propios.map((c, i) => ({ ...c, id: 10 + i })) }
const peli = (id: number, nombre: string, mas: Partial<Elemento> = {}): Elemento => ({ ...elementoNuevo(cine, nombre, id, HOY), id, ...mas })
const nombres = (es: readonly Elemento[]) => es.map((e) => e.nombre)

describe('campos', () => {
  it('la nota es la misma en estrellas y sobre diez', () => {
    expect([leerNota('8,5'), leerNota('8.5'), leerNota('10'), leerNota('0'), leerNota('10,1'), leerNota('7,55'), leerNota('-1'), leerNota('')]).toEqual([85, 85, 100, 0, null, null, null, null])
    expect([mostrarNota(90, 'estrellas'), mostrarNota(90, 'diez'), mostrarNota(87, 'estrellas'), mostrarNota(87, 'diez'), mostrarNota(100, 'estrellas')]).toEqual(['4,5', '9', '4,5', '8,7', '5'])
    expect([mostrarMedia(73.3, 'estrellas'), mostrarMedia(73.3, 'diez')]).toEqual(['3,7', '7,3'])
  })
  it('al hacerlo se apunta hoy, y al volver atrás solo se quita la fecha de hoy', () => {
    const p = peli(1, 'Volver')
    const vista = cambiarEstado(p, 'hecho', HOY)
    expect(vista.hecho).toBe(HOY)
    expect(cambiarEstado(vista, 'pendiente', HOY).hecho).toBeNull()
    const antigua = peli(1, 'Volver', { estado: 'hecho', hecho: '2020-05-01' })
    expect(cambiarEstado(antigua, 'pendiente', HOY).hecho).toBe('2020-05-01')
    expect(cambiarEstado(cambiarEstado(antigua, 'pendiente', HOY), 'hecho', HOY).hecho).toBe('2020-05-01')
    // Una fecha guardada en algo pendiente no se enseña.
    expect(fechaHecho(cine, cambiarEstado(antigua, 'pendiente', HOY))).toBeNull()
  })
  it('el estado de en medio solo existe si tiene nombre', () => {
    expect(estadosDe(cine).map(([e]) => e)).toEqual(['pendiente', 'hecho'])
    expect(estadosDe({ ...cine, estadoCurso: 'Viéndola' })).toHaveLength(3)
  })
  it('precios en céntimos, también gratis', () => {
    expect([leerPrecio('0'), leerPrecio('0,00 €'), leerPrecio('12,5'), leerPrecio('1.234,56'), leerPrecio('doce'), leerPrecio('-3')]).toEqual([0, 0, 1250, 123456, null, null])
  })
  it('los valores propios se guardan de una sola forma', () => {
    const casos = [['12,50', '12.5'], ['1.234,5', '1234.5'], ['1.234', '1234'], ['12.5', '12.5'], ['-3', '-3'], ['007', '7'], ['0,0', '0'], ['', ''], ['dos', null], ['1,2,3', null]] as const
    for (const [escrito, guardado] of casos) expect(leerValor('numero', escrito), escrito).toBe(guardado)
    expect([leerValor('fecha', '2026-02-30'), leerValor('fecha', '2026-02-28'), leerValor('si_no', 'quizá'), leerValor('texto', '  hola ')]).toEqual([null, '2026-02-28', null, 'hola'])
    expect([mostrarValor('numero', '1234.5', String), mostrarValor('si_no', 'si', String), paraEditarValor('numero', '12.5')]).toEqual(['1234,5', 'Sí', '12,5'])
  })
  it('etiquetas sin repetir, y dicho lo que no cabe', () => {
    expect(leerEtiquetas(' drama, #Terror ,, DRAMA\nde mi  madre')).toEqual(['drama', 'Terror', 'de mi madre'])
    expect(problemaElemento({ ...peli(1, 'x'.repeat(201)) })).toContain('201')
    expect(problemaElemento({ ...peli(1, 'Bien'), hecho: '2026-02-30' })).toContain('fecha')
    expect(problemaLista(guardada)).toBeNull()
    expect(problemaLista({ ...guardada, nombre: ' ' })).toBe('Ponle un nombre.')
    expect(problemaLista({ ...guardada, propios: [...guardada.propios, { ...guardada.propios[0]!, nombre: 'dónde LA ví' }] })).toContain('mismo nombre')
    expect(problemaLista({ ...guardada, propios: limpios([{ ...guardada.propios[0]!, opciones: [' ', ''] }]) })).toContain('opciones')
  })
  it('las plantillas se pueden guardar tal cual, menos la que está en blanco', () => {
    for (const p of PLANTILLAS) expect(problemaLista(dePlantilla(p, 1, HOY)), p.id).toBe(p.id === 'blanco' ? 'Ponle un nombre.' : null)
    for (const i of ICONOS_LISTA) expect(pistasDe(i).ejemplos).toHaveLength(3)
    expect(pistasDe('uno_de_otra_version')).toEqual(pistasDe('papel'))
  })
  it('mover lleva los campos que se llaman igual, y volver los devuelve', () => {
    const series: Lista = { ...cine, id: 2, propios: [{ id: 20, nombre: 'donde la vi', tipo: 'opciones', opciones: [], activo: true }] }
    const p = peli(1, 'Volver', { valores: { 10: 'En casa', 99: 'oculto' } })
    const movida = mover(p, cine, series, 4)
    expect(movida).toMatchObject({ listaId: 2, orden: 4, valores: { 20: 'En casa', 99: 'oculto' } })
    expect(mover(movida, series, cine, 1)).toEqual(p)
    const otra: Lista = { ...series, propios: [] }
    expect(mover(p, cine, otra, 1).valores).toEqual(p.valores)
  })
  it('las copias no repiten nombre ni se pasan de largo', () => {
    expect(nombreDeCopia('Libros', ['Libros'])).toBe('Libros (copia)')
    expect(nombreDeCopia('Libros', ['Libros', 'libros (copia)'])).toBe('Libros (copia 2)')
    const larga = nombreDeCopia('🎬'.repeat(30), [])
    expect(larga.length).toBeLessThanOrEqual(60)
    expect(() => encodeURIComponent(larga)).not.toThrow()
  })
})

describe('ver', () => {
  const pelis = [
    peli(1, 'Volver', { nota: 90, estado: 'hecho', hecho: '2026-03-01', apuntado: '2026-01-01', etiquetas: ['Drama'], favorito: true, orden: 3 }),
    peli(2, 'Ágora', { nota: 60, estado: 'hecho', hecho: '2026-11-01', apuntado: '2026-02-01', comentario: 'Hipatia', orden: 1 }),
    peli(3, 'Campeones', { apuntado: '2026-02-01', etiquetas: ['comedia'], valores: { 10: 'En el cine' }, orden: 2 }),
  ]
  it('busca sin tildes y con las palabras en cualquier orden, solo en lo que se ve', () => {
    const buscar = (texto: string, l = cine) => nombres(filtrar(l, pelis, { ...SIN_FILTRO, texto }))
    expect(buscar('AGORA')).toEqual(['Ágora'])
    expect(buscar('cine campe')).toEqual(['Campeones'])
    expect(buscar('hipatia')).toEqual(['Ágora'])
    expect(buscar('hipatia', { ...cine, campos: [] })).toEqual([])
    expect(buscar('')).toHaveLength(3)
  })
  it('filtra por estado, etiqueta, nota y favoritos, y olvida lo que la lista ya no usa', () => {
    const con = (f: object, l = cine) => nombres(filtrar(l, pelis, { ...SIN_FILTRO, ...f }))
    expect(con({ estado: 'pendiente' })).toEqual(['Campeones'])
    expect(con({ etiqueta: 'drama' })).toEqual(['Volver'])
    expect(con({ nota: 80 })).toEqual(['Volver'])
    expect(con({ nota: 'sin' })).toEqual(['Campeones'])
    expect(con({ favoritos: true })).toEqual(['Volver'])
    expect(con({ favoritos: true, nota: 80, estado: 'hecho' }, { ...cine, campos: [] })).toHaveLength(3)
  })
  it('sabe si solo ha cambiado el puesto', () => {
    expect(igualSalvoOrden(pelis[0]!, { ...pelis[0]!, orden: 99 })).toBe(true)
    expect(igualSalvoOrden(pelis[0]!, { ...pelis[0]!, orden: 99, favorito: false })).toBe(false)
  })
  it('ordena, y lo que no tiene el dato va al final también al revés', () => {
    const de = (ordenarPor: Lista['ordenar'], alReves = false) => nombres(ordenar({ ...cine, ordenar: ordenarPor, alReves }, pelis))
    expect(de('apuntado')).toEqual(['Campeones', 'Ágora', 'Volver'])
    expect(de('apuntado', true)).toEqual(['Volver', 'Ágora', 'Campeones'])
    expect(de('nota')).toEqual(['Volver', 'Ágora', 'Campeones'])
    expect(de('nota', true)).toEqual(['Ágora', 'Volver', 'Campeones'])
    expect(de('hecho')).toEqual(['Ágora', 'Volver', 'Campeones'])
    expect(de('nombre')).toEqual(['Ágora', 'Campeones', 'Volver'])
    expect(de('propio')).toEqual(['Ágora', 'Campeones', 'Volver'])
    expect(ordenVisible({ ...cine, ordenar: 'nota', campos: [] })).toBe('apuntado')
  })
  it('busca en todas, encuentra repetidos y sabe cuál es el último', () => {
    const libros: Lista = { ...cine, id: 2, nombre: 'Libros' }
    const todo = [...pelis, peli(9, 'Volver a casa', { listaId: 2 })]
    const hallado = buscarEnTodas([cine, libros], repartir(todo), 'volver')
    expect(hallado.map((h) => [h.lista.id, nombres(h.elementos)])).toEqual([[1, ['Volver']], [2, ['Volver a casa']]])
    expect(buscarEnTodas([cine], repartir(todo), '  ')).toEqual([])
    expect(repetido(pelis, ' agora ')?.id).toBe(2)
    expect(repetido(pelis, 'agora', 2)).toBeNull()
    expect(repetido(pelis, ' ')).toBeNull()
    expect(ultimo(pelis)?.id).toBe(3)
    expect(ultimo([])).toBeNull()
  })
})

describe('pegar', () => {
  it('quita viñetas, señala repetidos y respeta los números que son nombre', () => {
    const p = leerPegado('- Volver\n\n• 1984\n* [x] Ágora\r\n  volver  \n2. Fast 2 Furious', [peli(1, 'Ágora')])
    expect(p.map((x) => x.nombre)).toEqual(['Volver', '1984', 'Ágora', 'volver', '2. Fast 2 Furious'])
    expect(p.map((x) => x.repetido)).toEqual([false, false, true, true, false])
    expect(leerPegado('1. Volver\n2) Ágora', []).map((x) => x.nombre)).toEqual(['Volver', 'Ágora'])
    expect(leerPegado('1. Volver', []).map((x) => x.nombre)).toEqual(['1. Volver'])
    expect(leerPegado('x'.repeat(201), [])[0]!.largo).toBe(true)
    expect([sonVarias('una\n'), sonVarias('una\ndos')]).toEqual([false, true])
  })
})

describe('resumen, azar y el día', () => {
  const pelis = [
    peli(1, 'Volver', { nota: 90, estado: 'hecho', hecho: '2026-12-01' }),
    peli(2, 'Ágora', { nota: 60, estado: 'hecho', hecho: HOY, precio: 900 }),
    peli(3, 'Campeones', { hecho: '2026-12-02' }),
  ]
  it('solo cuenta lo que tiene sentido', () => {
    const r = resumir(cine, pelis, HOY)
    expect(r).toMatchObject({ total: 3, nota: { media: 75, cuantas: 2 }, porHecho: true, precio: null, favoritos: 0 })
    expect(r.estados.map((e) => e.cuantos)).toEqual([1, 2])
    expect(r.meses).toHaveLength(12)
    expect(r.meses.at(-1)).toEqual({ mes: '2026-12', cuantos: 2 })
    expect(nombres(r.mejores)).toEqual(['Volver', 'Ágora'])
    const pelada = resumir({ ...cine, campos: ['precio'] }, pelis, HOY)
    expect(pelada).toMatchObject({ estados: [], nota: null, mejores: [], porHecho: false, precio: { total: 900, media: 900, cuantos: 1 }, favoritos: null, etiquetas: [] })
    expect(resumir(cine, [], HOY)).toMatchObject({ total: 0, nota: null, meses: [] })
  })
  it('elige entre los pendientes sin repetir el anterior', () => {
    expect(nombres(candidatos(cine, pelis))).toEqual(['Campeones'])
    expect(candidatos({ ...cine, campos: [] }, pelis)).toHaveLength(3)
    for (const azar of [0, 0.3, 0.6, 0.999]) expect(elegir(pelis, azar, 2)!.id).not.toBe(2)
    expect(elegir([pelis[0]!], 0.9, 1)!.id).toBe(1)
    expect(elegir([], 0.5)).toBeNull()
  })
  it('del día sale cada cosa una vez, lo hecho delante y nada de lo archivado', () => {
    const dia = delDia([cine], pelis, HOY)
    expect(dia.map((d) => [d.elemento.nombre, d.que])).toEqual([['Ágora', 'hecho'], ['Volver', 'apuntado'], ['Campeones', 'apuntado']])
    expect(delDia([cine], pelis, '2026-12-02')).toEqual([])
    expect(delDia([{ ...cine, archivada: true }], pelis, HOY)).toEqual([])
  })
})

describe('enlaces y CSV', () => {
  it('solo páginas http y https', () => {
    expect(leerEnlace('filmaffinity.com/es')).toBe('https://filmaffinity.com/es')
    expect(leerEnlace('HTTP://Ejemplo.es')).toBe('http://ejemplo.es/')
    expect(leerEnlace('https://a.es/niño?q=a|b')).toBe('https://a.es/ni%C3%B1o?q=a%7Cb')
    for (const malo of ['', 'javascript:alert(1)', 'file:///etc/passwd', 'data:text/html,x', 'mailto:a@b.es', 'volver', 'a b.es', '/etc/passwd', 'localhost:3000']) expect(leerEnlace(malo), malo).toBeNull()
    expect(sitioDe('https://www.a.es/b')).toBe('a.es')
  })
  it('el mapa busca el nombre y la ubicación, bien escritos', () => {
    const busca = (nombre: string, ubicacion: string) => new URL(enElMapa(nombre, ubicacion)).searchParams.get('query')
    expect(enElMapa('Café Ñu', 'C/ Peña, 3 & 5')).toBe('https://www.google.com/maps/search/?api=1&query=Caf%C3%A9%20%C3%91u%2C%20C%2F%20Pe%C3%B1a%2C%203%20%26%205')
    expect(busca(' La freiduría del puerto ', 'Paseo marítimo, Málaga')).toBe('La freiduría del puerto, Paseo marítimo, Málaga')
    expect(busca('El Pimpi', 'el pimpi, Málaga')).toBe('el pimpi, Málaga')
    expect(busca("«O'Clock» 100% (bar) 🍺 + #1", 'Cádiz')).toBe("«O'Clock» 100% (bar) 🍺 + #1, Cádiz")
    // Rust solo abre direcciones ya codificadas.
    expect(enElMapa("«O'Clock» {a|b} <c> \\ ^ ` \"", 'Cádiz')).toMatch(/^[!#$%&'*+,\-./0-9:;=?@A-Z_a-z~()[\]]+$/)
  })
  it('el CSV lleva lo que se ve y no ejecuta nada', () => {
    const texto = aCsv(cine, [peli(1, '=1+1', { nota: 85, estado: 'hecho', hecho: HOY, comentario: 'Dijo «sí»; y "no"\nfin', etiquetas: ['a', 'b'], precio: 100, valores: { 10: 'En casa' } })])
    expect(texto.startsWith('\uFEFFNombre;Estado;Nota;')).toBe(true)
    expect(texto).not.toContain('Precio')
    expect(texto).toContain(`'=1+1;Vista;4,5;${HOY};No;"Dijo «sí»; y ""no""\nfin";a, b;En casa;${HOY}\r\n`)
    expect(llano('Ñandú')).toBe('nandu')
  })
})

describe('guardar', () => {
  it('añade, cambia, borra y deshace sin perder nada', async () => {
    const t = crearTienda(crearDatosEnMemoria({ listas: [cine] }))
    await t.recargar()
    const elementos = () => { const e = t.leer(); return e.clase === 'lista' ? e.elementos : [] }
    const [a, b] = await t.anadirElementos([elementoNuevo(cine, 'Volver', 1, HOY), elementoNuevo(cine, 'Ágora', 2, HOY)])
    expect(nombres(elementos())).toEqual(['Volver', 'Ágora'])
    t.cambiarElementos([{ ...a!, nota: 90 }])
    t.borrarElementos([a!.id])
    expect(nombres(elementos())).toEqual(['Ágora'])
    t.reponerElementos([{ ...a!, nota: 90 }])
    t.ordenarElementos([b!.id, a!.id])
    const antes = elementos()
    expect(antes.map((e) => [e.nombre, e.nota, e.orden])).toEqual([['Volver', 90, 2], ['Ágora', null, 1]])
    // Lo que se ve es lo guardado.
    await t.recargar()
    expect(elementos()).toEqual(antes)
  })
  it('duplicar lleva cada valor a su campo, y borrar la copia no toca la original', async () => {
    const datos = crearDatosEnMemoria({ listas: [cine], elementos: [peli(1, 'Volver', { valores: { 10: 'En casa' } })] })
    const id = await datos.duplicarLista(1, 'Copia', HOY, true)
    let c = await datos.cargar()
    if (c.clase !== 'lista') throw new Error()
    const copia = c.elementos.find((e) => e.listaId === id)!
    expect(copia.valores).toEqual({ [c.listas.find((l) => l.id === id)!.propios[0]!.id]: 'En casa' })
    await datos.borrarLista(id)
    c = await datos.cargar()
    expect(c.clase === 'lista' && nombres(c.elementos)).toEqual(['Volver'])
  })
})
