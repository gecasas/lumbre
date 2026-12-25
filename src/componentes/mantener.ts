/** Mantener pulsado: lo que cuesta más que un clic. Aquí están los tiempos y las reglas, sin React ni pantalla. */

/** Milisegundos que hay que aguantar en cada cosa. Se ajustan aquí y en ningún otro sitio. */
export const MANTENER = { caida: 2000, paso: 1000, objetivo: 2000 } as const

/** Cómo se siente, en milisegundos. `clicCorto`: por debajo de esto, soltar enseña la pista. */
export const SENTIR = { clicCorto: 350, vaciar: 280, golpe: 450, pista: 1800 } as const

/** El clic que el navegador manda al soltar llega justo detrás: ese no cuenta. */
const COLA_DEL_CLIC = 60

export type Fase = 'quieta' | 'llena' | 'vacia' | 'hecha'

interface Opciones {
  /** Donde se escucha mientras se aprieta: soltar o salir puede pasar fuera del botón. */
  ventana: EventTarget
  /** Lo que hay que aguantar ahora, o `null` si basta un clic normal. */
  dura: () => number | null
  /** `parte`, de 0 a 1: hasta dónde había llegado la barra. */
  alCambiar: (fase: Fase, parte: number) => void
  /** Una sola vez, justo al llenarse. */
  alLlenar: () => void
  /** El clic normal, cuando no hay nada que aguantar. */
  alPulsar: () => void
  alPista: () => void
}

interface Puntero {
  button: number
  isPrimary: boolean
  currentTarget: { getBoundingClientRect: () => { left: number; right: number; top: number; bottom: number } }
}
interface Tecla { key: string; repeat: boolean; ctrlKey: boolean; altKey: boolean; metaKey: boolean; preventDefault: () => void }

export interface Mantener {
  alBajar: (e: Puntero) => void
  alTeclear: (e: Tecla) => void
  alClic: (e: { detail: number }) => void
  /** Al quitar el botón: ni registra ni sigue escuchando. */
  quitar: () => void
}

export function crearMantener({ ventana, dura, alCambiar, alLlenar, alPulsar, alPista }: Opciones): Mantener {
  let fase: Fase = 'quieta'
  let [desde, tope] = [0, 0]
  /** Desde que se aprieta hasta que se suelta, los clics no son del usuario. */
  let apretado = false
  let espera: ReturnType<typeof setTimeout> | undefined
  let cola: ReturnType<typeof setTimeout> | undefined
  let callar = () => undefined as void

  const pasar = (nueva: Fase, parte = 0, vuelve?: number) => {
    clearTimeout(espera)
    fase = nueva
    if (vuelve !== undefined) espera = setTimeout(() => pasar('quieta'), vuelve)
    alCambiar(nueva, parte)
  }
  const cancelar = () => {
    if (fase === 'llena') pasar('vacia', Math.min(1, (performance.now() - desde) / tope), SENTIR.vaciar)
  }
  const terminar = () => {
    callar()
    clearTimeout(cola)
    cola = setTimeout(() => { apretado = false }, COLA_DEL_CLIC)
  }
  const soltar = () => {
    const corto = fase === 'llena' && performance.now() - desde < SENTIR.clicCorto
    cancelar()
    terminar()
    if (corto) alPista()
  }
  const dejar = () => {
    cancelar()
    terminar()
  }

  const apretar = (ms: number, oidos: Record<string, (e: Event) => void>) => {
    // Si algo ya apretaba (una tecla y el ratón a la vez), lo de antes se cancela: nunca hay dos en marcha.
    cancelar()
    callar()
    clearTimeout(cola)
    apretado = true
    desde = performance.now()
    tope = ms
    const todos: Record<string, (e: Event) => void> = {
      // Solo la ventana: al apretar, lo que tenía el foco también lo pierde y pasa por aquí.
      blur: (e) => { if (e.target === ventana) dejar() },
      visibilitychange: dejar,
      scroll: cancelar,
      // En pantallas táctiles, aguantar el dedo abriría el menú.
      contextmenu: (e) => e.preventDefault(),
      keydown: (e) => {
        if ((e as KeyboardEvent).key !== 'Escape' || fase !== 'llena') return
        e.stopPropagation()
        cancelar()
      },
      ...oidos,
    }
    for (const [cual, oido] of Object.entries(todos)) ventana.addEventListener(cual, oido, true)
    callar = () => {
      for (const [cual, oido] of Object.entries(todos)) ventana.removeEventListener(cual, oido, true)
      callar = () => undefined
    }
    pasar('llena')
    espera = setTimeout(() => {
      pasar('hecha', 1, SENTIR.golpe)
      alLlenar()
    }, ms)
  }

  return {
    alBajar(e) {
      const ms = dura()
      if (ms === null || e.button !== 0 || !e.isPrimary) return
      // El sitio de antes de hundirse: si no, en el borde el botón se iría de debajo del puntero.
      const { left, right, top, bottom } = e.currentTarget.getBoundingClientRect()
      apretar(ms, {
        pointermove: (m) => {
          const { clientX: x, clientY: y } = m as PointerEvent
          if (x < left || x > right || y < top || y > bottom) cancelar()
        },
        pointerup: soltar,
        pointercancel: dejar,
      })
    },
    alTeclear(e) {
      if ((e.key !== 'Enter' && e.key !== ' ') || e.ctrlKey || e.altKey || e.metaKey) return
      const ms = dura()
      // Una tecla que se repite no pulsa: ni empieza otra vez ni deshace lo que se acaba de hacer.
      if (e.repeat || apretado || ms !== null) e.preventDefault()
      if (e.repeat || ms === null) return
      const { key } = e
      apretar(ms, {
        keyup: (k) => {
          if ((k as KeyboardEvent).key !== key) return
          k.preventDefault()
          soltar()
        },
        focusin: dejar,
      })
    },
    alClic({ detail }) {
      if (apretado) return
      if (dura() === null) alPulsar()
      // Un clic sin puntero ni tecla: un lector de pantalla.
      else if (detail === 0) alPista()
    },
    quitar() {
      clearTimeout(espera)
      clearTimeout(cola)
      callar()
      fase = 'quieta'
      apretado = false
    },
  }
}
