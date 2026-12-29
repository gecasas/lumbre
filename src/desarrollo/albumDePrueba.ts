/** Un álbum inventado: a medias, con un trofeo de cada categoría esperando su aviso, o completo. */
import { claveSorpresa } from '../paisaje/cuando'
import { TIEMPOS } from '../paisaje/escena'
import { CLAVE_AVISAR } from '../trofeos/avisos'
import { claveColor } from '../trofeos/fichas'
import { CLASIFICACION, RAREZAS } from '../trofeos/rareza'

const POR_ENSENAR = ['autobus', 'delfines', 'tiburon', 'dragon', 'ovni']

export function albumDePrueba(cual: 'medias' | 'completo'): [string, string][] {
  const entrada = (id: string, i: number): [string, string] => {
    const mes = String((i % 9) + 1).padStart(2, '0')
    const [primera, ultima] = [`2026-${mes}-${String((i * 7) % 27 + 1).padStart(2, '0')}T${String(9 + (i % 12)).padStart(2, '0')}:${String((i * 13) % 60).padStart(2, '0')}`, `2026-12-${String((i * 5) % 20 + 1).padStart(2, '0')}T18:30`]
    const veces = Math.max(1, 60 - i * 2)
    return [claveSorpresa(id), `${veces}|${primera}|${veces > 1 ? ultima : primera}`]
  }
  const todas = RAREZAS.flatMap((r) => CLASIFICACION[r])
  if (cual === 'completo') return [...todas, ...TIEMPOS.slice(0, 6).map(claveColor)].map(entrada)
  // Los bronces, todos; de lo demás, cada vez menos.
  const suyas = [...CLASIFICACION.bronce, ...CLASIFICACION.plata.slice(1, 9), ...CLASIFICACION.oro.slice(0, 4), 'dragon', 'reyes', 'ovni', claveColor('despejado'), claveColor('nuboso')]
  return [...new Set([...suyas, ...POR_ENSENAR])].map(entrada).concat([[CLAVE_AVISAR, POR_ENSENAR.join()]])
}
