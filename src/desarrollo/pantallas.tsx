/** Todas las pantallas de la app como HTML, para los tests. Una pantalla o un diálogo nuevos se añaden aquí. */
import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Bienvenida } from '../bienvenida/interfaz/Bienvenida'
import { Plantilla } from '../bienvenida/interfaz/Plantilla'
import { FormularioEvento } from '../calendario/interfaz/FormularioEvento'
import { FaseInicial, Pista } from '../componentes/BotonMantener'
import { Aviso, AvisoGuardar } from '../componentes/Aviso'
import { CONTENIDO_VACIO, type Contenido } from '../datos/datos'
import { crearDatosEnMemoria } from '../datos/memoria'
import { FormularioCategorias } from '../dinero/interfaz/FormularioCategorias'
import { FormularioMovimiento } from '../dinero/interfaz/FormularioMovimiento'
import { FormularioLimite } from '../dinero/interfaz/Limite'
import { ContextoApp, type Contexto } from '../estado/contexto'
import { crearTienda } from '../estado/tienda'
import { FormularioCumple } from '../fechas/interfaz/FormularioCumple'
import { FormularioVacaciones } from '../fechas/interfaz/FormularioVacaciones'
import { FormularioHabito } from '../habitos/interfaz/FormularioHabito'
import { FormularioPausas } from '../habitos/interfaz/FormularioPausas'
import { FormularioValor } from '../habitos/interfaz/FormularioValor'
import { FormularioTarjeta } from '../hoy/interfaz/FormularioTarjeta'
import { VaciarCabeza } from '../hoy/interfaz/VaciarCabeza'
import { MenuLateral } from '../navegacion/MenuLateral'
import { FormularioObjetivo } from '../objetivos/interfaz/FormularioObjetivo'
import PanelSecreto from '../paisaje/PanelSecreto'
import { sumarDias, type Fecha } from '../reloj/fechas'
import { Ajustes } from '../secciones/Ajustes'
import { Album } from '../secciones/Album'
import { Calendario } from '../secciones/Calendario'
import { Dinero } from '../secciones/Dinero'
import { Habitos } from '../secciones/Habitos'
import { Hoy } from '../secciones/Hoy'
import { Objetivos } from '../secciones/Objetivos'
import { Problema } from '../secciones/Problema'
import { ElegirCiudad } from '../tiempo/ElegirCiudad'
import { ContextoEstilo, type IdEstilo } from '../tema/estilo'
import { Tour } from '../tour/Tour'
import { contenidoDeEjemplo } from './datosDePrueba'

const nada = () => undefined

export async function pantallas(hoy: Fecha, estilo: IdEstilo = 'pixel', ajustes: readonly (readonly [string, string])[] = []): Promise<{ nombre: string; html: string }[]> {
  const ahora = new Date(`${hoy}T12:00:00`)
  const crear = async (c: Partial<Contenido>): Promise<Contexto> => {
    const contenido: Contenido = { ...CONTENIDO_VACIO, ...c }
    const tienda = crearTienda(crearDatosEnMemoria(contenido))
    await tienda.recargar()
    return { ...contenido, tienda, hoy, abrir: nada, avisar: nada, irASeccion: nada, verTour: nada }
  }
  const con = async (ejemplo: string, mas: readonly (readonly [string, string])[] = []) => crear({ ...contenidoDeEjemplo(ejemplo, hoy), ajustes: new Map([...ajustes, ...mas]) })
  const ano = await con('ano')
  const laHoy = (dia: Fecha) => <Hoy ahora={ahora} hoy={hoy} dia={dia} listo alIr={nada} tour={false} alAcabarTour={nada} />
  const cerrar = { alCerrar: nada }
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
    ['tour', ano, <Tour alAcabar={nada} />],
    ['avisos', ano, <><Aviso aviso={{ texto: 'Dentista, movido a mañana.', deshacer: nada }} alQuitar={nada} /><AvisoGuardar texto="No se ha guardado." alQuitar={nada} /><Pista /></>],
    ['hoy, manteniendo', ano, <FaseInicial value="llena">{laHoy(hoy)}</FaseInicial>],
    ['hábitos, manteniendo', ano, <FaseInicial value="llena"><Habitos /></FaseInicial>],
    ['objetivos, manteniendo', ano, <FaseInicial value="llena"><Objetivos /></FaseInicial>],
    ['mapa mental, manteniendo', await con('ano', [['objetivos.vista', 'mapa']]), <FaseInicial value="llena"><Objetivos /></FaseInicial>],
    ['panel secreto', ano, <PanelSecreto ahora={ahora} alCerrar={nada} />],
    ['problema', ano, <Problema apertura={{ clase: 'problema', problema: 'danada', detalle: 'El archivo no se lee.', copias: [{ nombre: 'a', tipo: 'diaria', fecha: hoy, bytes: 1 }] }} tienda={ano.tienda} />],
    ['sin actualizar', ano, <Problema apertura={{ clase: 'problema', problema: 'sin_actualizar', detalle: 'Hay una copia de como estaban.', copias: [] }} tienda={ano.tienda} />],
  ]
  return lista.map(([nombre, contexto, que]) => ({ nombre, html: renderToStaticMarkup(<ContextoEstilo value={estilo}><ContextoApp value={contexto}>{que}</ContextoApp></ContextoEstilo>) }))
}
