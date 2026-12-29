import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { useApp } from '../estado/contexto'
import type { Tienda } from '../estado/tienda'
import { evaluar } from '../habitos/racha'
import { aplicar, leerSimulacion } from '../reloj/simulacion'
import { CLAVE_AVISAR, conAviso } from '../trofeos/avisos'
import { anotar, claveColor, FICHA, leerVisto } from '../trofeos/fichas'
import { senalesDe } from '../trofeos/reconocer'
import { alturaSol, type Lugar } from './astros'
import { CATALOGO } from './catalogo'
import { alCelebrar, tomarCelebracion } from './celebraciones'
import { alEmpezar, alSalir, CLAVE_DESDE, claveSalio, claveSorpresa, elegirForma, elegirGrande, elegirPequeno, instante, leerSalidas, type Rato } from './cuando'
import { TIEMPOS, type Tiempo } from './escena'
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

/** Los de ahora mismo, aunque React no haya vuelto a pintar. */
const ajustesDe = (tienda: Tienda): ReadonlyMap<string, string> => {
  const e = tienda.leer()
  return e.clase === 'lista' ? e.ajustes : new Map()
}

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

  // Lo ganado celebra primero y avisa después: su trofeo espera aquí a que la fiesta acabe.
  const alFinal = useRef(new Map<Actuacion, string[]>())
  const avisar = useCallback((id: string) => tienda.ajustar(CLAVE_AVISAR, conAviso(ajustesDe(tienda), id)), [tienda])
  const soltar = useCallback((a: Actuacion) => {
    alFinal.current.get(a)?.forEach(avisar)
    alFinal.current.delete(a)
  }, [avisar])
  // También si se la lleva otra más grande, el panel secreto o irse de Hoy.
  useEffect(() => {
    for (const a of [...alFinal.current.keys()]) if (!naturales.includes(a)) soltar(a)
  }, [naturales, soltar])
  useEffect(() => {
    const esperan = alFinal.current
    return () => [...esperan.keys()].forEach(soltar)
  }, [soltar])

  const sacar = useCallback((sorpresa: Sorpresa, forma: number) => {
    const ya = () => aplicar(new Date(), leerSimulacion())
    const suya: Actuacion = {
      sorpresa, forma,
      senales: senalesDe(sorpresa, forma),
      alSalir() {
        for (const s of [sorpresa, ...(sorpresa.tambien?.(forma) ?? []).map(de)]) if (s && esGrande(s)) tienda.ajustar(claveSalio(s.id), instante(ya()))
      },
      alVer(id) {
        const visto = leerVisto(ajustesDe(tienda))
        for (const cual of [id, ...(id === 'dragon' ? [claveColor(TIEMPOS[forma]!)] : [])]) {
          const valor = anotar(cual, visto.get(cual), ya())
          if (valor) tienda.ajustar(claveSorpresa(cual), valor)
        }
        if (visto.has(id)) return
        if (FICHA.get(id)!.sorpresa.nivel === 'logro') alFinal.current.set(suya, [...(alFinal.current.get(suya) ?? []), id])
        else avisar(id)
      },
      alAcabar: () => setNaturales((n) => n.filter((a) => a !== suya)),
    }
    // Nunca hay dos grandes: la nueva quita a la que hubiera.
    setNaturales((n) => [...(esGrande(sorpresa) ? n.filter((a) => !esGrande(a.sorpresa)) : n), suya])
  }, [tienda, avisar])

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
      const historial = leerSalidas(e.ajustes)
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
      // Con algo forzado espera: lo de verdad no se mezcla con lo del panel.
      if (!listo || !aLaVista() || hayForzado(leerForzado())) return
      const cual = tomarCelebracion()
      const sorpresa = cual && !quieto() && de(cual === 'objetivo' ? POR_OBJETIVO : POR_PASO)
      if (sorpresa) sacar(sorpresa, 0)
    }
    mirar()
    const dejar = [alCelebrar(mirar), alForzar(mirar)]
    addEventListener('scroll', mirar, { passive: true })
    document.addEventListener('visibilitychange', mirar)
    return () => {
      dejar.forEach((f) => f())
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
