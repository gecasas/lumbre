import { lazy, Suspense, useCallback, useMemo, useState, useSyncExternalStore } from 'react'
import { tocaBienvenida } from './bienvenida/bienvenida'
import { Bienvenida } from './bienvenida/interfaz/Bienvenida'
import { Plantilla } from './bienvenida/interfaz/Plantilla'
import { FormularioEvento } from './calendario/interfaz/FormularioEvento'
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
import { FormularioHabito } from './habitos/interfaz/FormularioHabito'
import { FormularioPausas } from './habitos/interfaz/FormularioPausas'
import { FormularioValor } from './habitos/interfaz/FormularioValor'
import { FormularioTarjeta } from './hoy/interfaz/FormularioTarjeta'
import { VaciarCabeza } from './hoy/interfaz/VaciarCabeza'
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
import { Objetivos } from './secciones/Objetivos'
import { Problema } from './secciones/Problema'
import { useTema } from './tema/aplicar'
import { ContextoEstilo, type IdEstilo } from './tema/estilo'
import { temaDe } from './tema/temas'

// En la app final la condición es falsa y el panel ni siquiera entra en el paquete.
const Panel =
  import.meta.env.DEV || import.meta.env.MODE === 'medir'
    ? lazy(() => import('./desarrollo/PanelDesarrollo'))
    : null

export function App({ tienda }: { tienda: Tienda }) {
  const estado = useSyncExternalStore(tienda.suscribir, tienda.leer)
  const aviso = useSyncExternalStore(tienda.suscribir, tienda.leerAviso)
  const ahora = useAhora()
  const hoy = fechaLocal(ahora)
  const [seccion, setSeccion] = useState<IdSeccion>('hoy')
  const [dialogo, setDialogo] = useState<Dialogo | null>(null)
  const [hecho, setHecho] = useState<Hecho | null>(null)
  const avisar = useCallback((a: Hecho) => {
    const { deshacer } = a
    // Si no se puede deshacer, hay que decirlo: parecería que sí.
    setHecho(!deshacer ? a : { ...a, deshacer: async () => { try { await deshacer() } catch (e) { setHecho({ texto: `No se ha podido deshacer. ${(e as Error).message}` }) } } })
  }, [])
  const irASeccion = useCallback((s: IdSeccion) => {
    // Al bajar en el menú, la sección entra desde abajo; al subir, desde arriba.
    const puesto = (id: string | undefined) => SECCIONES.findIndex((x) => x.id === id)
    const raiz = document.documentElement.dataset
    raiz.sentido = puesto(s) < puesto(raiz.seccion ?? 'hoy') ? 'sube' : 'baja'
    raiz.seccion = s
    setSeccion(s)
    scrollTo(0, 0)
  }, [])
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
  const contexto = useMemo((): Contexto => ({ ...contenido, tienda, hoy, abrir: setDialogo, avisar, irASeccion, verTour }), [contenido, tienda, hoy, avisar, irASeccion, verTour])
  // Mientras se leen los datos manda lo que `tema.js` haya aplicado: así no se ve un estilo y luego otro.
  const estilo = (listo ? temaDe(contenido.ajustes).estilo : (document.documentElement.dataset.estilo ?? 'pixel')) as IdEstilo
  const cerrar = useCallback(() => setDialogo(null), [])
  const quitarHecho = useCallback(() => setHecho(null), [])
  const id = dialogo && 'id' in dialogo ? dialogo.id : undefined
  const elegido = contenido.habitos.find((h) => h.id === id)
  const tarjeta = contenido.tarjetas.find((t) => t.id === id)
  const evento = contenido.eventos.find((e) => e.id === id)
  const movimiento = contenido.movimientos.find((m) => m.id === id)
  const objetivo = contenido.objetivos.find((o) => o.id === id)
  const vacaciones = contenido.vacaciones.find((v) => v.id === id)
  // A quien ya usaba Lumbre se le pregunta una vez, al abrirla. A quien empieza, en la bienvenida.
  const preguntar = listo && !bienvenida && !tour && dialogo === null && tocaPreguntar(contenido.ajustes)

  if (estado.clase === 'problema') return <Problema apertura={estado} tienda={tienda} />
  return (
    <ContextoEstilo value={estilo}>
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
      {preguntar && <FormularioCumple primeraVez alCerrar={() => tienda.ajustar(CLAVE_PREGUNTADO, 'si')} />}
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
