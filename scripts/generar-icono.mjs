// Dibuja la llama de Lumbre en píxeles y crea los iconos: node scripts/generar-icono.mjs
import { mkdirSync, writeFileSync } from 'node:fs'
import { crc32, deflateSync } from 'node:zlib'

const DIBUJO = `
................
.......r........
.......rr.......
....r..rrr......
....rr.rnrr.....
...rrr.rnnrr....
...rnrrrnnnrr...
..rrnnrnnnnnr...
..rnnnnnaannrr..
..rnnnnaaaannr..
..rnnaaaaaaanr..
..rnnaaccaaanr..
..rrnaaccccanr..
...rnnaccccnr...
....rrnnccnr....
......rrrr......`.trim().split('\n')
const COLOR = { '.': [0, 0, 0, 0], r: [196, 62, 52, 255], n: [240, 138, 60, 255], a: [255, 202, 105, 255], c: [255, 246, 214, 255] }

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
for (const [nombre, lado] of [['32x32.png', 32], ['128x128.png', 128], ['icon.png', 512]]) writeFileSync(new URL(nombre, carpeta), png(lado))
