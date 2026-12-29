import type { Tiempo } from './escena'
import type { Tonos } from './plumas'

export interface Tinte { borde: string; lomo: string; escama: string; panza: string; raya: string; lejos: string; crin: Tonos }
/** Un color por cada tiempo, para que se sepa de dónde viene. */
export const TINTES: Record<Tiempo, Tinte> = {
  despejado: { borde: '#5a1f2e', lomo: '#d8503f', escama: '#f0784f', panza: '#ffd98a', raya: '#d9a04e', lejos: '#a83a38', crin: ['#1c5a66', '#37b3a4', '#8fe6cc'] },
  nuboso: { borde: '#5e3a14', lomo: '#e09a2c', escama: '#f4bd4c', panza: '#fff0c0', raya: '#dcb870', lejos: '#b0741e', crin: ['#6a2a1e', '#c4553d', '#f0906a'] },
  cubierto: { borde: '#16141c', lomo: '#3c3a48', escama: '#5a5868', panza: '#d9a84e', raya: '#a87a30', lejos: '#2a2834', crin: ['#6a4a1a', '#d9a84e', '#ffe09a'] },
  viento: { borde: '#174a52', lomo: '#35b0b4', escama: '#6cd4cc', panza: '#f4ecd0', raya: '#cdbf94', lejos: '#23838a', crin: ['#8a5a24', '#e6bf72', '#fff0c4'] },
  niebla: { borde: '#5c6470', lomo: '#a4adb8', escama: '#c2cad2', panza: '#eceff0', raya: '#c4ccd2', lejos: '#848e9a', crin: ['#6c7686', '#98a6b8', '#d4dce6'] },
  lluvia: { borde: '#123c30', lomo: '#2a8a5c', escama: '#4cb47a', panza: '#d2ecc0', raya: '#9cc894', lejos: '#1e6646', crin: ['#1d4a78', '#3f8fc8', '#9cd4f0'] },
  tormenta: { borde: '#101c4a', lomo: '#2a50b8', escama: '#4a7ce0', panza: '#c2dcff', raya: '#8cb0ec', lejos: '#1e3c8c', crin: ['#8a6a14', '#f4d23c', '#fff6b0'] },
  nieve: { borde: '#5a7494', lomo: '#e6eef6', escama: '#ffffff', panza: '#c2dcf0', raya: '#98bcd8', lejos: '#b4c6d8', crin: ['#2a6a94', '#6cb8e0', '#c4ecff'] },
}
