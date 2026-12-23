import { lazy, Suspense, useCallback, useMemo, useState, useSyncExternalStore } from 'react'
import { BarraDesplazamiento } from './componentes/BarraDesplazamiento'
import { ContextoApp, type Contexto, type Dialogo } from './estado/contexto'
import type { Contenido } from './datos/datos'
import type { Tienda } from './estado/tienda'
import { FormularioHabito } from './habitos/interfaz/FormularioHabito'
import { FormularioPausas } from './habitos/interfaz/FormularioPausas'
import { FormularioValor } from './habitos/interfaz/FormularioValor'
import { FormularioTarjeta } from './hoy/interfaz/FormularioTarjeta'
import { VaciarCabeza } from './hoy/interfaz/VaciarCabeza'
import { MenuLateral } from './navegacion/MenuLateral'
import { SECCIONES, type IdSeccion } from './navegacion/secciones'
import { alDia, irA } from './reloj/diaVisto'
import { fechaLocal } from './reloj/fechas'
import { useAhora } from './reloj/useAhora'
import { Ajustes } from './secciones/Ajustes'
import { Habitos } from './secciones/Habitos'
import { Hoy } from './secciones/Hoy'
import { Problema } from './secciones/Problema'
import { Vacia } from './secciones/Vacia'

// En la app final la condición es falsa y el panel ni siquiera entra en el paquete.
const Panel =
  import.meta.env.DEV || import.meta.env.MODE === 'medir'
    ? lazy(() => import('./desarrollo/PanelDesarrollo'))
    : null

const NADA: Contenido = { habitos: [], pausas: [], tarjetas: [], animos: new Map(), pendientes: [], ajustes: new Map() }

export function App({ tienda }: { tienda: Tienda }) {
  const estado = useSyncExternalStore(tienda.suscribir, tienda.leer)
  const aviso = useSyncExternalStore(tienda.suscribir, tienda.leerAviso)
  const ahora = useAhora()
  const hoy = fechaLocal(ahora)
  const [seccion, setSeccion] = useState<IdSeccion>('hoy')
  const [dialogo, setDialogo] = useState<Dialogo | null>(null)
  const [visto, setVisto] = useState(() => irA(hoy, hoy))

  // A medianoche, o al cerrar el formulario que la esperaba, se pasa al día nuevo.
  const corregido = alDia(visto, hoy, dialogo !== null)
  if (corregido !== visto) setVisto(corregido)

  const listo = estado.clase === 'lista'
  const contenido: Contenido = listo ? estado : NADA
  const contexto = useMemo((): Contexto => ({ ...contenido, tienda, hoy, abrir: setDialogo }), [contenido, tienda, hoy])
  const cerrar = useCallback(() => setDialogo(null), [])
  const id = dialogo && 'id' in dialogo ? dialogo.id : undefined
  const elegido = contenido.habitos.find((h) => h.id === id)
  const tarjeta = contenido.tarjetas.find((t) => t.id === id)

  if (estado.clase === 'problema') return <Problema apertura={estado} tienda={tienda} />
  return (
    <ContextoApp value={contexto}>
      <BarraDesplazamiento />
      <MenuLateral actual={seccion} alElegir={setSeccion} />
      {seccion === 'hoy' ? (
        <Hoy ahora={ahora} hoy={hoy} dia={corregido.dia} listo={listo} alIr={(dia) => setVisto(irA(dia, hoy))} />
      ) : seccion === 'habitos' ? (
        <Habitos />
      ) : seccion === 'ajustes' ? (
        <Ajustes />
      ) : (
        <Vacia key={seccion} nombre={SECCIONES.find((s) => s.id === seccion)!.nombre} />
      )}
      {dialogo?.cual === 'habito' && <FormularioHabito {...(elegido && { habito: elegido })} comoTarjeta={dialogo.tarjeta === true} alCerrar={cerrar} />}
      {dialogo?.cual === 'tarjeta' && <FormularioTarjeta {...(tarjeta && { tarjeta })} alCerrar={cerrar} />}
      {dialogo?.cual === 'vaciar' && <VaciarCabeza alCerrar={cerrar} />}
      {dialogo?.cual === 'pausas' && <FormularioPausas alCerrar={cerrar} />}
      {dialogo?.cual === 'valor' && elegido && <FormularioValor habito={elegido} dia={dialogo.dia} alCerrar={cerrar} />}
      {aviso && (
        <div role="alert" className="aviso-guardar">
          {aviso}
          <button className="boton" onClick={() => tienda.quitarAviso()}>Entendido</button>
        </div>
      )}
      {Panel && (
        <Suspense>
          <Panel />
        </Suspense>
      )}
    </ContextoApp>
  )
}
