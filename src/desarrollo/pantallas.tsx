/** Todas las pantallas de la app, para los tests y para `npm run cortes`. Una pantalla o un diálogo nuevos se añaden aquí. */
import type { CSSProperties, ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Bienvenida } from '../bienvenida/interfaz/Bienvenida'
import { PedirPermiso, Permiso } from '../bienvenida/interfaz/Permiso'
import { Plantilla } from '../bienvenida/interfaz/Plantilla'
import { FormularioEvento } from '../calendario/interfaz/FormularioEvento'
import { TodoElDia } from '../calendario/interfaz/TodoElDia'
import { Abierto } from '../componentes/abrirFuera'
import { FaseInicial, Pista } from '../componentes/BotonMantener'
import { Aviso, AvisoGuardar } from '../componentes/Aviso'
import { Dialogo } from '../componentes/Dialogo'
import { CONTENIDO_VACIO, type Contenido } from '../datos/datos'
import { crearDatosEnMemoria } from '../datos/memoria'
import { FormularioCategorias } from '../dinero/interfaz/FormularioCategorias'
import { FormularioMovimiento } from '../dinero/interfaz/FormularioMovimiento'
import { FormularioLimite } from '../dinero/interfaz/Limite'
import { ContextoApp, type Contexto } from '../estado/contexto'
import { crearTienda } from '../estado/tienda'
import { FormularioCumple } from '../fechas/interfaz/FormularioCumple'
import { FormularioVacaciones } from '../fechas/interfaz/FormularioVacaciones'
import { crearGoogle, SIN_GOOGLE, type VistaGoogle } from '../google/estado'
import { ConectarGoogle } from '../google/interfaz/ConectarGoogle'
import { DetalleGoogle } from '../google/interfaz/DetalleGoogle'
import { EditarGoogle } from '../google/interfaz/EditarGoogle'
import { expandirVarios, leer } from '../google/leer'
import type { MotivoGoogle } from '../google/tipos'
import { eventosDe, rangosPara } from '../google/ver'
import { colorCss } from '../habitos/colores'
import { FormularioHabito } from '../habitos/interfaz/FormularioHabito'
import { FormularioPausas } from '../habitos/interfaz/FormularioPausas'
import { FormularioValor } from '../habitos/interfaz/FormularioValor'
import { FormularioTarjeta } from '../hoy/interfaz/FormularioTarjeta'
import { VaciarCabeza } from '../hoy/interfaz/VaciarCabeza'
import { DelDia } from '../listas/interfaz/DelDia'
import { DetalleElemento } from '../listas/interfaz/DetalleElemento'
import { ElegirPorMi } from '../listas/interfaz/ElegirPorMi'
import { Ficha, Renglon } from '../listas/interfaz/Filas'
import { FormularioLista } from '../listas/interfaz/FormularioLista'
import { PegarVarias } from '../listas/interfaz/PegarVarias'
import { Hallazgos } from '../listas/interfaz/Portada'
import { ResumenLista } from '../listas/interfaz/ResumenLista'
import type { Lista } from '../listas/tipos'
import { MenuLateral } from '../navegacion/MenuLateral'
import { FormularioObjetivo } from '../objetivos/interfaz/FormularioObjetivo'
import PanelSecreto, { PararPruebas } from '../paisaje/PanelSecreto'
import { sumarDias, type Fecha } from '../reloj/fechas'
import { AvisoMudanza, DondeEstan, LeerPermiso } from '../ajustes/DondeEstan'
import { Carpetas } from '../ajustes/SegundaCarpeta'
import type { EstadoCopias } from '../datos/datos'
import { Ajustes } from '../secciones/Ajustes'
import { Album } from '../secciones/Album'
import { Calendario } from '../secciones/Calendario'
import { Dinero } from '../secciones/Dinero'
import { Habitos } from '../secciones/Habitos'
import { Hoy } from '../secciones/Hoy'
import { Listas } from '../secciones/Listas'
import { Objetivos } from '../secciones/Objetivos'
import { Problema } from '../secciones/Problema'
import { ElegirCiudad } from '../tiempo/ElegirCiudad'
import { ContextoEstilo, type IdEstilo } from '../tema/estilo'
import { Tour } from '../tour/Tour'
import { FICHA } from '../trofeos/fichas'
import { AvisoLogro } from '../trofeos/interfaz/AvisoLogro'
import { FichaAlbum } from '../trofeos/interfaz/FichaAlbum'
import { CLASIFICACION, RAREZAS } from '../trofeos/rareza'
import { albumDePrueba } from './albumDePrueba'
import { contenidoDeEjemplo } from './datosDePrueba'
import { calendariosInventados } from './googleDePrueba'
import { idioma, tx } from '../idioma'
import { CLAVE_IDIOMA } from '../idioma/elegir'

const nada = () => undefined
const COPIAS: EstadoCopias = { ruta: '/home/ejemplo/Lumbre/copias', ultima: '2026-12-23', cuantas: 14, segunda: { clase: 'fallo', ruta: '/media/usb', detalle: 'No queda sitio.', ultima: '2026-12-22T10-00-00', cuantas: 13 } }
/** Una de cada trofeo. */
const CLASIFICADAS = RAREZAS.map((r) => CLASIFICACION[r][0]!)

/** Como HTML, sin navegador. */
export async function pantallas(...como: Parameters<typeof montadas>): Promise<{ nombre: string; html: string }[]> {
  return (await montadas(...como)).map(({ nombre, nodo }) => ({ nombre, html: renderToStaticMarkup(nodo) }))
}

/** `envolver` da el contexto a cada pantalla: `npm run cortes` pone uno que cambia al pulsar. */
export async function montadas(
  hoy: Fecha, estilo: IdEstilo = 'pixel', ajustes: readonly (readonly [string, string])[] = [],
  envolver = (contexto: Contexto, que: ReactNode): ReactNode => <ContextoApp value={contexto}>{que}</ContextoApp>,
): Promise<{ nombre: string; nodo: ReactNode }[]> {
  const ahora = new Date(`${hoy}T12:00:00`)
  const elegido = idioma
  const crear = async (c: Partial<Contenido>): Promise<Contexto> => {
    const contenido: Contenido = { ...CONTENIDO_VACIO, ...c }
    const datos = crearDatosEnMemoria(contenido)
    const tienda = crearTienda(datos, { elegido, sistema: elegido, deAntes: false })
    await tienda.recargar()
    return { ...contenido, tienda, google: SIN_GOOGLE, cartero: crearGoogle(datos, { pedir: () => Promise.resolve({ igual: true }), olvidar: nada }), hoy, abrir: nada, avisar: nada, irASeccion: nada, abrirLista: nada, verElemento: nada, verTour: nada }
  }
  const con = async (ejemplo: string, mas: readonly (readonly [string, string])[] = []) => crear({ ...contenidoDeEjemplo(ejemplo, hoy), ajustes: new Map([...ajustes, ...mas]) })
  const ano = await con('ano')
  const inventados = calendariosInventados(hoy, 5)
  const calendarios = inventados.map((c, i) => ({ id: i + 1, clave: c.id, nombre: c.nombre, color: c.color, visible: i < 3 }))
  const eventosGoogle = eventosDe(calendarios, new Map(inventados.map((c) => [c.id, expandirVarios(leer(c.ics), rangosPara(hoy, null), 'Europe/Madrid')])), [], rangosPara(hoy, null))
  /** Con calendarios de Google, y a cada uno lo que le pase. */
  const conGoogle = async (fallos: (MotivoGoogle | null)[] = [], mas: readonly (readonly [string, string])[] = []): Promise<Contexto> => {
    const google: VistaGoogle = { eventos: eventosGoogle, estados: new Map(calendarios.map((c, i) => [c.id, { actualizado: ahora.getTime() - 60_000, fallo: fallos[i] ?? null }])), actualizando: fallos.length > 2 }
    const ocultos = [null, hoy].map((ocurrencia, i) => ({ id: i + 1, calendarioId: 1, uid: 'x', ocurrencia, titulo: 'Reunión', fecha: hoy }))
    return { ...(await crear({ ...contenidoDeEjemplo('ano', hoy), calendarios, ocultos, ajustes: new Map([...ajustes, ...mas]) })), google }
  }
  const google = await conGoogle()
  const googleMal = await conGoogle(['red', 'enlace', 'llavero'])
  const suyo = (titulo: string) => eventosGoogle.find((e) => e.titulo.startsWith(titulo))!
  const laHoy = (dia: Fecha) => <Hoy ahora={ahora} hoy={hoy} dia={dia} listo alIr={nada} tour={false} alAcabarTour={nada} />
  const cerrar = { alCerrar: nada }
  const [cine, comer, , , regalos, vacia] = ano.listas as [Lista, Lista, Lista, Lista, Lista, Lista]
  const de = (l: Lista, nombre: string) => ano.elementos.find((e) => e.listaId === l.id && e.nombre.startsWith(nombre))!
  const completo = await crear({ ajustes: new Map([...ajustes, ...albumDePrueba('completo')]) })
  const enMano = { lista: cine, elemento: de(cine, 'Volver'), hoy, tienda: ano.tienda, abrir: nada, conAsa: true, turno: 0, nuevo: false }
  const enLista = async (cambio: Partial<Lista>) => crear({ ...contenidoDeEjemplo('ano', hoy), listas: ano.listas.map((l) => ({ ...l, ...cambio })), ajustes: new Map(ajustes) })
  const lista: [string, Contexto, ReactNode][] = [
    ['menú', ano, <MenuLateral actual="hoy" alElegir={nada} />],
    ['hoy', ano, laHoy(hoy)],
    ['otro día', ano, laHoy(sumarDias(hoy, -3))],
    ['mañana', ano, laHoy(sumarDias(hoy, 1))],
    ['hoy en riesgo', await con('riesgo'), laHoy(hoy)],
    ['hoy en pausa', await con('pausa'), laHoy(hoy)],
    ['hoy, ayer sin marcar', await con('ayer'), laHoy(hoy)],
    ['hoy vacío', await crear({}), laHoy(hoy)],
    ['calendario', ano, <Calendario ahora={ahora} />],
    ['calendario por semanas', await con('ano', [['calendario.vista', 'semana']]), <Calendario ahora={ahora} />],
    ['calendario con Google', google, <Calendario ahora={ahora} />],
    ['calendario por semanas con Google', await conGoogle([], [['calendario.vista', 'semana']]), <Calendario ahora={ahora} />],
    ['calendario con Google, sin enlace', googleMal, <Calendario ahora={ahora} />],
    ['hoy con Google', googleMal, laHoy(hoy)],
    ['mañana con Google', google, laHoy(sumarDias(hoy, 1))],
    ['evento de Google', google, <DetalleGoogle evento={suyo('Cena')} {...cerrar} />],
    ['serie de Google', google, <DetalleGoogle evento={suyo('Reunión')} {...cerrar} />],
    ['todo el día', google, <TodoElDia dia={sumarDias(hoy, 1)} {...cerrar} />],
    ['conectar Google', google, <ConectarGoogle {...cerrar} />],
    ['otro enlace de Google', google, <ConectarGoogle calendario={calendarios[0]} {...cerrar} />],
    ['editar un calendario de Google', google, <EditarGoogle calendario={calendarios[0]!} {...cerrar} />],
    ['ajustes con Google', google, <Ajustes />],
    ['ajustes con Google, sin enlace', googleMal, <Ajustes />],
    ['las dos carpetas', ano, <><Carpetas estado={COPIAS} elegida="/media/usb/Lumbre" ocupado={false} error="No se ha podido." alPulsar={nada} /><Carpetas estado={{ ...COPIAS, segunda: { ...COPIAS.segunda, clase: 'no_disponible' } }} elegida={null} ocupado error={null} alPulsar={nada} /></>],
    ['dónde están los datos', ano, <main className="contenido contenido-seccion contenido-estrecho"><DondeEstan tienda={ano.tienda} lugar={{ ruta: 'C:/Users/Ejemplo/Lumbre', permiso: { texto: 1, fecha: '2026-12-31T18-05-00' }, mudanza: null }} /></main>],
    ['tus datos ya están aquí', ano, <AvisoMudanza mudanza={{ segunda: 'E:/Copias de seguridad/Lumbre', calendarios: ['Trabajo', 'Familia', 'Cumpleaños'] }} {...cerrar} />],
    ['tus datos ya están aquí, sin más', ano, <AvisoMudanza mudanza={{ segunda: null, calendarios: [] }} {...cerrar} />],
    ['hábitos', ano, <Habitos />],
    ['dinero', ano, <Dinero />],
    ['dinero vacío', await crear({}), <Dinero />],
    ['objetivos', ano, <Objetivos />],
    ['mapa mental', await con('ano', [['objetivos.vista', 'mapa']]), <Objetivos />],
    ['álbum', ano, <Album />],
    ['álbum a medias', await crear({ ajustes: new Map([...ajustes, ...albumDePrueba('medias')]) }), <Album />],
    ['álbum completo', completo, <Album />],
    ['ficha del dragón', completo, <FichaAlbum id="dragon" {...cerrar} />],
    ['trofeos conseguidos', ano, <>{CLASIFICADAS.map((id) => <AvisoLogro key={id} ficha={FICHA.get(id)!} alAcabar={nada} alAbrir={nada} />)}</>],
    ['ajustes', ano, <Ajustes />],
    ['elegir idioma, antes del permiso', ano, <PedirPermiso tienda={ano.tienda} trae={false} ahora={ahora} />],
    ['permiso', ano, <Permiso tienda={ano.tienda} trae={false} ahora={ahora} />],
    ['permiso, desde la web', ano, <Permiso tienda={ano.tienda} trae ahora={ahora} />],
    ['lo que aceptaste', ano, <LeerPermiso tienda={ano.tienda} ruta="C:/Users/Ejemplo/Lumbre" {...cerrar} />],
    ['elegir idioma', await crear({}), <Bienvenida ahora={ahora} />],
    ['bienvenida', await crear({ ajustes: new Map([[CLAVE_IDIOMA, elegido]]) }), <Bienvenida ahora={ahora} />],
    ['plantilla', await crear({}), <Plantilla primeraVez {...cerrar} />],
    ['ciudad', ano, <ElegirCiudad {...cerrar} />],
    ['hábito nuevo', ano, <FormularioHabito comoTarjeta={false} {...cerrar} />],
    ['hábito', ano, <FormularioHabito habito={ano.habitos[3]} comoTarjeta={false} {...cerrar} />],
    ['tarjeta', ano, <FormularioTarjeta tarjeta={ano.tarjetas[0]} {...cerrar} />],
    ['vaciar cabeza', ano, <VaciarCabeza {...cerrar} />],
    ['pausas', ano, <FormularioPausas {...cerrar} />],
    ['valor', ano, <FormularioValor habito={ano.habitos[3]!} dia={hoy} {...cerrar} />],
    ['evento', ano, <FormularioEvento evento={ano.eventos[0]} {...cerrar} />],
    ['evento rápido', ano, <FormularioEvento rapido={hoy} {...cerrar} />],
    ['movimiento', ano, <FormularioMovimiento movimiento={ano.movimientos[0]} dia={hoy} {...cerrar} />],
    ['categorías', ano, <FormularioCategorias {...cerrar} />],
    ['límite', ano, <FormularioLimite {...cerrar} />],
    ['objetivo', ano, <FormularioObjetivo objetivo={ano.objetivos[0]} {...cerrar} />],
    ['cumpleaños', ano, <FormularioCumple {...cerrar} />],
    ['cumpleaños, la primera vez', ano, <FormularioCumple primeraVez {...cerrar} />],
    ['vacaciones nuevas', ano, <FormularioVacaciones {...cerrar} />],
    ['vacaciones', ano, <FormularioVacaciones vacaciones={ano.vacaciones[0]} {...cerrar} />],
    ['listas', ano, <Listas abierta={null} />],
    ['listas vacías', await crear({}), <Listas abierta={null} />],
    ['buscar en todas', ano, <Hallazgos texto="el" />],
    ['buscar sin suerte', ano, <Hallazgos texto="zzz" />],
    ['lista compacta', ano, <Listas abierta={cine.id} />],
    ['lista en fichas', await enLista({ vista: 'fichas' }), <Listas abierta={cine.id} />],
    ['lista sobre diez', ano, <Listas abierta={comer.id} />],
    ['fichas sobre diez', await enLista({ vista: 'fichas', ordenar: 'propio' }), <Listas abierta={comer.id} />],
    ['lista en mi orden', await enLista({ ordenar: 'propio' }), <Listas abierta={regalos.id} />],
    ['lista sin nada', ano, <Listas abierta={vacia.id} />],
    ['elemento', ano, <DetalleElemento lista={cine} elemento={de(cine, 'Volver')} {...cerrar} />],
    ['elemento con enlace', ano, <DetalleElemento lista={regalos} elemento={de(regalos, 'Taza')} {...cerrar} />],
    ['elemento con mapa', ano, <DetalleElemento lista={comer} elemento={de(comer, 'La freiduría')} {...cerrar} />],
    ['página abierta', ano, <Dialogo titulo="La freiduría" {...cerrar}><Abierto como="abierto" direccion="https://a.es/" /><Abierto como="fallo" direccion="https://a.es/" /></Dialogo>],
    ['en la mano', ano, <div className="seccion-listas" style={{ '--color': colorCss(cine.color) } as CSSProperties}><ul className="renglones en-mano"><Renglon {...enMano} /></ul><ul className="fichas en-mano"><Ficha {...enMano} /></ul></div>],
    ['editar elemento', ano, <DetalleElemento lista={cine} elemento={de(cine, 'Volver')} editar="nombre" {...cerrar} />],
    ['editar elemento sobre diez', ano, <DetalleElemento lista={comer} elemento={de(comer, 'La freiduría')} editar="nombre" {...cerrar} />],
    ['elegir plantilla', ano, <FormularioLista {...cerrar} />],
    ['lista nueva', ano, <FormularioLista plantilla="series" {...cerrar} />],
    ['editar lista', ano, <FormularioLista lista={cine} {...cerrar} />],
    ['pegar varias', ano, <PegarVarias lista={cine} texto={`Volver\nOtra\n${'x'.repeat(201)}`} {...cerrar} />],
    ['resumen', ano, <ResumenLista lista={cine} {...cerrar} />],
    ['resumen con dinero', ano, <ResumenLista lista={comer} {...cerrar} />],
    ['elige por mí', ano, <ElegirPorMi lista={cine} {...cerrar} />],
    ['en tus listas', ano, <DelDia dia={sumarDias(hoy, -3)} {...cerrar} />],
    ['tour', ano, <Tour alAcabar={nada} />],
    ['tour sobre hoy', ano, <Hoy ahora={ahora} hoy={hoy} dia={hoy} listo alIr={nada} tour alAcabarTour={nada} />],
    ['avisos', ano, <><Aviso aviso={{ texto: 'Dentista, movido a mañana.', deshacer: nada }} alQuitar={nada} /><Aviso aviso={{ texto: tx.componentes.abriendo.abierto, enlace: 'https://a.es/' }} alQuitar={nada} /><AvisoGuardar texto="No se ha guardado." alQuitar={nada} /><Pista /></>],
    ['hoy, manteniendo', ano, <FaseInicial value="llena">{laHoy(hoy)}</FaseInicial>],
    ['hábitos, manteniendo', ano, <FaseInicial value="llena"><Habitos /></FaseInicial>],
    ['objetivos, manteniendo', ano, <FaseInicial value="llena"><Objetivos /></FaseInicial>],
    ['mapa mental, manteniendo', await con('ano', [['objetivos.vista', 'mapa']]), <FaseInicial value="llena"><Objetivos /></FaseInicial>],
    ['panel secreto', ano, <PanelSecreto ahora={ahora} alCerrar={nada} />],
    ['panel secreto, probando logros', ano, <aside className="secreto"><PararPruebas quedan={2} alParar={nada} /></aside>],
    ['problema', ano, <Problema apertura={{ clase: 'problema', problema: 'danada', detalle: 'El archivo no se lee.', copias: [{ nombre: 'a', tipo: 'diaria', fecha: hoy, bytes: 1 }] }} tienda={ano.tienda} />],
    ['cierra la otra', ano, <Problema apertura={{ clase: 'problema', problema: 'otra_abierta', detalle: 'Mientras está abierta, sus datos pueden cambiar a mitad de la copia.', copias: [] }} tienda={ano.tienda} />],
    ['sin poder copiar', ano, <Problema apertura={{ clase: 'problema', problema: 'sin_mudar', detalle: 'Archivo: No queda sitio.', copias: [] }} tienda={ano.tienda} />],
    ['sin actualizar', ano, <Problema apertura={{ clase: 'problema', problema: 'sin_actualizar', detalle: 'Hay una copia de como estaban.', copias: [] }} tienda={ano.tienda} />],
  ]
  return lista.map(([nombre, contexto, que]) => ({ nombre, nodo: <ContextoEstilo value={estilo}>{envolver(contexto, que)}</ContextoEstilo> }))
}
