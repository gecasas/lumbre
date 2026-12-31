// La 1.0.0 dentro del paquete mínimo: arranca, crea su base donde se le dice, y la segunda vez la encuentra.
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { abrir, espera, hasta } from '../instaladores/conducir.mjs'

const capturas = process.argv[2]
const base = join(process.env.LUMBRE_DATOS, 'lumbre.db')
let mal = 0
const ok = (que, bien, detalle = '') => { mal += bien ? 0 : 1; console.log(`${bien ? 'bien ' : 'FALLA'} ${que} ${detalle}`) }
try {
  let app = await abrir()
  await hasta('la primera pantalla', () => app.evaluar(`document.querySelectorAll('.idiomas button').length`), 90000)
  const pedir = (orden, datos = {}) => app.evaluar(`window.__TAURI_INTERNALS__.invoke(${JSON.stringify(orden)}, ${JSON.stringify(datos)})`)
  await pedir('ajustar', { clave: 'prueba.paquete', valor: 'sigue' })
  ok('la base está en la carpeta nueva', existsSync(base), base)
  ok('dice esa ruta', (await pedir('estado_copias')).ruta.startsWith(process.env.LUMBRE_DATOS))
  await app.captura(join(capturas, 'minima.png')).catch((e) => console.log(`      ${e.message}`))
  await app.cerrar()
  app = await abrir()
  await espera(3000)
  ok('al abrir otra vez, sigue lo guardado', (await pedir('cargar')).ajustes['prueba.paquete'] === 'sigue')
  await app.cerrar()
} catch (e) { ok('Lumbre en el paquete', false, e.message) }
process.exit(mal ? 1 : 0)
