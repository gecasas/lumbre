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

/** El dibujo es de 16×16. En los tamaños que no son múltiplo va centrado, con aire alrededor: así ningún píxel sale borroso. */
function dibujar(lado) {
  const escala = Math.floor(lado / 16)
  const margen = (lado - escala * 16) / 2
  const puntos = []
  for (let y = 0; y < lado; y++)
    for (let x = 0; x < lado; x++) {
      puntos.push(COLOR[DIBUJO[Math.floor((y - margen) / escala)]?.[Math.floor((x - margen) / escala)] ?? '.'])
    }
  return puntos
}

function png(lado) {
  const filas = Buffer.alloc(lado * (lado * 4 + 1))
  dibujar(lado).forEach((color, i) => filas.set(color, i * 4 + Math.floor(i / lado) + 1))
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

/** El de Windows: todos los tamaños en un archivo. Hasta 128, sin comprimir, que es lo que entiende cualquier programa. */
function ico(lados) {
  const dibujos = lados.map((lado) => {
    if (lado > 128) return png(lado)
    const cabecera = Buffer.alloc(40)
    cabecera.writeUInt32LE(40, 0)
    cabecera.writeInt32LE(lado, 4)
    // El doble de alto: detrás va la máscara antigua, vacía porque el color ya dice qué es transparente.
    cabecera.writeInt32LE(lado * 2, 8)
    cabecera.writeUInt16LE(1, 12)
    cabecera.writeUInt16LE(32, 14)
    const color = Buffer.alloc(lado * lado * 4)
    // De abajo arriba, y en azul, verde, rojo.
    dibujar(lado).forEach(([r, g, b, a], i) => color.set([b, g, r, a], ((lado - 1 - Math.floor(i / lado)) * lado + (i % lado)) * 4))
    return Buffer.concat([cabecera, color, Buffer.alloc(Math.ceil(lado / 32) * 4 * lado)])
  })
  const indice = Buffer.alloc(6 + 16 * lados.length)
  indice.writeUInt16LE(1, 2)
  indice.writeUInt16LE(lados.length, 4)
  let sitio = indice.length
  dibujos.forEach((dibujo, i) => {
    const e = 6 + 16 * i
    indice.set([lados[i] % 256, lados[i] % 256], e)
    indice.writeUInt16LE(1, e + 4)
    indice.writeUInt16LE(32, e + 6)
    indice.writeUInt32LE(dibujo.length, e + 8)
    indice.writeUInt32LE(sitio, e + 12)
    sitio += dibujo.length
  })
  return Buffer.concat([indice, ...dibujos])
}

const carpeta = new URL('../src-tauri/icons/', import.meta.url)
mkdirSync(carpeta, { recursive: true })
// Los tamaños que pide KDE. `scripts/instalar.sh` pone todos los que haya aquí. Los de Windows, para cada escala de pantalla.
const archivos = [16, 22, 24, 32, 48, 64, 96, 128, 256, 512].map((lado) => [`${lado}x${lado}.png`, png(lado)])
for (const [nombre, nuevo] of [...archivos, ['lumbre.ico', ico([16, 20, 24, 32, 40, 48, 64, 256])]]) {
  const ruta = new URL(nombre, carpeta)
  // Si no cambia, no se toca: si no, Rust recompilaría cada vez.
  let viejo
  try { viejo = readFileSync(ruta) } catch { /* Aún no existe. */ }
  if (!viejo?.equals(nuevo)) writeFileSync(ruta, nuevo)
}
