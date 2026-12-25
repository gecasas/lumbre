import { useEffect, useRef } from 'react'
import { NOMBRE_TIEMPO, type Tiempo } from '../paisaje/escena'
import { alLatirALaVista } from '../paisaje/latido'
import { Capa } from '../paisaje/rejilla'
import { ALTO_MARCADOR, anchoMarcador, pintarMarcador, seMueve, type Marcador } from './marcador'
import { FONDO_GRADOS, NOMBRE_TRAMO, tramoDe, type Tramos } from './tramos'

/** Píxeles de pantalla por píxel del marcador. */
const ESCALA = 3

interface Props {
  tiempo: Tiempo
  noche: boolean
  grados: { grados: number; deNoche: boolean } | null
  tramos: Tramos
  ciudad: string
}

/** Icono, temperatura y nombre del tiempo que hace. Se pinta en el mismo fotograma que el paisaje: no añade presentaciones. */
export function TiempoLetrero({ tiempo, noche, grados: medidos, tramos, ciudad }: Props) {
  const lienzo = useRef<HTMLCanvasElement>(null)
  const grados = medidos?.grados ?? null
  const marcador: Marcador = { tiempo, noche, grados, tramos }
  const ancho = anchoMarcador(marcador)
  useEffect(() => {
    const m: Marcador = { tiempo, noche, grados, tramos }
    const capa = new Capa(ancho, ALTO_MARCADOR)
    const ctx = lienzo.current!.getContext('2d')!
    const pintar = (tic: number) => {
      pintarMarcador(capa, m, tic)
      ctx.putImageData(capa.imagen, 0, 0)
    }
    if (seMueve(m)) return alLatirALaVista(lienzo.current!, pintar, 2)
    pintar(0)
  }, [tiempo, noche, grados, tramos, ancho])
  const tramo = grados === null ? '' : NOMBRE_TRAMO[tramoDe(grados, tramos)]
  return (
    <p className="letrero-tiempo" title={medidos ? `${medidos.deNoche ? 'Media de esta noche' : 'Media de las horas de día'} en ${ciudad}: ${tramo} para esta zona` : `En ${ciudad}`}>
      <canvas ref={lienzo} width={ancho} height={ALTO_MARCADOR} style={{ width: ancho * ESCALA, height: ALTO_MARCADOR * ESCALA, background: FONDO_GRADOS }} aria-hidden="true" />
      <span>{NOMBRE_TIEMPO[tiempo]}</span>
      {grados !== null && <span className="oculto">{grados} grados, {tramo}</span>}
    </p>
  )
}
