// Busca textos que se corten, se salgan de su caja o se pisen: todas las pantallas, al abrirlas y al
// pulsar cada cosa, en los dos idiomas, los cuatro estilos y tres anchos de ventana. Tarda minuto y medio. Necesita un
// Chromium: el de Playwright, o el que diga LUMBRE_CHROMIUM.
//   npm run cortes                 falla si aparece alguno
//   npm run cortes -- --todo       también lo que ha escrito el usuario, que sí se puede cortar, y lo aceptado
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'vite'

const ESTILOS = ['pixel', 'limpio', 'editorial', 'tactil']
/** El mínimo de la ventana, el de fábrica y una pantalla entera. */
const VENTANAS = [[720, 560], [1280, 820], [1920, 1040]]
/** A pantalla completa no se pulsa nada: lo que cabe a 1280 cabe ahí, y son ocho pasadas largas. */
const SOLO_MIRAR = 1920

function chromium() {
  if (process.env.LUMBRE_CHROMIUM) return process.env.LUMBRE_CHROMIUM
  const casa = join(homedir(), '.cache/ms-playwright')
  for (const d of existsSync(casa) ? readdirSync(casa).filter((x) => x.startsWith('chromium_headless_shell')).sort().reverse() : [])
    for (const dentro of readdirSync(join(casa, d)))
      for (const nombre of ['chrome-headless-shell', 'headless_shell']) if (existsSync(join(casa, d, dentro, nombre))) return join(casa, d, dentro, nombre)
  throw new Error('No encuentro Chromium. Di dónde está con LUMBRE_CHROMIUM.')
}

const perfil = mkdtempSync(join(tmpdir(), 'lumbre-cortes-'))
// React de verdad y no el de desarrollo, que tarda el doble en pintar lo mismo.
process.env.NODE_ENV = 'production'
const servidor = await createServer({ define: { 'import.meta.env.DEV': 'true' }, server: { port: 0, strictPort: false, hmr: false }, logLevel: 'error', cacheDir: join(perfil, 'vite'), optimizeDeps: { include: ['react-dom/server', 'react-dom', 'react-dom/client', 'react/jsx-runtime', 'ical.js', '@tauri-apps/api/core'] } })
await servidor.listen()
const puerto = servidor.httpServer.address().port
const navegador = spawn(chromium(), ['--headless', '--remote-debugging-port=0', `--user-data-dir=${perfil}/perfil`, '--force-prefers-reduced-motion', '--no-first-run', '--disable-gpu', '--mute-audio', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] })
const direccion = await new Promise((listo, mal) => {
  let dicho = ''
  navegador.stderr.on('data', (t) => { dicho += t; const m = /ws:\/\/\S+/.exec(dicho); if (m) listo(m[0]) })
  navegador.on('exit', () => mal(new Error(`Chromium no arranca. ${dicho}`)))
})
const canal = new WebSocket(direccion)
await new Promise((listo) => canal.addEventListener('open', listo, { once: true }))
let ultimo = 0
const esperan = new Map()
canal.addEventListener('message', ({ data }) => { const m = JSON.parse(data); esperan.get(m.id)?.(m); esperan.delete(m.id) })
const pedir = (method, params = {}, sessionId) => new Promise((listo, mal) => {
  const id = ++ultimo
  esperan.set(id, (m) => (m.error ? mal(new Error(`${method}: ${m.error.message}`)) : listo(m.result)))
  canal.send(JSON.stringify({ id, method, params, sessionId }))
})

async function medir(idioma, estilo, [width, height]) {
  const { targetId } = await pedir('Target.createTarget', { url: 'about:blank' })
  const { sessionId } = await pedir('Target.attachToTarget', { targetId, flatten: true })
  const p = (m, x) => pedir(m, x, sessionId)
  await p('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false })
  await p('Page.enable')
  await p('Page.navigate', { url: `http://localhost:${puerto}/?panel=no&ejemplo=vacio` })
  const expression = `(async () => { while (!document.querySelector('.contenido, .bienvenida, main')) await new Promise((r) => setTimeout(r, 50)); const m = await import('/src/desarrollo/cortes.tsx'); return JSON.stringify(await m.medirCortes('${idioma}', '${estilo}', ${width !== SOLO_MIRAR})) })()`
  const { result, exceptionDetails } = await p('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
  if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
  await pedir('Target.closeTarget', { targetId })
  return { idioma, estilo, ancho: width, ...JSON.parse(result.value) }
}

/** Aquí va lo que escribe el usuario, solo o con algo más: si no cabe, acaba en puntos suspensivos. */
const DEL_USUARIO = /\.(eje-nombre|elemento-datos)\b|\.evento-cal > strong/
/** Con la ventana normal o más ancha, las fiestas de nombre largo se quedan en dos renglones: así se decidió. */
const ACEPTADO = /^es · cortado por abajo · .*p\.semana-cal-fecha > span$/

let fallo = false
try {
  // Las de solo mirar, al principio y al final: son cortas y rellenan huecos.
  const tandas = [...VENTANAS].reverse().flatMap((v) => ESTILOS.flatMap((e) => ['es', 'en'].map((i) => [i, e, v])))
  tandas.push(...tandas.splice(1, 7))
  // La primera sola: es la que hace que Vite prepare los archivos.
  const vistos = [await medir(...tandas.shift())]
  await Promise.all(Array.from({ length: 11 }, async () => { for (let t = tandas.shift(); t; t = tandas.shift()) vistos.push(await medir(...t)) }))
  const textos = Object.fromEntries(['es', 'en'].map((i) => [i, new Set(vistos.filter((v) => v.idioma === i).flatMap((v) => v.textos))]))
  const deLosDos = (t) => textos.es.has(t) && textos.en.has(t)
  const juntos = new Map()
  for (const v of vistos)
    for (const c of v.cortes) {
      const clave = `${v.idioma} · ${c.que} · «${c.texto}» · ${c.donde}`
      if (!process.argv.includes('--todo') && ((c.texto && c.texto.split(' | ').some(deLosDos)) || DEL_USUARIO.test(c.donde) || (v.ancho > 1000 && ACEPTADO.test(clave)))) continue
      juntos.set(clave, [...(juntos.get(clave) ?? []), `${v.estilo} ${v.ancho} (${c.pantalla}, ${c.px} px)`])
    }
  for (const [que, donde] of [...juntos].sort()) console.log(`${que}\n    ${[...new Set(donde)].slice(0, 6).join('; ')}`)
  console.log(`${vistos.length} pasadas de ${vistos[0].cuantas} pantallas, pulsando ${Math.max(...vistos.map((v) => v.pulsados))} cosas. ${juntos.size ? `Textos con problemas: ${juntos.size}.` : 'Ningún texto cortado, salido ni pisado.'}`)
  fallo = juntos.size > 0
} finally {
  canal.close()
  const cerrado = new Promise((listo) => navegador.on('exit', listo))
  navegador.kill()
  await cerrado
  await servidor.close()
  rmSync(perfil, { recursive: true, force: true })
}
process.exit(fallo ? 1 : 0)
