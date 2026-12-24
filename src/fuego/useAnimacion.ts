import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import type { Tienda } from '../estado/tienda'
import type { FuegoVisto } from '../habitos/ayer'
import type { Habito, Pausa } from '../habitos/tipos'
import type { Fecha } from '../reloj/fechas'
import { anotarEstreno, claveFuego, nivelEstrenado, queAnimar, yaEstrenado, type Animacion, type Instante } from './cuando'
import type { Rastro } from './FuegoAnimado'

export interface DeQuien {
  habito: Habito
  pausas: readonly Pausa[]
  dia: Fecha
  hoy: Fecha
  tienda: Tienda
}
interface EnMarcha {
  animacion: Animacion
  /** Para qué fuego se pidió: si cambia por otra causa, deja de valer. */
  para: Instante
  /** La de «dejar algo» espera a que el fuego esté a la vista. */
  espera: boolean
}
const ROTULO = 2000
const mismo = (a: Instante, b: Instante) => a.dia === b.dia && a.hoy === b.hoy && a.fuego.racha === b.fuego.racha && a.fuego.modo === b.fuego.modo

/**
 * Decide si el fuego de un hábito se anima al cambiar. La marca ya está guardada y pintada: esto solo
 * añade el dibujo, y si se corta no pasa nada.
 */
export function useAnimacion({ habito: h, pausas, dia, hoy, tienda }: DeQuien, fuego: FuegoVisto, sitio: RefObject<HTMLElement | null>) {
  const [marcha, setMarcha] = useState<EnMarcha | null>(null)
  const [rotulo, setRotulo] = useState<Instante | null>(null)
  const antes = useRef<Instante | null>(null)
  const rastro = useRef<Rastro | null>(null)
  const ahora: Instante = { dia, hoy, valor: h.registros.get(hoy) ?? 0, fuego }
  const vale = marcha && mismo(marcha.para, ahora) ? marcha : null

  // Antes de pintar: así no se ve un instante el fuego final.
  useLayoutEffect(() => {
    const ajustes = () => {
      const e = tienda.leer()
      return e.clase === 'lista' ? e.ajustes.get(claveFuego(h.id)) : undefined
    }
    const nivel = nivelEstrenado(fuego)
    const animacion = queAnimar(antes.current, ahora, h.tipo, nivel > 0 && yaEstrenado(ajustes(), nivel, h, pausas, hoy))
    antes.current = ahora
    // Hay que hacerlo aquí: depende del fuego anterior y tiene que verse en el mismo cuadro que la marca.
    /* eslint-disable react-hooks/set-state-in-effect */
    if (!animacion) {
      if (marcha && !vale) {
        rastro.current = null
        setMarcha(null)
      }
      return
    }
    const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches
    const espera = animacion.escena === 'nuevo' && h.tipo === 'dejar'
    // Con el movimiento reducido el cambio es directo, pero cuenta como visto.
    if (reducido) {
      if (animacion.escena === 'nuevo') setTimeout(() => tienda.ajustar(claveFuego(h.id), anotarEstreno(nivel, hoy)))
      return
    }
    setMarcha({ animacion, para: ahora, espera })
    setRotulo(animacion.escena === 'nuevo' && !espera ? ahora : null)
    /* eslint-enable react-hooks/set-state-in-effect */
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo cuando cambia lo que se enseña
  }, [h, pausas, dia, hoy, fuego])

  const esperando = !!vale?.espera
  useEffect(() => {
    if (!esperando) return
    let reloj = 0
    const vigia = new IntersectionObserver(([e]) => {
      clearTimeout(reloj)
      // Medio segundo a la vista, para que dé tiempo a mirar.
      if (e!.isIntersecting) reloj = window.setTimeout(() => {
        setMarcha((m) => m && { ...m, espera: false })
        setRotulo(antes.current)
      }, 500)
    }, { threshold: 0.9 })
    const mirar = () => {
      vigia.disconnect()
      clearTimeout(reloj)
      if (!document.hidden && sitio.current) vigia.observe(sitio.current)
    }
    mirar()
    document.addEventListener('visibilitychange', mirar)
    return () => {
      vigia.disconnect()
      clearTimeout(reloj)
      document.removeEventListener('visibilitychange', mirar)
    }
  }, [esperando, sitio])

  const sale = vale && !vale.espera ? vale.animacion : null
  const estrena = sale?.escena === 'nuevo' ? sale : null
  useEffect(() => {
    if (estrena) tienda.ajustar(claveFuego(h.id), anotarEstreno(estrena.hasta, hoy))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- una vez por estreno
  }, [estrena])
  useEffect(() => {
    if (!rotulo) return
    const reloj = setTimeout(() => setRotulo(null), ROTULO)
    return () => clearTimeout(reloj)
  }, [rotulo])

  const alAcabar = useCallback(() => setMarcha(null), [])
  return { animacion: sale, espera: vale?.espera ? vale.animacion : null, rastro, rotulo: !!rotulo && mismo(rotulo, ahora), alAcabar }
}
