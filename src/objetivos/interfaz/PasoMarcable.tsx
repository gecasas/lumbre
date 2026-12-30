import type { CSSProperties } from 'react'
import { useApp } from '../../estado/contexto'
import { BotonMantener } from '../../componentes/BotonMantener'
import { Casilla } from '../../componentes/Casilla'
import { MANTENER } from '../../componentes/mantener'
import { Tachable } from '../../componentes/Tachable'
import { marcarPaso } from '../celebrar'
import { esElUltimo } from '../progreso'
import type { Paso } from '../tipos'
import { tx } from '../../idioma'

interface Props {
  paso: Paso
  /** Todos los del objetivo: el que lo completa cuesta más. */
  pasos: readonly Paso[]
  /** En Hoy, al marcarlo aparece el siguiente, así que ahí se ofrece deshacer. */
  conAviso?: boolean
  /** Su sitio en el mapa mental. */
  enMapa?: CSSProperties
}

/** Un paso con su casilla, en Hoy, en la lista y en el mapa. Completarlo se mantiene pulsado; desmarcarlo es un clic. */
export function PasoMarcable({ paso: p, pasos, conAviso = false, enMapa }: Props) {
  const { tienda, hoy, avisar } = useApp()
  const hecho = p.hecho !== null
  const ultimo = esElUltimo(pasos, p.id)
  return (
    <BotonMantener
      className={enMapa ? 'mapa-paso' : 'fila-marca'} aria-pressed={hecho} title={enMapa && p.texto} style={enMapa}
      tono={ultimo ? 'meta' : 'logro'} dura={hecho ? null : ultimo ? MANTENER.objetivo : MANTENER.paso}
      alLlenar={() => {
        marcarPaso(tienda, p.id, hoy)
        if (conAviso) avisar({ texto: tx.calendario.hecho(p.texto), deshacer: () => tienda.marcarPaso(p.id, null) })
      }}
      alPulsar={() => marcarPaso(tienda, p.id, null)}
    >
      <Casilla chica hecho={hecho} />
      <Tachable hecho={hecho}>{p.texto}</Tachable>
    </BotonMantener>
  )
}
