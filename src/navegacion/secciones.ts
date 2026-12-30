/** Añadir una sección es añadir una entrada aquí, su nombre en `src/idioma` y su pantalla en `App.tsx`. */
export const SECCIONES = [
  { id: 'hoy' },
  { id: 'calendario' },
  { id: 'habitos' },
  { id: 'dinero' },
  { id: 'objetivos' },
  { id: 'listas' },
  { id: 'album' },
  { id: 'ajustes' },
] as const

export type IdSeccion = (typeof SECCIONES)[number]['id']
