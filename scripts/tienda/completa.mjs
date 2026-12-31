// La versión de la tienda junto a la de la web, como las usaría una persona. En Windows, con el paquete instalado; en
// Linux, con `completa.sh` y carpetas de mentira.
//   node completa.mjs fase carpeta-de-capturas
// `vieja` llena la de la web; `permiso` sale sin aceptar, dos veces, y mira que no haya nada; `mudanza` acepta, abre la de la tienda con la otra abierta, la cierra y mira que esté todo; `juntas`,
// la segunda carpeta; `ajustes`, la carpeta, exportar e importar; `sigue`, que no falte nada tras actualizar o reinstalar;
// `retirar`, que al borrar la carpeta se vuelva a preguntar; `calendario`, solo en Windows, que al quitar uno en la versión que diga
// `QUITA` (`tienda` o `web`) la otra conserve su enlace.
// `VIEJOS` y `NUEVOS` son las dos carpetas de datos, y `VIEJA`, la versión de la web.
import { spawn, spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'
import { abrir, espera, hasta, ventana, WINDOWS } from '../instaladores/conducir.mjs'
import { comparar, llenar, volcado } from '../instaladores/datos.mjs'

if (process.env.GITHUB_ACTIONS !== 'true' && !process.env.LUMBRE_DATOS) {
  console.error('Fuera de GitHub Actions, solo con completa.sh: esto escribe en las carpetas de datos.')
  process.exit(1)
}
const [fase, capturas] = process.argv.slice(2)
const { VIEJOS, NUEVOS, VIEJA, SEGUNDA } = process.env
mkdirSync(capturas, { recursive: true })
const REFERENCIA = join(capturas, 'referencia.json')
const CLAVE = 'abcdef0123456789abcdef0123456789'
const db = (carpeta) => join(carpeta, 'lumbre.db')

let fallos = 0
const ok = (que, bien, detalle = '') => { if (!bien) fallos++; console.log(`${bien ? 'bien ' : 'FALLA'} ${que}${detalle && ` · ${detalle}`}`) }
let app
const texto = (selector) => app.evaluar(`document.querySelector(${JSON.stringify(selector)})?.textContent ?? ''`)
const pedir = (orden, datos = {}) => app.evaluar(`window.__TAURI_INTERNALS__.invoke(${JSON.stringify(orden)}, ${JSON.stringify(datos)})`)
const captura = (nombre) => app.captura(join(capturas, `${nombre}.png`)).catch((e) => console.log(`      sin captura: ${e.message}`))
async function pulsar(selector, contiene = '') {
  let antes = ''
  const sitio = await hasta(`${selector} ${contiene}`, async () => {
    const c = await app.evaluar(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(selector)})].find((e) => e.textContent.includes(${JSON.stringify(contiene)})); if (!e) return null; e.scrollIntoView({ block: 'center', behavior: 'instant' }); const c = e.getBoundingClientRect(); return { x: c.x + c.width / 2, y: c.y + c.height / 2 } })()`)
    const quieto = c && JSON.stringify(c) === antes
    antes = JSON.stringify(c)
    return quieto && c
  })
  await app.clic(sitio.x, sitio.y)
}
const ir = async (seccion) => { await app.evaluar('scrollTo(0, 0)'); await espera(400); await pulsar('.boton-menu'); await pulsar('.menu-opcion', seccion); await espera(500) }
/** Lo que hay en una carpeta, sin lo que guarda WebView2 ni el cerrojo, que cambian con solo abrir. */
const foto = (carpeta) => {
  // Lo de WebView2 ni se recorre: al cerrar la app sigue cambiando un rato.
  const todo = readdirSync(carpeta).filter((a) => !/^(EBWebView|sistema|lumbre\.lock)/.test(a)).flatMap((a) => (statSync(join(carpeta, a)).isFile() ? [a] : readdirSync(join(carpeta, a), { recursive: true }).map((b) => join(a, String(b)))))
  return Object.fromEntries(todo.filter((a) => statSync(join(carpeta, a)).isFile()).sort().map((a) => [a, createHash('sha256').update(readFileSync(join(carpeta, a))).digest('hex')]))
}
const iguales = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const copias = (c) => (existsSync(c) ? readdirSync(c).filter((a) => a.endsWith('.db')).sort() : [])
const guardado = () => JSON.parse(readFileSync(REFERENCIA, 'utf8'))
const datosIguales = (que) => {
  const distinto = comparar(guardado().tablas, volcado(db(NUEVOS)), false)
  ok(`${que}: ${Object.values(guardado().tablas).flat().length} filas iguales`, !distinto.length, distinto.slice(0, 5).join(' | '))
}
/** Con el teclado, como quien no usa el ratón: del título, tabulador hasta el botón e Intro. */
async function conTeclado(rotulo) {
  for (let i = 0; i < 6; i++) {
    await app.tecla('Tab')
    await espera(150)
    if ((await app.evaluar('document.activeElement.textContent')).trim() === rotulo) return app.tecla('Enter')
  }
  throw new Error(`Con el tabulador no se llega a ${rotulo}`)
}
const permiso = () => JSON.parse(readFileSync(join(NUEVOS, 'consentimiento.json'), 'utf8'))
/** El idioma y lo que se lee antes de decidir. Devuelve qué idioma proponía. */
async function hastaElPermiso(idioma) {
  await hasta('la pregunta del idioma', () => app.evaluar(`document.querySelectorAll('.idiomas button[lang]').length`), 90000)
  const propuesto = await app.evaluar(`document.querySelector('.idiomas .boton-principal').lang`)
  await pulsar(`.idiomas button[lang=${idioma}]`)
  await hasta('el permiso', () => texto('.permiso h1'))
  await espera(600)
  return propuesto
}
/** Si queda abierta la de la tienda que usa esta prueba. */
const sigueAbierta = () => (WINDOWS
  ? spawnSync('tasklist', ['/FI', 'IMAGENAME eq lumbre.exe'], { encoding: 'utf8' }).stdout.includes('lumbre.exe')
  : readdirSync('/proc').some((p) => { try { return /^lumbre/.test(readFileSync(`/proc/${p}/comm`, 'utf8')) && readFileSync(`/proc/${p}/environ`, 'utf8').includes(`LUMBRE_DATOS=${NUEVOS}\0`) } catch { return false } }))
const enUnaLinea = (r) => (r.stdout + r.stderr).trim().replaceAll(/\s+/g, ' ').slice(0, 400)
const powershell = (orden) => spawnSync('powershell', ['-NoProfile', '-Command', orden], { encoding: 'utf8', timeout: 60000 })

const FASES = {
  async vieja() {
    app = await abrir()
    await hasta('la primera pantalla', () => app.evaluar(`document.querySelectorAll('.idiomas button').length || document.body.textContent.includes('Usar una plantilla')`), 90000)
    if (await app.evaluar(`document.querySelectorAll('.idiomas button').length`)) await pulsar('.idiomas button[lang=es]')
    await pulsar('button', 'Usar una plantilla')
    await pulsar('.plantilla .boton-principal')
    // Recién abierto, el tour se está colocando y el clic caería al lado.
    await espera(2000)
    await pulsar('.tour button', 'Saltar')
    await espera(800)
    await llenar(app, VIEJA)
    if (VIEJA === '1.0.0') {
      mkdirSync(SEGUNDA, { recursive: true })
      await pedir('usar_segunda', { ruta: SEGUNDA })
      await pedir('copiar_ahora')
    }
    await app.cerrar()
    app = null
    if (VIEJA === '1.0.0') {
      // Conectar uno de verdad pide hablar con Google. Así queda igual que después de hacerlo; su enlace lo pone la prueba.
      const base = new DatabaseSync(db(VIEJOS))
      base.prepare(`INSERT INTO calendario_google (clave, nombre, color) VALUES (?, 'Inventado', 'cielo')`).run(CLAVE)
      base.close()
    }
    const tablas = volcado(db(VIEJOS))
    ok('la de la web tiene datos', Object.values(tablas).flat().length > 100, `${Object.values(tablas).flat().length} filas, ${copias(join(VIEJOS, 'copias')).join()}`)
    writeFileSync(REFERENCIA, JSON.stringify({ tablas, copias: copias(join(VIEJOS, 'copias')) }))
  },

  async permiso() {
    const antes = foto(VIEJOS)
    const TEXTO = {
      en: ['habits, mood, sleep and money', 'only on this computer, and nobody else receives it', 'copy the data from the Lumbre you installed from the website'],
      es: ['tus hábitos, tu ánimo, tu sueño y tu dinero', 'solo en este ordenador, y nadie más lo recibe', 'copiaré aquí los datos de la Lumbre que instalaste desde la web'],
    }
    const propuestos = []
    for (const [idioma, salir] of [['en', 'Leave without saving anything'], ['es', 'Salir sin guardar nada']]) {
      app = await abrir()
      propuestos.push(await hastaElPermiso(idioma))
      const dice = await texto('.permiso')
      ok(`dice qué guarda, dónde y que copiará lo de la otra (${idioma})`, TEXTO[idioma].every((t) => dice.includes(t)), dice)
      await captura(`00-permiso-${idioma}`)
      ok('nada viene aceptado: el foco está en el título y no hay casillas', await app.evaluar(`document.activeElement === document.querySelector('.permiso h1') && !document.querySelector('.permiso input')`))
      await app.tecla('Enter')
      await espera(500)
      ok('un Intro de más no acepta', Boolean(await texto('.permiso h1')) && !existsSync(NUEVOS))
      if (idioma === 'es') {
        await pulsar('.permiso a', 'Política de privacidad')
        const abierta = () => (WINDOWS
          ? /PRIVACIDAD\.md/.test(powershell(`Get-CimInstance Win32_Process | Where-Object { $_.Name -ne 'powershell.exe' -and $_.Name -ne 'node.exe' } | Select-Object -ExpandProperty CommandLine`).stdout)
          : readFileSync(process.env.XDG_OPEN, 'utf8').includes('github.com/gecasas/lumbre/blob/main/PRIVACIDAD.md'))
        ok('la política se abre en el navegador', await hasta('el navegador', abierta, 30000).catch(() => false))
        if (WINDOWS) ventana('restaurar')
        // Se vuelve al principio: el enlace se ha quedado con el foco.
        await app.evaluar(`document.querySelector('.permiso h1').focus()`)
      }
      await conTeclado(salir).catch((e) => { if (!/cerrado|session|fetch|contesta/i.test(e.message)) throw e })
      ok('salir la cierra', await hasta('que se cierre', () => !sigueAbierta(), 20000).catch(() => false))
      app.abandonar()
      app = null
      await espera(1500)
      ok('y no ha guardado nada: ni la carpeta', !existsSync(NUEVOS))
    }
    ok('tampoco el idioma: la segunda vez propone el mismo', propuestos[0] === propuestos[1], propuestos.join())
    ok('la de la web no se toca', iguales(antes, foto(VIEJOS)))
  },

  async mudanza() {
    ok('la carpeta nueva está sin estrenar', !existsSync(NUEVOS))
    const cerrojo = !WINDOWS && spawn('flock', ['-n', join(VIEJOS, 'lumbre.lock'), 'sleep', '600'], { detached: true })
    app = await abrir()
    await hastaElPermiso('es')
    await conTeclado('Aceptar')
    await hasta('que pida cerrar la otra', async () => /Cierra la otra Lumbre|Close the other Lumbre/.test(await texto('h1')), 90000)
    ok('con la otra abierta, lo dice y no copia nada', !existsSync(db(NUEVOS)) && !existsSync(join(NUEVOS, 'mudanza-de-lumbre')), await texto('main'))
    ok('el permiso queda anotado, con su fecha y su texto', permiso().texto === 1 && /^\d{4}-\d\d-\d\dT\d\d-\d\d-\d\d$/.test(permiso().fecha), JSON.stringify(permiso()))
    await captura('01-cierra-la-otra')
    if (cerrojo) process.kill(-cerrojo.pid)
    else {
      // Con la 0.6.0, de golpe, como en un apagón.
      const cerrar = VIEJA === '0.6.0' ? '$_ | Stop-Process -Force' : '$null = $_.CloseMainWindow()'
      const laOtra = `Get-Process lumbre -ErrorAction SilentlyContinue | Where-Object Path -like '*\\AppData\\Local\\Lumbre\\*'`
      console.log(`      cierra la otra: ${enUnaLinea(powershell(`${laOtra} | ForEach-Object { ${cerrar}; $null = $_.WaitForExit(20000) }; Start-Sleep 2; "quedan $(@(${laOtra}).Count)"`))}`)
    }
    await espera(1000)
    // Al abrirse ha podido apuntar el tiempo que hace: lo que no puede cambiar es lo que hay desde aquí.
    const antes = foto(VIEJOS)
    console.log(`      ${Object.keys(antes).join()}`)
    await pulsar('main .boton-principal')
    await hasta('el aviso', async () => /Tus datos ya están aquí/.test(await texto('dialog[open] h2')), 60000)
    await espera(600)
    const aviso = await texto('dialog[open]')
    ok('después sigue sola, y avisa', aviso.includes('usa solo esta') && aviso.includes('desinstala la otra'), aviso)
    if (VIEJA === '1.0.0') ok('dice qué segunda carpeta había y qué calendario falta', aviso.includes(SEGUNDA) && aviso.includes('«Inventado»'))
    else ok('sin segunda carpeta ni calendarios, no los nombra', !/segunda|Google/.test(aviso))
    await captura('02-tus-datos-ya-estan-aqui')
    datosIguales('los datos')
    const { copias: suyas } = guardado()
    const aqui = copias(join(NUEVOS, 'copias'))
    const igual = (c) => aqui.includes(c) && readFileSync(join(NUEVOS, 'copias', c)).equals(readFileSync(join(VIEJOS, 'copias', c)))
    ok('sus copias, byte a byte', suyas.length > 0 && suyas.every(igual), aqui.join())
    if (VIEJA !== '1.0.0') ok('y una de antes de actualizar', aqui.some((c) => c.startsWith('antes-de-')))
    ok('no trae la segunda carpeta ni lo descargado', !existsSync(join(NUEVOS, 'segunda.json')) && !existsSync(join(NUEVOS, 'google')))
    ok('no quedan restos', !existsSync(join(NUEVOS, 'mudanza-de-lumbre')))
    const despues = foto(VIEJOS)
    ok('la de la web sigue igual, byte a byte', iguales(antes, despues), Object.keys({ ...antes, ...despues }).filter((k) => antes[k] !== despues[k]).join())
    await pulsar('dialog[open] .boton-principal', 'Entendido')
    await espera(1500)
    await app.cerrar()
    app = await abrir()
    await hasta('Hoy', () => app.evaluar(`document.querySelectorAll('.fila').length`), 60000)
    await espera(2500)
    ok('el aviso sale una sola vez', !(await app.evaluar('document.body.textContent')).includes('Tus datos ya están aquí'))
    await pedir('ajustar', { clave: 'prueba.tienda', valor: 'solo aquí' })
    ok('lo que se apunta aquí no llega a la otra', iguales(foto(VIEJOS), antes))
  },

  /** La misma segunda carpeta que la otra, elegida en la ventana del sistema. */
  async juntas() {
    app = await abrir()
    await hasta('Hoy', () => app.evaluar(`document.querySelectorAll('.fila').length`), 60000)
    await espera(1500)
    await app.evaluar(`document.querySelector('dialog[open] .boton-icono')?.click()`)
    const suyas = foto(SEGUNDA)
    await ir('Ajustes')
    let elegida = false
    if (WINDOWS) {
      await pulsar('main button', 'Elegir una segunda carpeta')
      const r = spawnSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', fileURLToPath(new URL('../instaladores/elegir-carpeta.ps1', import.meta.url)), SEGUNDA, join(capturas, '10-elegir.png')], { encoding: 'utf8', timeout: 60000 })
      console.log(`      ${enUnaLinea(r)}`)
      elegida = r.status === 0
      ok('la carpeta se elige en la ventana de Windows', elegida)
    }
    const dentro = join(SEGUNDA, 'Lumbre Store')
    if (elegida) {
      ok('propone una suya, dentro', (await hasta('la carpeta elegida', () => texto('[role=alertdialog] .ruta'))).endsWith('Lumbre Store'), await texto('[role=alertdialog] .ruta'))
      await captura('11-segunda')
      await pulsar('[role=alertdialog] button', 'Usar esta carpeta')
    } else await pedir('usar_segunda', { ruta: dentro })
    await hasta('las copias', () => copias(dentro).length >= copias(join(NUEVOS, 'copias')).length, 30000)
    ok('las copias van a la suya', copias(dentro).join() === copias(join(NUEVOS, 'copias')).join(), copias(dentro).join())
    const ahora = Object.fromEntries(Object.entries(foto(SEGUNDA)).filter(([a]) => !a.startsWith('Lumbre Store')))
    ok('y las de la otra no se tocan', iguales(ahora, suyas), Object.keys(ahora).join())
    const antes = copias(dentro)
    await pedir('copiar_ahora')
    const nueva = await hasta('la copia nueva', () => copias(dentro).find((c) => !antes.includes(c)), 30000)
    const vistas = await pedir('listar_segunda')
    ok('en la segunda se ven sus copias', vistas.some((v) => v.nombre === nueva), vistas.map((v) => v.nombre).join())
    await pedir('restaurar_copia', { nombre: nueva, segunda: true })
    datosIguales('después de restaurar')
    await espera(1000)
    await captura('12-ajustes')
  },

  async ajustes() {
    app = await abrir()
    await hasta('Hoy', () => app.evaluar(`document.querySelectorAll('.fila').length`), 60000)
    await espera(1500)
    await app.evaluar(`document.querySelector('dialog[open] .boton-icono')?.click()`)
    await ir('Ajustes')
    ok('dice dónde están los datos', (await texto('main')).includes(NUEVOS), NUEVOS)
    ok('dice cuándo se aceptó', (await texto('main')).includes('Aceptaste que Lumbre los guarde aquí el') && (await texto('main')).includes(permiso().fecha.slice(11, 16).replace('-', ':')))
    await pulsar('main button', 'Leer lo que acepté')
    const leido = await hasta('lo que aceptaste', () => texto('dialog[open]'))
    ok('se vuelve a leer, con cómo retirarlo', leido.includes('nadie más lo recibe') && leido.includes('Para retirarlo, borra tus datos') && leido.includes(NUEVOS), leido)
    await espera(400)
    await captura('19-lo-que-aceptaste')
    await pulsar('dialog[open] .boton-principal', 'Entendido')
    await hasta('que se cierre', async () => !(await texto('dialog[open]')))
    const aceptado = permiso()
    ok('y que desinstalar no los borra', (await texto('main')).includes('Desinstalar Lumbre no los borra'))
    await pulsar('main button', 'Abrir la carpeta')
    if (WINDOWS) {
      const abierta = () => powershell(`(New-Object -ComObject Shell.Application).Windows() | ForEach-Object LocationURL`).stdout.trim()
      ok('el botón abre esa carpeta en el explorador', await hasta('el explorador', () => /\/Lumbre$/m.test(abierta().replaceAll('\r', '')), 30000).catch(() => false), abierta())
      // Fuera, que tapa a Lumbre.
      powershell(`(New-Object -ComObject Shell.Application).Windows() | Where-Object LocationURL -like '*/Lumbre' | ForEach-Object { $_.Quit() }`)
      ventana('restaurar')
    } else await hasta('la carpeta abierta', () => readFileSync(process.env.XDG_OPEN, 'utf8').includes(NUEVOS))
    await app.evaluar(`[...document.querySelectorAll('main button')].find((b) => b.textContent.includes('Abrir la carpeta')).scrollIntoView({ block: 'center' })`)
    await espera(500)
    await captura('20-tus-datos')
    await pulsar('button', 'Exportar en JSON')
    const ruta = await hasta('la exportación', () => app.evaluar(`[...document.querySelectorAll('.ruta')].map((e) => e.textContent.trim()).find((t) => t.endsWith('.json'))`))
    const json = readFileSync(ruta, 'utf8')
    ok('exporta', json.includes('Gimnasio «José»') && (!WINDOWS || ruta.startsWith(join(homedir(), 'Documents', 'Lumbre'))), ruta)
    await pedir('empezar_de_cero').then(() => ok('no deja empezar de cero con la base sana', false), () => ok('no deja empezar de cero con la base sana', true))
    await pedir('ajustar', { clave: 'prueba.tienda', valor: 'cambiado' })
    await pedir('importar', { texto: json })
    datosIguales('después de importar')
    ok('importar no cambia el permiso', iguales(permiso(), aceptado))
    ok('importar lo deja como al exportar', volcado(db(NUEVOS)).ajuste.some(([c, v]) => c === 'prueba.tienda' && v === 'solo aquí'))
    await pedir('importar', { texto: '{"no": "vale"}' }).then(() => ok('rechaza lo que no es suyo', false), () => ok('rechaza lo que no es suyo', true))
  },

  /** Los enlaces los puso la prueba en el Administrador de credenciales, cada uno con el nombre de su versión. */
  async calendario() {
    const { QUITA } = process.env
    const nombres = { web: 'Lumbre - Google Calendar', tienda: 'Lumbre (Microsoft Store) - Google Calendar' }
    const [suya, otra] = QUITA === 'web' ? [nombres.web, nombres.tienda] : [nombres.tienda, nombres.web]
    const laOtra = QUITA === 'web' ? NUEVOS : VIEJOS
    const hay = (servicio) => spawnSync('cmdkey', ['/list'], { encoding: 'latin1' }).stdout.includes(`${CLAVE}.${servicio}`)
    const apuntados = () => JSON.stringify(volcado(db(laOtra)).calendario_google)
    const antes = apuntados()
    ok('las dos tienen su entrada', hay(suya) && hay(otra))
    app = await abrir()
    await hasta('Hoy', () => app.evaluar(`document.querySelectorAll('.fila').length`), 60000)
    await espera(1500)
    const { calendarios } = await pedir('cargar')
    ok('esta tiene el calendario', calendarios.length === 1 && calendarios[0].nombre === 'Inventado', calendarios.map((c) => c.nombre).join())
    await pedir('quitar_google', { id: calendarios[0].id, aunqueQuede: false })
    ok(`quitarlo en la de la ${QUITA} borra su enlace`, !hay(suya))
    ok('y no toca el de la otra', hay(otra))
    ok('ni lo que la otra tiene apuntado', apuntados() === antes, antes)
    ok('en esta ya no está', !(await pedir('cargar')).calendarios.length)
    if (QUITA === 'tienda') {
      const f = guardado()
      f.tablas.calendario_google = []
      writeFileSync(REFERENCIA, JSON.stringify(f))
    }
  },

  async sigue() {
    app = await abrir()
    await hasta('Hoy', () => app.evaluar(`document.querySelectorAll('.fila').length`), 60000)
    await espera(2000)
    ok('sin bienvenida ni aviso', !(await app.evaluar('document.body.textContent')).includes('Tus datos ya están aquí') && !(await app.evaluar(`document.querySelectorAll('.idiomas, .bienvenida').length`)))
    datosIguales('sigue todo')
    ok('también lo apuntado aquí', volcado(db(NUEVOS)).ajuste.some(([c]) => c === 'prueba.tienda'))
    ok('conserva el permiso', permiso().texto === 1)
    await captura(`30-sigue-${process.env.TRAS ?? ''}`)
  },

  /** La carpeta ya se ha borrado, que es como se retira. */
  async retirar() {
    ok('no hay carpeta', !existsSync(NUEVOS))
    app = await abrir()
    await hastaElPermiso('es')
    ok('sin sus datos, vuelve a preguntar', !existsSync(NUEVOS))
    if (!existsSync(VIEJOS)) ok('sin la de la web, no habla de copiar', !(await texto('.permiso')).includes('copiaré'))
    await espera(300)
    await app.cerrar()
    app = null
    ok('y al cerrar con la X tampoco guarda', !existsSync(NUEVOS))
  },
}
try {
  await FASES[fase]()
} catch (e) {
  ok(fase, false, e.message)
  if (app) await captura(`fallo-${fase}`)
}
if (app) await app.cerrar().catch((e) => ok('se cierra', false, e.message))
process.exit(fallos ? 1 : 0)
