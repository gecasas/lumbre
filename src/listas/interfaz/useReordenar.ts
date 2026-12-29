import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'

export interface Asa {
  onPointerDown: (e: PointerEvent<HTMLElement>) => void
  onKeyDown: (e: KeyboardEvent) => void
}

const BORDE = 70
/** Los elementos llevan `data-orden` con su número y dentro un asa con `data-asa`. Mientras se arrastra, los demás se apartan; se guarda al soltar. */
export function useReordenar(ids: readonly number[], alSoltar: (ids: number[]) => void) {
  const [orden, setOrden] = useState<number[] | null>(null)
  const [llevando, setLlevando] = useState<number | null>(null)
  // Lo último, sin esperar a que se pinte: al soltar deprisa, el estado aún puede ir un paso por detrás.
  const ultimo = useRef<number[] | null>(null)
  const punto = useRef<[number, number]>([0, 0])
  const encima = useRef<number | null>(null)
  const enfocar = useRef<number | null>(null)
  const vista = orden ?? ids

  // Al cambiar de sitio, el navegador puede soltar el foco del asa.
  useLayoutEffect(() => {
    if (enfocar.current === null) return
    document.querySelector<HTMLElement>(`[data-asa='${enfocar.current}']`)?.focus()
    enfocar.current = null
  })

  const llevar = (id: number, hasta: number): number[] => {
    const nuevo = (ultimo.current ?? ids).filter((x) => x !== id)
    nuevo.splice(hasta, 0, id)
    return nuevo
  }
  const acabar = (guardar: boolean) => {
    if (guardar && ultimo.current) alSoltar(ultimo.current)
    ultimo.current = null
    setOrden(null)
    setLlevando(null)
    encima.current = null
  }
  const mirar = (id: number) => {
    const sobre = Number(document.elementFromPoint(...punto.current)?.closest<HTMLElement>('[data-orden]')?.dataset.orden ?? NaN)
    // Solo cuenta al entrar en otro: si no, dos de distinto tamaño se cambiarían sin parar.
    if (Number.isNaN(sobre) || sobre === encima.current) return
    encima.current = sobre
    const hasta = (ultimo.current ?? ids).indexOf(sobre)
    if (sobre !== id && hasta >= 0) setOrden((ultimo.current = llevar(id, hasta)))
  }
  // Cerca del borde la página corre sola, aunque el ratón se quede quieto.
  const alCorrer = useEffectEvent(() => {
    const y = punto.current[1]
    const salto = y < BORDE ? -12 : y > innerHeight - BORDE ? 12 : 0
    if (!salto || llevando === null) return
    scrollBy(0, salto)
    mirar(llevando)
  })
  const alMover = useEffectEvent((e: globalThis.PointerEvent) => {
    punto.current = [e.clientX, e.clientY]
    if (llevando !== null) mirar(llevando)
  })
  const alAcabar = useEffectEvent(acabar)
  // Se escucha en la ventana: al cambiar de sitio en la página, el asa pierde el ratón que tuviera capturado.
  useEffect(() => {
    if (llevando === null) return
    const soltar = () => alAcabar(true)
    const dejar = () => alAcabar(false)
    addEventListener('pointermove', alMover)
    addEventListener('pointerup', soltar)
    addEventListener('pointercancel', dejar)
    let turno = requestAnimationFrame(function correr() {
      alCorrer()
      turno = requestAnimationFrame(correr)
    })
    return () => {
      removeEventListener('pointermove', alMover)
      removeEventListener('pointerup', soltar)
      removeEventListener('pointercancel', dejar)
      cancelAnimationFrame(turno)
    }
  }, [llevando])
  const asa = (id: number): Asa => ({
    onPointerDown(e) {
      if (e.button !== 0) return
      punto.current = [e.clientX, e.clientY]
      setLlevando(id)
    },
    onKeyDown(e) {
      const salto = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[e.key]
      if (!salto) return
      e.preventDefault()
      const hasta = vista.indexOf(id) + salto
      if (hasta < 0 || hasta >= vista.length) return
      enfocar.current = id
      alSoltar(llevar(id, hasta))
    },
  })
  return { vista, llevando, asa }
}
