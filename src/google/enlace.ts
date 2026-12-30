import { tx } from '../idioma'

/** Qué se ha pegado, para explicar cuál es el bueno. Quien decide si se guarda es `src-tauri/src/google/enlace.rs`. */
const BUENO = /^https:\/\/calendar\.google\.com\/calendar\/ical\/[\w.%+@-]{1,400}\/private-[\w-]{8,200}\/basic\.ics$/

/** El motivo por el que no vale, o `null` si es el secreto. Nunca repite lo pegado. */
export function problemaEnlace(pegado: string): string | null {
  const texto = pegado.trim()
  if (!texto) return tx.google.enlace.vacio
  if (BUENO.test(texto)) return null
  const cual = tx.google.enlace.elBueno
  if (/\s/.test(texto)) return tx.google.enlace.algoMas(cual)
  if (!/^[a-z]+:\/\//i.test(texto)) return tx.google.enlace.incompleto(cual)
  if (/\/public\//.test(texto)) return tx.google.enlace.publico(cual)
  if (!/^[a-z]+:\/\/(www\.)?(calendar\.)?google\.com\//i.test(texto)) return tx.google.enlace.otro(cual)
  if (/\/ical\//.test(texto) && /private-/.test(texto)) return tx.google.enlace.cortado
  return tx.google.enlace.pagina(cual)
}
