import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { useApp } from '../estado/contexto'
import { evaluar } from '../habitos/racha'
import { aplicar, leerSimulacion } from '../reloj/simulacion'
import { alturaSol, type Lugar } from './astros'
import { CATALOGO } from './catalogo'
import { alCelebrar, tomarCelebracion } from './celebraciones'
import { alEmpezar, alSalir, anotarSalida, CLAVE_DESDE, claveSorpresa, elegirForma, elegirGrande, elegirPequeno, instante, leerHistorial, type Rato } from './cuando'
import type { Tiempo } from './escena'
import { epocaDe } from './estacion'
import { alForzar, forzar, hayForzado, leerForzado } from './forzado'
import type { Actuacion } from './motor'
import { esGrande, type Momento, type Sorpresa } from './sorpresa'

/** Lo pequeño se mira a menudo; lo grande, una vez por minuto. */
const [CADA, GRANDE] = [10_000, 6] as const
/** Los fuegos esperan a que se haga de noche, o hasta un par de días. */
const CIEN = [100, 101, 102]
const [POR_PASO, POR_OBJETIVO] = ['globos', 'objetivo'] as const
const de = (id: string) => CATALOGO.find((s) => s.id === id)
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches
/** El paisaje está entero en la pantalla. */
const aLaVista = () => !document.hidden && scrollY <= 200

/** Qué hay en marcha. Lo de verdad se recuerda; lo del panel secreto no deja rastro. */
export function useSorpresas(listo: boolean, tiempo: Tiempo, lugar: Lugar): readonly Actuacion[] {
  const { tienda, ajustes, habitos, pausas, hoy } = useApp()
  const forzado = useSyncExternalStore(alForzar, leerForzado)
  const [naturales, setNaturales] = useState<readonly Actuacion[]>([])
  // Lo que se mira cada pocos segundos, sin reiniciar el reloj cada vez que cambia algo.
  const estado = useRef({ listo, tiempo, lugar, ajustes, habitos, pausas, hoy, naturales })
  useEffect(() => {
    estado.current = { listo, tiempo, lugar, ajustes, habitos, pausas, hoy, naturales }
  })

  const sacar = useCallback((sorpresa: Sorpresa, forma: number) => {
    const suya: Actuacion = {
      sorpresa, forma,
      alVer() {
        const ahora = aplicar(new Date(), leerSimulacion())
        const historial = leerHistorial(estado.current.ajustes)
        for (const s of [sorpresa, ...(sorpresa.tambien?.(forma) ?? []).map(de)]) {
          const valor = s && anotarSalida(s, historial.get(s.id), ahora)
          if (valor) tienda.ajustar(claveSorpresa(s.id), valor)
        }
      },
      alAcabar: () => setNaturales((n) => n.filter((a) => a !== suya)),
    }
    // Nunca hay dos grandes: la nueva quita a la que hubiera.
    setNaturales((n) => [...(esGrande(sorpresa) ? n.filter((a) => !esGrande(a.sorpresa)) : n), suya])
  }, [tienda])

  useEffect(() => {
    let rato: Rato | null = null
    let vez = 0
    const reloj = setInterval(() => {
      const e = estado.current
      // Con el movimiento reducido la escena está quieta: no habría nada que ver.
      if (!e.listo || !aLaVista() || hayForzado(leerForzado()) || quieto()) return
      const ahora = aplicar(new Date(), leerSimulacion())
      const desde = e.ajustes.get(CLAVE_DESDE)
      if (!desde) return tienda.ajustar(CLAVE_DESDE, instante(ahora))
      const { principal, fiesta } = epocaDe(ahora)
      const momento: Momento = {
        mes: ahora.getMonth() + 1, dia: ahora.getDate(), hora: ahora.getHours(), noche: alturaSol(ahora, e.lugar) < -5, tiempo: e.tiempo, estacion: principal, fiesta,
        cienDias: e.habitos.some((h) => CIEN.includes(evaluar(h, e.pausas, e.hoy, e.hoy).racha)),
      }
      const historial = leerHistorial(e.ajustes)
      const enMarcha = e.naturales.map((a) => a.sorpresa)
      rato ??= alEmpezar(ahora.getTime(), Math.random)
      if (++vez % GRANDE === 0 && !enMarcha.some(esGrande)) {
        const grande = elegirGrande(CATALOGO, historial, desde, momento, ahora, Math.random)
        if (grande) return sacar(grande, elegirForma(grande, momento, Math.random))
      }
      const pequeno = elegirPequeno(CATALOGO, enMarcha, rato, historial, momento, ahora.getTime(), Math.random)
      if (!pequeno) return
      rato = alSalir(rato, pequeno, ahora.getTime(), Math.random)
      sacar(pequeno, elegirForma(pequeno, momento, Math.random))
    }, CADA)
    return () => clearInterval(reloj)
  }, [tienda, sacar])

  // Los objetivos se celebran en el momento, o en cuanto el paisaje vuelva a verse.
  useEffect(() => {
    const mirar = () => {
      if (!listo || !aLaVista()) return
      const cual = tomarCelebracion()
      const sorpresa = cual && !quieto() && !hayForzado(leerForzado()) && de(cual === 'objetivo' ? POR_OBJETIVO : POR_PASO)
      if (sorpresa) sacar(sorpresa, 0)
    }
    mirar()
    const dejar = alCelebrar(mirar)
    addEventListener('scroll', mirar, { passive: true })
    document.addEventListener('visibilitychange', mirar)
    return () => {
      dejar()
      removeEventListener('scroll', mirar)
      document.removeEventListener('visibilitychange', mirar)
    }
  }, [listo, sacar])

  // Forzar cualquier cosa quita lo que hubiera.
  useEffect(() => alForzar(() => hayForzado(leerForzado()) && setNaturales([])), [])

  const pedida = forzado.sorpresa
  return useMemo((): readonly Actuacion[] => {
    if (!pedida) return naturales
    const sorpresa = de(pedida.id)
    return sorpresa ? [{ sorpresa, forma: pedida.forma ?? 0, alAcabar: () => forzar({ sorpresa: null }) }] : []
  }, [pedida, naturales])
}
