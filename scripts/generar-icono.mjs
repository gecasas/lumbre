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
function dibujar(ancho, alto = ancho, parte = 1) {
  const escala = Math.max(1, Math.floor((Math.min(ancho, alto) * parte) / 16))
  const [izquierda, arriba] = [ancho, alto].map((lado) => Math.floor((lado - escala * 16) / 2))
  const puntos = []
  for (let y = 0; y < alto; y++)
    for (let x = 0; x < ancho; x++) {
      puntos.push(COLOR[DIBUJO[Math.floor((y - arriba) / escala)]?.[Math.floor((x - izquierda) / escala)] ?? '.'])
    }
  return puntos
}

function png(ancho, alto = ancho, parte = 1) {
  const filas = Buffer.alloc(alto * (ancho * 4 + 1))
  dibujar(ancho, alto, parte).forEach((color, i) => filas.set(color, i * 4 + Math.floor(i / ancho) + 1))
  const trozo = (tipo, datos) => {
    const cuerpo = Buffer.concat([Buffer.from(tipo), datos])
    const salida = Buffer.alloc(cuerpo.length + 8)
    salida.writeUInt32BE(datos.length, 0)
    cuerpo.copy(salida, 4)
    salida.writeUInt32BE(crc32(cuerpo), cuerpo.length + 4)
    return salida
  }
  const cabecera = Buffer.alloc(13)
  cabecera.writeUInt32BE(ancho, 0)
  cabecera.writeUInt32BE(alto, 4)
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

/** La imagen de la primera y la última pantalla del instalador de Windows, en el tamaño que pide: el logo sobre la noche de la app. */
function lateral() {
  const [ancho, alto, lado] = [164, 314, 96]
  const [x0, y0] = [(ancho - lado) / 2, 96]
  const fila = Math.ceil((ancho * 3) / 4) * 4
  const cabecera = Buffer.alloc(54)
  cabecera.write('BM')
  cabecera.writeUInt32LE(54 + fila * alto, 2)
  cabecera.writeUInt32LE(54, 10)
  cabecera.writeUInt32LE(40, 14)
  cabecera.writeInt32LE(ancho, 18)
  cabecera.writeInt32LE(alto, 22)
  cabecera.writeUInt16LE(1, 26)
  cabecera.writeUInt16LE(24, 28)
  const color = Buffer.alloc(fila * alto)
  const poner = (x, y, [r, g, b]) => color.set([b, g, r], (alto - 1 - y) * fila + x * 3)
  for (let y = 0; y < alto; y++) for (let x = 0; x < ancho; x++) poner(x, y, [0x17, 0x1a, 0x2e])
  dibujar(lado).forEach((c, i) => c[3] && poner(x0 + (i % lado), y0 + Math.floor(i / lado), c))
  return Buffer.concat([cabecera, color])
}

const carpeta = new URL('../src-tauri/icons/', import.meta.url)
mkdirSync(carpeta, { recursive: true })
// Los tamaños que pide KDE. `scripts/instalar.sh` pone todos los que haya aquí. Los de Windows, para cada escala de pantalla.
const archivos = [16, 22, 24, 32, 48, 64, 96, 128, 256, 512].map((lado) => [`${lado}x${lado}.png`, png(lado)])
/** Los del paquete de la Microsoft Store: cada uno en las cinco escalas de Windows, y el de la barra de tareas también por tamaños. */
function deLaTienda() {
  const suyos = []
  const poner = (nombre, ...medidas) => suyos.push([`../tienda/Assets/${nombre}.png`, png(...medidas)])
  // En las baldosas grandes el logo respira; en los pequeños ocupa todo.
  for (const [nombre, ancho, alto, parte] of [['StoreLogo', 50, 50, 1], ['Square44x44Logo', 44, 44, 1], ['Square71x71Logo', 71, 71, 0.7], ['Square150x150Logo', 150, 150, 0.6], ['Square310x310Logo', 310, 310, 0.6], ['Wide310x150Logo', 310, 150, 0.6]])
    for (const escala of [100, 125, 150, 200, 400]) poner(`${nombre}.scale-${escala}`, ...[ancho, alto].map((m) => Math.round((m * escala) / 100)), parte)
  for (const lado of [16, 20, 24, 30, 32, 36, 40, 48, 60, 64, 72, 80, 96, 256])
    // Sin «unplated», Windows le pone detrás un cuadrado de color; la otra es para la barra de tareas clara.
    for (const forma of ['', '_altform-unplated', '_altform-lightunplated']) poner(`Square44x44Logo.targetsize-${lado}${forma}`, lado)
  return suyos
}
mkdirSync(new URL('../tienda/Assets/', carpeta), { recursive: true })
for (const [nombre, nuevo] of [...archivos, ...deLaTienda(), ['lumbre.ico', ico([16, 20, 24, 32, 40, 48, 64, 256])], ['../instalador/lateral.bmp', lateral()], ['../../docs/tienda/icono-300.png', png(300, 300, 0.8)]]) {
  const ruta = new URL(nombre, carpeta)
  // Si no cambia, no se toca: si no, Rust recompilaría cada vez.
  let viejo
  try { viejo = readFileSync(ruta) } catch { /* Aún no existe. */ }
  if (!viejo?.equals(nuevo)) writeFileSync(ruta, nuevo)
}
