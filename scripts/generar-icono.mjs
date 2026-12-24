// Hace los iconos de la app con el logo elegido en `src/diseno.ts`. Lo ejecuta `npm run build`.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { crc32, deflateSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { runnerImport } from 'vite'

const leer = async (ruta) => (await runnerImport(fileURLToPath(new URL(ruta, import.meta.url)))).module
const { DISENO } = await leer('../src/diseno.ts')
const { COLORES_LOGO, LOGOS } = await leer('../src/navegacion/logos.ts')

const DIBUJO = LOGOS[DISENO.logo].trim().split('\n')
const COLOR = { '.': [0, 0, 0, 0] }
for (const [letra, c] of Object.entries(COLORES_LOGO)) COLOR[letra] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)).concat(255)

function png(lado) {
  const filas = Buffer.alloc(lado * (lado * 4 + 1))
  for (let y = 0; y < lado; y++)
    for (let x = 0; x < lado; x++) {
      const p = DIBUJO[Math.floor((y * 16) / lado)][Math.floor((x * 16) / lado)]
      filas.set(COLOR[p], y * (lado * 4 + 1) + 1 + x * 4)
    }
  const trozo = (tipo, datos) => {
    const cuerpo = Buffer.concat([Buffer.from(tipo), datos])
    const salida = Buffer.alloc(cuerpo.length + 8)
    salida.writeUInt32BE(datos.length, 0)
    cuerpo.copy(salida, 4)
    salida.writeUInt32BE(crc32(cuerpo), cuerpo.length + 4)
    return salida
  }
  const cabecera = Buffer.alloc(13)
  cabecera.writeUInt32BE(lado, 0)
  cabecera.writeUInt32BE(lado, 4)
  cabecera.set([8, 6, 0, 0, 0], 8)
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), trozo('IHDR', cabecera), trozo('IDAT', deflateSync(filas)), trozo('IEND', Buffer.alloc(0))])
}

const carpeta = new URL('../src-tauri/icons/', import.meta.url)
mkdirSync(carpeta, { recursive: true })
for (const [nombre, lado] of [['32x32.png', 32], ['128x128.png', 128], ['icon.png', 512]]) {
  const [ruta, nuevo] = [new URL(nombre, carpeta), png(lado)]
  // Si no cambia, no se toca: si no, Rust recompilaría cada vez.
  let viejo
  try { viejo = readFileSync(ruta) } catch { /* Aún no existe. */ }
  if (!viejo?.equals(nuevo)) writeFileSync(ruta, nuevo)
}
