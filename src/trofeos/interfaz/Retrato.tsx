import { useEffect, useRef } from 'react'
import { colorear, silueta, type Dibujo } from '../../paisaje/dibujos'
import { useDensidad } from '../../paisaje/escala'
import { hex } from '../../paisaje/rejilla'
import { HUECOS, medidaEn } from '../medidas'

interface Props {
  dibujo: Dibujo
  /** Sin descubrir, solo la silueta. */
  descubierta: boolean
  hueco: keyof typeof HUECOS
}

/** La miniatura, centrada en su hueco. */
export function Retrato({ dibujo, descubierta, hueco }: Props) {
  const lienzo = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const sombra = hex(getComputedStyle(document.documentElement).getPropertyValue('--linea').trim())
    lienzo.current!.getContext('2d')!.putImageData((descubierta ? colorear(dibujo) : silueta(dibujo, sombra)).imagen, 0, 0)
  }, [dibujo, descubierta])
  const { ancho, alto } = medidaEn(dibujo, HUECOS[hueco], useDensidad())
  return (
    <span className={`hueco hueco-${hueco}`}>
      <canvas ref={lienzo} width={dibujo.ancho} height={dibujo.alto} style={{ width: ancho, height: alto }} aria-hidden="true" />
    </span>
  )
}
