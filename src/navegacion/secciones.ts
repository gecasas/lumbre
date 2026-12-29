/** Añadir una sección es añadir una entrada aquí y su pantalla en `App.tsx`. */
export const SECCIONES = [
  { id: 'hoy', nombre: 'Hoy' },
  { id: 'calendario', nombre: 'Calendario' },
  { id: 'habitos', nombre: 'Hábitos' },
  { id: 'dinero', nombre: 'Dinero' },
  { id: 'objetivos', nombre: 'Objetivos' },
  { id: 'listas', nombre: 'Listas' },
  { id: 'album', nombre: 'Álbum' },
  { id: 'ajustes', nombre: 'Ajustes' },
] as const

export type IdSeccion = (typeof SECCIONES)[number]['id']
