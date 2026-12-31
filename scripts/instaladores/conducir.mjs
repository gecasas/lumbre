// Maneja la app ya instalada, con ratón y teclado de verdad. En Windows habla con WebView2 y en Linux con WebKit,
// cada uno con su protocolo, sin añadir ninguna dependencia.
import { spawn, spawnSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export const WINDOWS = process.platform === 'win32'
/** `LUMBRE_APP` lanza otra: la que va dentro del paquete de la tienda. */
export const APP = process.env.LUMBRE_APP ?? (WINDOWS ? `${process.env.LOCALAPPDATA}\\Lumbre\\lumbre.exe` : '/usr/bin/lumbre')
export const espera = (ms) => new Promise((r) => setTimeout(r, ms))

export async function hasta(que, prueba, ms = 20000) {
  const fin = Date.now() + ms
  let ultimo
  while (Date.now() < fin) {
    try {
      const valor = await prueba()
      if (valor) return valor
    } catch (e) { ultimo = e }
    await espera(200)
  }
  throw new Error(`No llega: ${que}${ultimo ? ` (${ultimo.message})` : ''}`)
}

const PUERTO = 9222
const paginas = async () => (await (await fetch(`http://127.0.0.1:${PUERTO}/json/list`)).json()).filter((p) => p.type === 'page' && p.url.includes('tauri.localhost'))
/** Una app de la tienda se abre como desde el menú Inicio, y así no hereda las variables: van a las del usuario. */
function lanzarDeLaTienda() {
  const { LUMBRE_DATOS, LUMBRE_VIEJA, LUMBRE_GOOGLE } = process.env
  const variables = { LUMBRE_DATOS, LUMBRE_VIEJA, LUMBRE_GOOGLE, WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: `--remote-debugging-port=${PUERTO}` }
  // Cada cambio avisa a todas las ventanas y tarda: solo lo que no esté ya.
  const poner = Object.entries(variables).map(([v, valor]) => `if ([Environment]::GetEnvironmentVariable('${v}', 'User') -ne ${valor ? `'${valor}'` : '$null'}) { [Environment]::SetEnvironmentVariable('${v}', ${valor ? `'${valor}'` : '$null'}, 'User') }`)
  const r = spawnSync('powershell', ['-NoProfile', '-Command', `${poner.join('; ')}; Start-Process '${APP}'`], { encoding: 'utf8', timeout: 60000 })
  if (r.status) throw new Error(`No se abre: ${r.stderr}`)
}
const lanzar = () => APP.startsWith('shell:') ? lanzarDeLaTienda() : spawn(APP, { env: { ...process.env, WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: `--remote-debugging-port=${PUERTO}` }, stdio: 'ignore', detached: true }).unref()

/** Lo mismo que los botones de la ventana y la barra de tareas: `minimizar`, `restaurar`, `cerrar` o `cerrar-otra`. */
export function ventana(que) {
  const r = spawnSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', fileURLToPath(new URL('ventana.ps1', import.meta.url)), que], { encoding: 'utf8', timeout: 30000 })
  if (r.status || !que.startsWith('cerrar')) console.log(`      ${que}: ${(r.stdout + r.stderr).trim().replaceAll(/\s+/g, ' ')}`)
}

async function conectar(pagina) {
  const ws = new WebSocket(pagina.webSocketDebuggerUrl)
  await new Promise((bien, mal) => { ws.onopen = bien; ws.onerror = () => mal(new Error('No se puede hablar con WebView2')) })
  const pendientes = new Map()
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data)
    pendientes.get(m.id)?.(m)
    pendientes.delete(m.id)
  }
  // Si la app se cierra, quien esperaba una respuesta se entera.
  ws.onclose = () => { for (const avisar of pendientes.values()) avisar({ error: { message: 'La app se ha cerrado' } }) }
  let n = 0
  const pedir = (method, params = {}) => new Promise((bien, mal) => {
    if (ws.readyState !== WebSocket.OPEN) return mal(new Error('La app se ha cerrado'))
    // Una ventana escondida nunca contesta a la captura.
    setTimeout(() => mal(new Error(`${method} no contesta`)), 30000).unref()
    pendientes.set(++n, (m) => (m.error ? mal(new Error(m.error.message)) : bien(m.result)))
    ws.send(JSON.stringify({ id: n, method, params }))
  })
  return {
    async evaluar(js) {
      const r = await pedir('Runtime.evaluate', { expression: `(async () => (${js}))()`, awaitPromise: true, returnByValue: true })
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? 'Error en la página')
      return r.result.value
    },
    async clic(x, y) {
      for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await pedir('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: type === 'mouseMoved' ? 0 : 1 })
    },
    async mantener(x, y, ms) {
      for (const type of ['mouseMoved', 'mousePressed']) await pedir('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', clickCount: type === 'mouseMoved' ? 0 : 1 })
      await espera(ms)
      await pedir('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 })
    },
    async tecla(key, { ctrl = false, mayus = false } = {}) {
      const modifiers = (ctrl ? 2 : 0) + (mayus ? 8 : 0)
      const codigo = { Escape: 27, Enter: 13, Tab: 9 }[key] ?? key.toUpperCase().charCodeAt(0)
      // Sin su texto, Intro no pulsa los botones.
      for (const type of [key === 'Enter' ? 'keyDown' : 'rawKeyDown', 'keyUp']) await pedir('Input.dispatchKeyEvent', { type, key, ...(key === 'Enter' && type === 'keyDown' && { text: '\r' }), modifiers, windowsVirtualKeyCode: codigo, code: key.length === 1 ? `Key${key.toUpperCase()}` : key })
    },
    async captura(ruta) { writeFileSync(ruta, Buffer.from((await pedir('Page.captureScreenshot')).data, 'base64')) },
    soltar: () => ws.close(),
  }
}

async function abrirEnWindows() {
  lanzar()
  const pagina = await conectar(await hasta('la ventana', async () => (await paginas())[0], 60000))
  return {
    ...pagina,
    /** Otra vez el mismo programa: devuelve la segunda ventana. */
    async otra() {
      const antes = new Set((await paginas()).map((p) => p.id))
      lanzar()
      return conectar(await hasta('la segunda ventana', async () => (await paginas()).find((p) => !antes.has(p.id))))
    },
    abandonar: () => pagina.soltar(),
    async cerrar() {
      pagina.soltar()
      ventana('cerrar')
      await hasta('que se cierre', () => !spawnSync('tasklist', ['/FI', 'IMAGENAME eq lumbre.exe'], { encoding: 'utf8' }).stdout.includes('lumbre.exe'))
      await espera(1000)
    },
  }
}

async function abrirEnLinux() {
  const puerto = Number(process.env.PUERTO ?? 4444)
  const conductor = spawn('WebKitWebDriver', [`--port=${puerto}`], { env: { ...process.env, TAURI_WEBVIEW_AUTOMATION: 'true', TAURI_AUTOMATION: 'true' }, stdio: 'inherit' })
  const pedir = async (metodo, ruta, cuerpo) => {
    const r = await (await fetch(`http://127.0.0.1:${puerto}${ruta}`, { method: metodo, headers: { 'Content-Type': 'application/json' }, body: cuerpo && JSON.stringify(cuerpo), signal: AbortSignal.timeout(30000) }).catch((e) => { throw new Error(`${ruta.split('/').slice(3).join('/')}: ${e.message}`) })).json()
    if (r.value?.error) throw new Error(`${r.value.error}: ${r.value.message}`)
    return r.value
  }
  await hasta('WebKitWebDriver', async () => (await pedir('GET', '/status')).ready)
  const { sessionId } = await pedir('POST', '/session', { capabilities: { alwaysMatch: { 'webkitgtk:browserOptions': { binary: APP, args: [] } } } })
  const s = `/session/${sessionId}`
  return {
    async evaluar(js) {
      const r = await pedir('POST', `${s}/execute/async`, { script: `const fin = arguments[0]; (async () => (${js}))().then((v) => fin({ v }), (e) => fin({ e: String(e) }))`, args: [] })
      if (r.e) throw new Error(r.e)
      return r.v
    },
    clic: (x, y) => pedir('POST', `${s}/actions`, { actions: [{ type: 'pointer', id: 'raton', parameters: { pointerType: 'mouse' }, actions: [{ type: 'pointerMove', x: Math.round(x), y: Math.round(y), duration: 0 }, { type: 'pointerDown', button: 0 }, { type: 'pointerUp', button: 0 }] }] }),
    mantener: (x, y, ms) => pedir('POST', `${s}/actions`, { actions: [{ type: 'pointer', id: 'raton', parameters: { pointerType: 'mouse' }, actions: [{ type: 'pointerMove', x: Math.round(x), y: Math.round(y), duration: 0 }, { type: 'pointerDown', button: 0 }, { type: 'pause', duration: ms }, { type: 'pointerUp', button: 0 }] }] }),
    tecla(key, { ctrl = false, mayus = false } = {}) {
      const teclas = [...(ctrl ? ['\uE009'] : []), ...(mayus ? ['\uE008'] : []), { Escape: '\uE00C', Enter: '\uE007', Tab: '\uE004' }[key] ?? key]
      return pedir('POST', `${s}/actions`, { actions: [{ type: 'key', id: 'teclado', actions: [...teclas.map((value) => ({ type: 'keyDown', value })), ...teclas.toReversed().map((value) => ({ type: 'keyUp', value }))] }] })
    },
    captura: async (ruta) => writeFileSync(ruta, Buffer.from(await pedir('GET', `${s}/screenshot`), 'base64')),
    /** Cuando a la app la ha cerrado otro. */
    abandonar: () => conductor.kill(),
    async cerrar() {
      await pedir('DELETE', s)
      conductor.kill()
      await espera(1000)
    },
  }
}

export const abrir = () => (WINDOWS ? abrirEnWindows() : abrirEnLinux())
