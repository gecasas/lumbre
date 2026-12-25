import { useState } from 'react'

/**
 * Lo que había antes de este valor, o `undefined` si aún no ha cambiado. Así una animación sale al pulsar y no cada
 * vez que se abre la pantalla.
 */
export function useCambio<T>(valor: T): T | undefined {
  const [visto, setVisto] = useState<{ ahora: T; antes?: T }>({ ahora: valor })
  if (visto.ahora === valor) return visto.antes
  setVisto({ ahora: valor, antes: visto.ahora })
  return visto.ahora
}
