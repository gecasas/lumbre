/** Solo en la compilación `medir`: cuenta cuándo se puede usar Hoy y cuántos fotogramas se pintan. */
import type { Tiempo } from '../paisaje/escena'
import type { Estacion, Fiesta } from '../paisaje/estacion'
import { forzar, lanzar, leerForzado } from '../paisaje/forzado'
import { contador } from '../paisaje/motor'
import { ejecutarGuion } from './guion'
import { simular, simularReloj } from '../reloj/simulacion'

interface Puente {
  invoke<T>(orden: string, datos?: object): Promise<T>
}
const tauri = (window as { __TAURI_INTERNALS__?: Puente }).__TAURI_INTERNALS__

function anotar(datos: object): void {
  const linea = JSON.stringify({ t: Date.now(), ...datos })
  if (tauri) void tauri.invoke('anotar', { linea })
  else void fetch('/anotar', { method: 'POST', body: linea })
}

/** La misma escena en Tauri (variable LUMBRE_ESCENA) y en Chrome (dirección): `minutos=780&tiempo=lluvia`. */
async function prepararEscena(): Promise<void> {
  const p = new URLSearchParams(tauri ? await tauri.invoke<string>('escena') : location.search)
  if (!p.size) return
  const reloj = p.get('reloj')
  if (reloj) simularReloj(reloj)
  simular({
    minutos: p.has('minutos') ? Number(p.get('minutos')) : null,
    fecha: p.get('fecha'),
    tiempo: p.get('tiempo') as Tiempo | null,
  })
  if (p.has('epoca')) forzar({ epoca: p.get('epoca') as Estacion | Fiesta })
  // Una sorpresa sin parar, para medir: `sorpresa=reyes`.
  const sorpresa = p.get('sorpresa')
  if (sorpresa) setInterval(() => leerForzado().sorpresa || lanzar(sorpresa, p.has('forma') ? Number(p.get('forma')) : undefined), 250)
  const guion = p.get('guion')
  if (guion) setTimeout(() => void ejecutarGuion(guion, anotar), 1200)
}

const alPrimerFotograma = () => {
  if (contador.fotogramas === 0) return void requestAnimationFrame(alPrimerFotograma)
  // Dos cuadros después, lo pintado ya se ha enviado a la pantalla.
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      anotar({ listo: true, ancho: innerWidth, alto: innerHeight, densidad: devicePixelRatio })
      void prepararEscena()
    }),
  )
}
alPrimerFotograma()

/** Con los datos leídos y todos los bloques puestos. */
const alUsarHoy = () => {
  if (!document.querySelector('.bloque, .vacio-habitos')) return void requestAnimationFrame(alUsarHoy)
  requestAnimationFrame(() => setTimeout(() => anotar({ usable: true, desdeLaPagina: Math.round(performance.now()) })))
}
alUsarHoy()

let antes = 0
setInterval(() => {
  anotar({ fotogramas: contador.fotogramas - antes, ms: contador.msPintando, oculta: document.hidden })
  antes = contador.fotogramas
}, 1000)
