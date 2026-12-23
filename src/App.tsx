import { lazy, Suspense, useState } from 'react'
import { MenuLateral } from './navegacion/MenuLateral'
import { SECCIONES, type IdSeccion } from './navegacion/secciones'
import { Hoy } from './secciones/Hoy'
import { Vacia } from './secciones/Vacia'

// En la app final la condición es falsa y el panel ni siquiera entra en el paquete.
const Panel =
  import.meta.env.DEV || import.meta.env.MODE === 'medir'
    ? lazy(() => import('./desarrollo/PanelDesarrollo'))
    : null

export function App() {
  const [actual, setActual] = useState<IdSeccion>('hoy')
  return (
    <>
      <MenuLateral actual={actual} alElegir={setActual} />
      {actual === 'hoy' ? <Hoy /> : <Vacia key={actual} nombre={SECCIONES.find((s) => s.id === actual)!.nombre} />}
      {Panel && (
        <Suspense>
          <Panel />
        </Suspense>
      )}
    </>
  )
}
