/** Todas las pantallas de la app como HTML, para los tests. Una pantalla o un diálogo nuevos se añaden aquí. */
import type { CSSProperties, ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Bienvenida } from '../bienvenida/interfaz/Bienvenida'
import { Plantilla } from '../bienvenida/interfaz/Plantilla'
import { FormularioEvento } from '../calendario/interfaz/FormularioEvento'
import { ABRIENDO, Abierto } from '../componentes/abrirFuera'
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

const nada = () => undefined
/** Una de cada trofeo. */
const CLASIFICADAS = RAREZAS.map((r) => CLASIFICACION[r][0]!)

export async function pantallas(hoy: Fecha, estilo: IdEstilo = 'pixel', ajustes: readonly (readonly [string, string])[] = []): Promise<{ nombre: string; html: string }[]> {
  const ahora = new Date(`${hoy}T12:00:00`)
  const crear = async (c: Partial<Contenido>): Promise<Contexto> => {
    const contenido: Contenido = { ...CONTENIDO_VACIO, ...c }
    const tienda = crearTienda(crearDatosEnMemoria(contenido))
    await tienda.recargar()
    return { ...contenido, tienda, hoy, abrir: nada, avisar: nada, irASeccion: nada, abrirLista: nada, verElemento: nada, verTour: nada }
  }
  const con = async (ejemplo: string, mas: readonly (readonly [string, string])[] = []) => crear({ ...contenidoDeEjemplo(ejemplo, hoy), ajustes: new Map([...ajustes, ...mas]) })
  const ano = await con('ano')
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
    ['bienvenida', await crear({}), <Bienvenida ahora={ahora} />],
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
    ['avisos', ano, <><Aviso aviso={{ texto: 'Dentista, movido a mañana.', deshacer: nada }} alQuitar={nada} /><Aviso aviso={{ texto: ABRIENDO.abierto, enlace: 'https://a.es/' }} alQuitar={nada} /><AvisoGuardar texto="No se ha guardado." alQuitar={nada} /><Pista /></>],
    ['hoy, manteniendo', ano, <FaseInicial value="llena">{laHoy(hoy)}</FaseInicial>],
    ['hábitos, manteniendo', ano, <FaseInicial value="llena"><Habitos /></FaseInicial>],
    ['objetivos, manteniendo', ano, <FaseInicial value="llena"><Objetivos /></FaseInicial>],
    ['mapa mental, manteniendo', await con('ano', [['objetivos.vista', 'mapa']]), <FaseInicial value="llena"><Objetivos /></FaseInicial>],
    ['panel secreto', ano, <PanelSecreto ahora={ahora} alCerrar={nada} />],
    ['panel secreto, probando logros', ano, <aside className="secreto"><PararPruebas quedan={2} alParar={nada} /></aside>],
    ['problema', ano, <Problema apertura={{ clase: 'problema', problema: 'danada', detalle: 'El archivo no se lee.', copias: [{ nombre: 'a', tipo: 'diaria', fecha: hoy, bytes: 1 }] }} tienda={ano.tienda} />],
    ['sin actualizar', ano, <Problema apertura={{ clase: 'problema', problema: 'sin_actualizar', detalle: 'Hay una copia de como estaban.', copias: [] }} tienda={ano.tienda} />],
  ]
  return lista.map(([nombre, contexto, que]) => ({ nombre, html: renderToStaticMarkup(<ContextoEstilo value={estilo}><ContextoApp value={contexto}>{que}</ContextoApp></ContextoEstilo>) }))
}
