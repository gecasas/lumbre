import { lazy, Suspense, useCallback, useMemo, useState, useSyncExternalStore } from 'react'
import { tocaBienvenida } from './bienvenida/bienvenida'
import { Bienvenida } from './bienvenida/interfaz/Bienvenida'
import { PedirPermiso } from './bienvenida/interfaz/Permiso'
import { Plantilla } from './bienvenida/interfaz/Plantilla'
import { FormularioEvento } from './calendario/interfaz/FormularioEvento'
import { TodoElDia } from './calendario/interfaz/TodoElDia'
import { Aviso, AvisoGuardar } from './componentes/Aviso'
import { BarraDesplazamiento } from './componentes/BarraDesplazamiento'
import { ContextoApp, type Aviso as Hecho, type Contexto, type Dialogo } from './estado/contexto'
import { CONTENIDO_VACIO, type Contenido } from './datos/datos'
import { FormularioCategorias } from './dinero/interfaz/FormularioCategorias'
import { FormularioMovimiento } from './dinero/interfaz/FormularioMovimiento'
import { FormularioLimite } from './dinero/interfaz/Limite'
import type { Tienda } from './estado/tienda'
import { CLAVE_PREGUNTADO, tocaPreguntar } from './fechas/especiales'
import { FormularioCumple } from './fechas/interfaz/FormularioCumple'
import { FormularioVacaciones } from './fechas/interfaz/FormularioVacaciones'
import type { Google } from './google/estado'
import { ConectarGoogle } from './google/interfaz/ConectarGoogle'
import { DetalleGoogle } from './google/interfaz/DetalleGoogle'
import { EditarGoogle } from './google/interfaz/EditarGoogle'
import { useGoogle } from './google/useGoogle'
import { AvisoMudanza, useLugar } from './ajustes/DondeEstan'
import { useAvisoCopias } from './ajustes/useCopias'
import { FormularioHabito } from './habitos/interfaz/FormularioHabito'
import { FormularioPausas } from './habitos/interfaz/FormularioPausas'
import { FormularioValor } from './habitos/interfaz/FormularioValor'
import { FormularioTarjeta } from './hoy/interfaz/FormularioTarjeta'
import { VaciarCabeza } from './hoy/interfaz/VaciarCabeza'
import { DelDia } from './listas/interfaz/DelDia'
import { DetalleElemento } from './listas/interfaz/DetalleElemento'
import { ElegirPorMi } from './listas/interfaz/ElegirPorMi'
import { FormularioLista } from './listas/interfaz/FormularioLista'
import { PegarVarias } from './listas/interfaz/PegarVarias'
import { ResumenLista } from './listas/interfaz/ResumenLista'
import type { Elemento } from './listas/tipos'
import { MenuLateral } from './navegacion/MenuLateral'
import { SECCIONES, type IdSeccion } from './navegacion/secciones'
import { FormularioObjetivo } from './objetivos/interfaz/FormularioObjetivo'
import { alDia, irA } from './reloj/diaVisto'
import { fechaLocal } from './reloj/fechas'
import { useAhora } from './reloj/useAhora'
import { ElegirCiudad } from './tiempo/ElegirCiudad'
import { Album } from './secciones/Album'
import { Ajustes } from './secciones/Ajustes'
import { Calendario } from './secciones/Calendario'
import { Dinero } from './secciones/Dinero'
import { Habitos } from './secciones/Habitos'
import { Hoy } from './secciones/Hoy'
import { Listas } from './secciones/Listas'
import { Objetivos } from './secciones/Objetivos'
import { Problema } from './secciones/Problema'
import { useTema } from './tema/aplicar'
import { Logros } from './trofeos/interfaz/AvisoLogro'
import { FichaAlbum } from './trofeos/interfaz/FichaAlbum'
import { ContextoEstilo, type IdEstilo } from './tema/estilo'
import { temaDe } from './tema/temas'
import { idioma, tx } from './idioma'

// En la app final la condición es falsa y el panel ni siquiera entra en el paquete.
const Panel =
  import.meta.env.DEV || import.meta.env.MODE === 'medir'
    ? lazy(() => import('./desarrollo/PanelDesarrollo'))
    : null

export function App({ tienda, cartero }: { tienda: Tienda; cartero: Google }) {
  const estado = useSyncExternalStore(tienda.suscribir, tienda.leer)
  const aviso = useSyncExternalStore(tienda.suscribir, tienda.leerAviso)
  const ahora = useAhora()
  const hoy = fechaLocal(ahora)
  const [seccion, setSeccion] = useState<IdSeccion>('hoy')
  const [dialogo, setDialogo] = useState<Dialogo | null>(null)
  const [abierta, setAbierta] = useState<number | null>(null)
  const [hecho, setHecho] = useState<Hecho | null>(null)
  const avisar = useCallback((a: Hecho) => {
    const { deshacer } = a
    // Si no se puede deshacer, hay que decirlo: parecería que sí.
    setHecho(!deshacer ? a : { ...a, deshacer: async () => { try { await deshacer() } catch (e) { setHecho({ texto: tx.estado.noDeshecho((e as Error).message) }) } } })
  }, [])
  const irASeccion = useCallback((s: IdSeccion) => {
    // Al bajar en el menú, la sección entra desde abajo; al subir, desde arriba.
    const puesto = (id: string | undefined) => SECCIONES.findIndex((x) => x.id === id)
    const raiz = document.documentElement.dataset
    raiz.sentido = puesto(s) < puesto(raiz.seccion ?? 'hoy') ? 'sube' : 'baja'
    raiz.seccion = s
    setSeccion(s)
    setAbierta(null)
    scrollTo(0, 0)
  }, [])
  const abrirLista = useCallback((id: number | null) => {
    // Entrar en una lista es bajar; volver a la portada, subir.
    document.documentElement.dataset.sentido = id === null ? 'sube' : 'baja'
    setAbierta(id)
    scrollTo(0, 0)
  }, [])
  const verElemento = useCallback((e: Elemento) => {
    irASeccion('listas')
    setAbierta(e.listaId)
    setDialogo({ cual: 'elemento', id: e.id })
  }, [irASeccion])
  const [visto, setVisto] = useState(() => irA(hoy, hoy))

  const [tour, setTour] = useState(false)
  const verTour = useCallback(() => {
    irASeccion('hoy')
    setVisto(irA(hoy, hoy))
    setTour(true)
  }, [irASeccion, hoy])
  const acabarTour = useCallback(() => setTour(false), [])

  // A medianoche, o al cerrar el formulario que la esperaba, se pasa al día nuevo.
  const corregido = alDia(visto, hoy, dialogo !== null)
  if (corregido !== visto) setVisto(corregido)

  const listo = estado.clase === 'lista'
  const contenido: Contenido = listo ? estado : CONTENIDO_VACIO
  const bienvenida = listo && tocaBienvenida(contenido)
  useTema(listo, contenido.ajustes)
  const google = useGoogle(cartero, contenido, hoy)
  const contexto = useMemo((): Contexto => ({ ...contenido, tienda, google, cartero, hoy, abrir: setDialogo, avisar, irASeccion, abrirLista, verElemento, verTour }), [contenido, tienda, google, cartero, hoy, avisar, irASeccion, abrirLista, verElemento, verTour])
  // Mientras se leen los datos manda lo que `tema.js` haya aplicado: así no se ve un estilo y luego otro.
  const estilo = (listo ? temaDe(contenido.ajustes).estilo : (document.documentElement.dataset.estilo ?? 'pixel')) as IdEstilo
  const cerrar = useCallback(() => setDialogo(null), [])
  const quitarHecho = useCallback(() => setHecho(null), [])
  // Lo de la segunda carpeta espera su turno: no quita de la vista un «Deshacer».
  useAvisoCopias(tienda, listo && hecho === null, setHecho)
  const id = dialogo && 'id' in dialogo ? dialogo.id : undefined
  const elegido = contenido.habitos.find((h) => h.id === id)
  const tarjeta = contenido.tarjetas.find((t) => t.id === id)
  const evento = contenido.eventos.find((e) => e.id === id)
  const movimiento = contenido.movimientos.find((m) => m.id === id)
  const objetivo = contenido.objetivos.find((o) => o.id === id)
  const calendario = contenido.calendarios.find((c) => c.id === id)
  const deGoogle = dialogo?.cual === 'google' ? google.eventos.find((e) => e.id === id) : undefined
  const vacaciones = contenido.vacaciones.find((v) => v.id === id)
  const lista = contenido.listas.find((l) => l.id === id)
  const elemento = dialogo?.cual === 'elemento' ? contenido.elementos.find((e) => e.id === id) : undefined
  const suLista = elemento && contenido.listas.find((l) => l.id === elemento.listaId)
  // A quien ya usaba Lumbre se le pregunta una vez, al abrirla. A quien empieza, en la bienvenida.
  const mudanza = useLugar(tienda, listo)?.mudanza
  const [enterado, setEnterado] = useState(false)
  // Lo primero que se ve, antes que cualquier otra pregunta.
  const mudada = listo && !bienvenida && !tour && dialogo === null && !enterado ? mudanza : null
  const preguntar = listo && !bienvenida && !tour && dialogo === null && !mudada && tocaPreguntar(contenido.ajustes)

  if (estado.clase === 'problema') return <Problema apertura={estado} tienda={tienda} />
  if (estado.clase === 'sin_permiso') return <ContextoEstilo value={estilo}><BarraDesplazamiento /><PedirPermiso tienda={tienda} trae={estado.trae} ahora={ahora} /></ContextoEstilo>
  return (
    // Con otro idioma se monta todo de nuevo: hay textos ya calculados que, si no, se quedarían en el de antes.
    <ContextoEstilo key={idioma} value={estilo}>
    <ContextoApp value={contexto}>
      <BarraDesplazamiento />
      {!bienvenida && <MenuLateral actual={seccion} alElegir={irASeccion} />}
      {bienvenida ? (
        <Bienvenida ahora={ahora} />
      ) : seccion === 'hoy' ? (
        <Hoy ahora={ahora} hoy={hoy} dia={corregido.dia} listo={listo} alIr={(dia) => setVisto(irA(dia, hoy))} tour={tour} alAcabarTour={acabarTour} />
      ) : seccion === 'habitos' ? (
        <Habitos />
      ) : seccion === 'calendario' ? (
        <Calendario ahora={ahora} />
      ) : seccion === 'dinero' ? (
        <Dinero />
      ) : seccion === 'objetivos' ? (
        <Objetivos />
      ) : seccion === 'listas' ? (
        <Listas abierta={abierta} />
      ) : seccion === 'album' ? (
        <Album />
      ) : (
        <Ajustes />
      )}
      {dialogo?.cual === 'ciudad' && <ElegirCiudad alCerrar={cerrar} />}
      {dialogo?.cual === 'plantilla' && <Plantilla primeraVez={bienvenida} alCerrar={cerrar} />}
      {dialogo?.cual === 'habito' && <FormularioHabito {...(elegido && { habito: elegido })} comoTarjeta={dialogo.tarjeta === true} alCerrar={cerrar} />}
      {dialogo?.cual === 'tarjeta' && <FormularioTarjeta {...(tarjeta && { tarjeta })} alCerrar={cerrar} />}
      {dialogo?.cual === 'vaciar' && <VaciarCabeza alCerrar={cerrar} />}
      {dialogo?.cual === 'pausas' && <FormularioPausas alCerrar={cerrar} />}
      {dialogo?.cual === 'valor' && elegido && <FormularioValor habito={elegido} dia={dialogo.dia} alCerrar={cerrar} />}
      {dialogo?.cual === 'evento' && (evento ?? dialogo.nuevo ?? dialogo.rapido) && (
        <FormularioEvento {...(evento && { evento })} {...(dialogo.nuevo && { nuevo: dialogo.nuevo })} {...(dialogo.rapido && { rapido: dialogo.rapido })} alCerrar={cerrar} />
      )}
      {dialogo?.cual === 'movimiento' && <FormularioMovimiento {...(movimiento && { movimiento })} dia={dialogo.dia ?? hoy} alCerrar={cerrar} />}
      {dialogo?.cual === 'categorias' && <FormularioCategorias alCerrar={cerrar} />}
      {dialogo?.cual === 'limite' && <FormularioLimite alCerrar={cerrar} />}
      {dialogo?.cual === 'objetivo' && <FormularioObjetivo {...(objetivo && { objetivo })} alCerrar={cerrar} />}
      {dialogo?.cual === 'vacaciones' && <FormularioVacaciones {...(vacaciones && { vacaciones })} alCerrar={cerrar} />}
      {dialogo?.cual === 'cumple' && <FormularioCumple alCerrar={cerrar} />}
      {dialogo?.cual === 'lista' && <FormularioLista key={dialogo.id ?? 0} {...(lista && { lista })} {...(dialogo.plantilla && { plantilla: dialogo.plantilla })} alCerrar={cerrar} />}
      {elemento && suLista && <DetalleElemento key={elemento.id} lista={suLista} elemento={elemento} {...(dialogo?.cual === 'elemento' && dialogo.editar && { editar: dialogo.editar })} alCerrar={cerrar} />}
      {dialogo?.cual === 'pegar' && lista && <PegarVarias lista={lista} texto={dialogo.texto ?? ''} alCerrar={cerrar} />}
      {dialogo?.cual === 'resumen' && lista && <ResumenLista lista={lista} alCerrar={cerrar} />}
      {dialogo?.cual === 'elegir' && lista && <ElegirPorMi lista={lista} alCerrar={cerrar} />}
      {dialogo?.cual === 'del-dia' && <DelDia dia={dialogo.dia} alCerrar={cerrar} />}
      {dialogo?.cual === 'dia' && <TodoElDia dia={dialogo.dia} alCerrar={cerrar} />}
      {deGoogle && <DetalleGoogle evento={deGoogle} alCerrar={cerrar} />}
      {dialogo?.cual === 'conectar-google' && (dialogo.id === undefined || calendario) && <ConectarGoogle {...(calendario && { calendario })} alCerrar={cerrar} />}
      {dialogo?.cual === 'editar-google' && calendario && <EditarGoogle calendario={calendario} alCerrar={cerrar} />}
      {dialogo?.cual === 'ficha' && <FichaAlbum id={dialogo.ficha} alCerrar={cerrar} />}
      {mudada && <AvisoMudanza mudanza={mudada} alCerrar={() => { setEnterado(true); void tienda.lugar.mudanzaVista().catch(() => undefined) }} />}
      {preguntar && <FormularioCumple primeraVez alCerrar={() => tienda.ajustar(CLAVE_PREGUNTADO, 'si')} />}
      {listo && !bienvenida && <Logros tour={tour} />}
      {hecho && <Aviso aviso={hecho} alQuitar={quitarHecho} />}
      {aviso && (
        <AvisoGuardar texto={aviso} alQuitar={() => tienda.quitarAviso()} />
      )}
      {Panel && (
        <Suspense>
          <Panel />
        </Suspense>
      )}
    </ContextoApp>
    </ContextoEstilo>
  )
}
