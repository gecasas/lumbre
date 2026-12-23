import { useEffect, useRef } from 'react'

/** Píxeles del borde derecho en que aparece al acercar el ratón. */
const CERCA = 36
const SE_QUEDA = 900
const MINIMO = 48

/**
 * Superpuesta, para no quitar ancho al paisaje. No pasa por React: se mueve con cada desplazamiento.
 * El teclado y la rueda desplazan la página como siempre; esto solo lo enseña y deja tirar con el ratón.
 */
export function BarraDesplazamiento() {
  const zona = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const barra = zona.current!
    const tirador = barra.firstElementChild as HTMLElement
    const pagina = document.documentElement
    let espera = 0
    /** Dónde se agarró, medido desde lo alto del tirador. */
    let agarre: number | null = null

    const medidas = () => {
      const alto = innerHeight
      const largo = Math.max(MINIMO, (alto * alto) / pagina.scrollHeight)
      return { largo, recorrido: alto - largo, oculto: pagina.scrollHeight - alto }
    }
    const colocar = () => {
      const { largo, recorrido, oculto } = medidas()
      tirador.style.height = `${Math.round(largo)}px`
      tirador.style.transform = `translateY(${Math.round((scrollY / Math.max(1, oculto)) * recorrido)}px)`
      return oculto > 1
    }
    const ocultar = () => {
      if (agarre === null) barra.dataset.visible = 'false'
    }
    const mostrar = () => {
      clearTimeout(espera)
      if (!colocar()) return ocultar()
      barra.dataset.visible = 'true'
      espera = window.setTimeout(ocultar, SE_QUEDA)
    }
    const irA = (y: number) => {
      const { recorrido, oculto } = medidas()
      scrollTo(0, ((y - agarre!) / recorrido) * oculto)
    }
    const mover = (e: PointerEvent) => {
      if (agarre !== null) irA(e.clientY)
      else if (e.clientX >= innerWidth - CERCA) mostrar()
    }
    const agarrar = (e: PointerEvent) => {
      e.preventDefault()
      const { top, height } = tirador.getBoundingClientRect()
      const dentro = e.clientY >= top && e.clientY <= top + height
      agarre = dentro ? e.clientY - top : height / 2
      barra.dataset.tirando = 'true'
      barra.setPointerCapture(e.pointerId)
      if (!dentro) irA(e.clientY)
    }
    const soltar = () => {
      agarre = null
      barra.dataset.tirando = 'false'
      mostrar()
    }
    const medir = new ResizeObserver(() => void (barra.dataset.visible === 'true' && mostrar()))
    medir.observe(document.body)
    addEventListener('scroll', mostrar, { passive: true })
    addEventListener('pointermove', mover, { passive: true })
    barra.addEventListener('pointerdown', agarrar)
    barra.addEventListener('lostpointercapture', soltar)
    return () => {
      clearTimeout(espera)
      medir.disconnect()
      removeEventListener('scroll', mostrar)
      removeEventListener('pointermove', mover)
      barra.removeEventListener('pointerdown', agarrar)
      barra.removeEventListener('lostpointercapture', soltar)
    }
  }, [])
  return <div ref={zona} className="barra" aria-hidden="true"><div /></div>
}
