/**
 * Un único reloj para todo lo que se mueve. Presentar cada fotograma es lo que más cuesta, así que
 * el paisaje y los fuegos se pintan en los mismos: animar algo más no añade presentaciones.
 */
const FPS = 12
const INTERVALO = 1000 / FPS
/** Medio cuadro de una pantalla de 60 Hz: compensa la espera media de requestAnimationFrame. */
const MARGEN_CUADRO = 8

type Pintar = (tic: number) => void
const oyentes = new Map<Pintar, number>()

let tic = 0
let espera = 0
let cuadro = 0
let siguiente = 0
let quieto: MediaQueryList | undefined

function parar(): void {
  clearTimeout(espera)
  cancelAnimationFrame(cuadro)
  espera = cuadro = 0
}

// El temporizador marca el ritmo y requestAnimationFrame evita pintar lo que nadie ve.
// Se apunta a una hora fija y no a «dentro de 83 ms», para que los retrasos no se acumulen.
function programar(): void {
  const ahora = performance.now()
  siguiente = Math.max(siguiente + INTERVALO, ahora)
  espera = window.setTimeout(() => {
    tic++
    const toca = [...oyentes].filter(([, cada]) => tic % cada === 0)
    if (!toca.length) return programar()
    cuadro = requestAnimationFrame(() => {
      for (const [pintar] of toca) if (oyentes.has(pintar)) pintar(tic)
      programar()
    })
  }, siguiente - ahora - MARGEN_CUADRO)
}

function arrancar(): void {
  parar()
  if (document.hidden || !oyentes.size) return
  for (const pintar of oyentes.keys()) pintar(tic)
  if (!quieto?.matches) programar()
}

/** Pinta ya una vez y después cada `cada` tics, mientras la ventana se vea. Devuelve cómo dejarlo. */
export function alLatir(pintar: Pintar, cada = 1): () => void {
  if (!quieto) {
    quieto = matchMedia('(prefers-reduced-motion: reduce)')
    quieto.addEventListener('change', arrancar)
    document.addEventListener('visibilitychange', arrancar)
  }
  oyentes.set(pintar, cada)
  if (oyentes.size === 1) arrancar()
  else pintar(tic)
  return () => {
    oyentes.delete(pintar)
    if (!oyentes.size) parar()
  }
}
