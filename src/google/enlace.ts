/** Qué se ha pegado, para explicar cuál es el bueno. Quien decide si se guarda es `src-tauri/src/google/enlace.rs`. */
const BUENO = /^https:\/\/calendar\.google\.com\/calendar\/ical\/[\w.%+@-]{1,400}\/private-[\w-]{8,200}\/basic\.ics$/

/** El motivo por el que no vale, o `null` si es el secreto. Nunca repite lo pegado. */
export function problemaEnlace(pegado: string): string | null {
  const texto = pegado.trim()
  if (!texto) return 'Pega el enlace.'
  if (BUENO.test(texto)) return null
  const cual = 'El bueno es la «Dirección secreta en formato iCal».'
  if (/\s/.test(texto)) return `Hay algo más que el enlace. ${cual} Cópiala con su botón de copiar.`
  if (!/^[a-z]+:\/\//i.test(texto)) return `Eso no es un enlace entero. ${cual} Empieza por https://calendar.google.com/calendar/ical/`
  if (/\/public\//.test(texto)) return `Esa es la dirección pública, que solo funciona si tu calendario lo puede ver todo el mundo. ${cual} Está un poco más abajo, en la misma página.`
  if (!/^[a-z]+:\/\/(www\.)?(calendar\.)?google\.com\//i.test(texto)) return `Ese enlace no es de Google Calendar. ${cual}`
  if (/\/ical\//.test(texto) && /private-/.test(texto)) return `Casi: es el enlace secreto, pero está cortado o cambiado. Vuelve a copiarlo entero; empieza por https:// y acaba en basic.ics.`
  return `Ese es el enlace de la página web de Google Calendar o el de compartir. ${cual}`
}
