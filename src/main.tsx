import '@fontsource/atkinson-hyperlegible/latin-400.css'
import '@fontsource/atkinson-hyperlegible/latin-700.css'
import '@fontsource/jersey-15/latin-400.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { crearDatosTauri } from './datos/tauri'
import { crearTienda } from './estado/tienda'
import { crearGoogle } from './google/estado'
import { crearLector } from './google/lector'
import './estilos/colores.css'
import './estilos/estilo-pixel.css'
import './estilos/base.css'
import './estilos/controles.css'
import './estilos/habitos.css'
import './estilos/hoy.css'
import './estilos/calendario.css'
import './estilos/dinero.css'
import './estilos/objetivos.css'
import './estilos/paisaje.css'
import './estilos/bienvenida.css'
import './estilos/tour.css'
import './estilos/movimiento.css'
import './estilos/fuentes.css'
import './estilos/estilo-limpio.css'
import './estilos/estilo-editorial.css'
import './estilos/estilo-tactil.css'
import './estilos/fechas.css'
import './estilos/mantener.css'
import './estilos/listas.css'
import './estilos/ordenar.css'
import './estilos/trofeos.css'
import './estilos/google.css'
import { leerArranque, seguirIdioma } from './idioma/arranque'
import { seguirEscala } from './paisaje/escala'

if (import.meta.env.MODE === 'medir') void import('./desarrollo/medicion')

// En la app final la condición es falsa: los datos de ejemplo no entran ni en el paquete.
const datos =
  import.meta.env.DEV || import.meta.env.MODE === 'medir'
    ? await (await import('./desarrollo/datosDePrueba')).elegirDatos()
    : crearDatosTauri()
const tienda = crearTienda(datos, leerArranque())
seguirIdioma(tienda)
const cartero = crearGoogle(datos, crearLector())

// En Windows, el botón derecho sacaría el menú de un navegador: recargar, imprimir… Al escribir sí hace falta, para pegar.
if (import.meta.env.PROD && navigator.userAgent.includes('Windows'))
  addEventListener('contextmenu', (e) => {
    if (!(e.target as Element).closest('input, textarea')) e.preventDefault()
  })

seguirEscala()
void tienda.recargar()
createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <App tienda={tienda} cartero={cartero} />
  </StrictMode>,
)
