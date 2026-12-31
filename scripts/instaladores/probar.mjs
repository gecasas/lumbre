// Prueba la app instalada como la usaría alguien. Solo en una máquina de usar y tirar: escribe en la carpeta de datos de verdad.
//   node probar.mjs fase carpeta-de-capturas
// Con la versión anterior: `vieja` la llena de datos inventados y `abierta` la deja abierta hasta que la cierre el instalador.
// Con la nueva encima: `actualizada`, `otra-vez` y `sin-migrar`. Con la nueva desde cero: `primera` y `segunda`. `ventanas`, solo en Windows.
// `novedades` y `novedades-despues`: listas, enlaces, un calendario inventado, el llavero y la segunda carpeta, con `LUMBRE_DATOS`.
// Con `TIENDA`, la del paquete de la Microsoft Store, que pide permiso antes de guardar nada.
// `VIEJA` dice qué versión había; `IDIOMA`, en cuál se estrena la nueva, y `SISTEMA`, cuál tiene que proponer.
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { abrir, espera, hasta, ventana, WINDOWS } from './conducir.mjs'
import { comparar, llenar, volcado } from './datos.mjs'

if (process.env.GITHUB_ACTIONS !== 'true') {
  console.error('Esto borra y crea datos de Lumbre: solo se ejecuta en GitHub Actions.')
  process.exit(1)
}
const [fase, capturas] = process.argv.slice(2)
mkdirSync(capturas, { recursive: true })
const DATOS = process.env.LUMBRE_DATOS ?? (WINDOWS ? join(process.env.LOCALAPPDATA, 'io.github.gecasas.lumbre') : join(homedir(), '.local/share/io.github.gecasas.lumbre'))
/** Lo que había en la versión anterior: sus tablas y lo que se leía en pantalla. */
const REFERENCIA = join(capturas, 'referencia.json')
/** Lo que se leía al acabar `primera`. Los hábitos que salen dependen del día de la semana. */
const { VIEJA = '', IDIOMA = 'es', SISTEMA = '', TIENDA = '' } = process.env
const ESTRENO = join(capturas, `estreno-${IDIOMA}.txt`)
/** Lo que hay que leer o pulsar, en cada idioma. */
const T = {
  es: {
    permiso: ['hábitos, tu ánimo, tu sueño y tu dinero', 'solo en este ordenador, y nadie más lo recibe', 'Política de privacidad', 'Salir sin guardar nada'], aceptar: 'Aceptar',
    plantilla: 'Usar una plantilla', siguiente: 'Siguiente', de: 'de', ajustes: 'Ajustes', cumple: 'cumpleaños',
    titulos: 'Tu día,Tus hábitos,Cómo estás,Seguimiento,Cuando pueda,Cómo vas,El menú,Un secreto',
    nuevo: ['mantén pulsado', 'manteniéndolo pulsado', 'el estilo y los colores', 'tu cumpleaños, tus vacaciones y las fiestas'],
  },
  en: {
    permiso: ['habits, mood, sleep and money', 'only on this computer, and nobody else receives it', 'Privacy policy', 'Leave without saving anything'], aceptar: 'Accept',
    plantilla: 'Use a template', siguiente: 'Next', de: 'of', ajustes: 'Settings', cumple: 'birthday',
    titulos: 'Your day,Your habits,How you are,Tracking,When I can,How it’s going,The menu,A secret',
    nuevo: ['press and hold', 'press and hold a step', 'the style and colours', 'your birthday, your holidays and public holidays'],
  },
}[IDIOMA]

let fallos = 0
const ok = (que, bien, detalle = '') => {
  if (!bien) fallos++
  console.log(`${bien ? 'bien ' : 'FALLA'} ${que}${detalle && ` · ${detalle}`}`)
}

if (fase === 'primera') ok('antes de abrir no hay datos', !existsSync(join(DATOS, 'lumbre.db')))
/** Hace de Google, con un calendario de mentira. Solo le hace caso la app con otra carpeta de datos. */
const google = fase.startsWith('novedades') && createServer((p, r) => {
  google.veces = (google.veces ?? 0) + 1
  const vale = p.url === new URL(ENLACE).pathname
  r.writeHead(vale ? 200 : 404).end(vale ? calendarioInventado() : 'no')
})
const ENLACE = 'https://calendar.google.com/calendar/ical/inventado%40example.com/private-0123456789abcdef0123456789abcdef/basic.ics'
function calendarioInventado() {
  const hoy = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10).replaceAll('-', '')
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Prueba//ES', 'BEGIN:VEVENT', 'UID:uno@prueba', `DTSTAMP:${hoy}T000000Z`, `DTSTART;VALUE=DATE:${hoy}`, 'SUMMARY:Reunión inventada ñ', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n')
}
if (google) {
  await new Promise((listo) => google.listen(0, '127.0.0.1', listo))
  google.unref()
  process.env.LUMBRE_GOOGLE = `http://127.0.0.1:${google.address().port}`
}

const inicio = Date.now()
let app = await abrir()
const cuantos = (selector) => app.evaluar(`document.querySelectorAll(${JSON.stringify(selector)}).length`)
const texto = (selector) => app.evaluar(`document.querySelector(${JSON.stringify(selector)})?.textContent ?? ''`)
const ver = (selector, ms) => hasta(selector, () => cuantos(selector), ms)
/** Pulsa en el centro de un elemento, cuando está quieto y dentro de la ventana. Con `ms`, lo mantiene pulsado. */
async function pulsar(selector, contiene = '', ms = 0) {
  let antes = ''
  const sitio = await hasta(`${selector} ${contiene}`, async () => {
    const c = await app.evaluar(`(() => {
      const e = [...document.querySelectorAll(${JSON.stringify(selector)})].find((e) => e.textContent.includes(${JSON.stringify(contiene)}))
      if (!e) return null
      if (!e.closest('.tour')) e.scrollIntoView({ block: 'center', behavior: 'instant' })
      const c = e.getBoundingClientRect()
      const [x, y] = [c.x + c.width / 2, c.y + c.height / 2]
      return x > 0 && y > 0 && x < innerWidth && y < innerHeight ? { x, y } : null
    })()`)
    const quieto = c && JSON.stringify(c) === antes
    antes = JSON.stringify(c)
    return quieto && c
  })
  await (ms ? app.mantener(sitio.x, sitio.y, ms) : app.clic(sitio.x, sitio.y))
}
/** Lo que se lee en Hoy de los hábitos, las rachas y los objetivos. */
const pantalla = () => app.evaluar(`[...document.querySelectorAll('.fila-nombre, .racha > .oculto')].map((e) => e.textContent).join(' · ')`)
const hayPregunta = async () => (await texto('dialog h2')).includes(T.cumple)
const captura = async (nombre) => process.env.SIN_CAPTURAS || app.captura(join(capturas, `${nombre}.png`))
const escribir = (selector, valor) => app.evaluar(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, ${JSON.stringify(valor)}); e.dispatchEvent(new Event('input', { bubbles: true })) })()`)
const pedir = (orden, datos = {}) => app.evaluar(`window.__TAURI_INTERNALS__.invoke(${JSON.stringify(orden)}, ${JSON.stringify(datos)})`)
/** Lo primero de todo: propone el del sistema y se elige una vez. */
async function elegirIdioma() {
  await ver('.idiomas button', 60000)
  const propuesto = await app.evaluar(`document.querySelector('.idiomas .boton-principal').lang`)
  if (SISTEMA) ok('propone el idioma del sistema', propuesto === SISTEMA, propuesto)
  await captura(`00-idioma-${IDIOMA}`)
  await pulsar(`.idiomas button[lang=${IDIOMA}]`)
  if (TIENDA) {
    const pide = await hasta('la pregunta de guardar', () => texto('.permiso'))
    ok('pide permiso antes de crear nada', T.permiso.every((t) => pide.includes(t)) && !existsSync(DATOS), pide)
    ok('el permiso cabe sin desplazar', await app.evaluar('document.documentElement.scrollHeight <= innerHeight + 1'))
    await captura(`00-permiso-${IDIOMA}`)
    await pulsar('.permiso .boton-principal', T.aceptar)
  }
  await hasta('la bienvenida en ese idioma', async () => (await app.evaluar('document.documentElement.lang')) === IDIOMA && (await app.evaluar(`document.querySelector('main').textContent`)).includes(T.plantilla))
}
const ir = async (seccion) => { await app.evaluar('scrollTo(0, 0)'); await espera(400); await pulsar('.boton-menu'); await pulsar('.menu-opcion', seccion); await espera(300) }

async function primera() {
  await elegirIdioma()
  console.log(`      abierta en ${Date.now() - inicio} ms, con el arranque de la prueba`)
  ok(TIENDA ? 'el permiso queda anotado' : 'la de la web no pide permiso', existsSync(join(DATOS, 'consentimiento.json')) === Boolean(TIENDA))
  ok('arranca vacía, con la bienvenida', !(await cuantos('.fila')) && !(await cuantos('.boton-menu')))
  console.log(`      ventana ${await app.evaluar('`${innerWidth}×${innerHeight}, a ${devicePixelRatio}`')}`)
  ok('cabe sin desplazar', await app.evaluar('document.documentElement.scrollHeight <= innerHeight + 1'), await app.evaluar('`${document.documentElement.scrollHeight} de ${innerHeight}`'))
  await captura(`01-bienvenida-${IDIOMA}`)
  // Lo que lleva dentro el programa, tal como lo recibe la ventana.
  const servido = await app.evaluar(`(async () => {
    const vistos = new Set(['/index.html', ...[...document.querySelectorAll('script[src], link[href]')].map((e) => e.src || e.href)])
    let todo = ''
    const leidos = []
    for (const url of vistos) {
      // Algunos nombres que aparecen en el código no son archivos.
      const t = await fetch(url).then((r) => (r.ok ? r.text() : ''), () => '')
      if (!t) continue
      leidos.push(url.split('/').pop())
      todo += t
      for (const m of t.matchAll(/["'(\`](?:\\.?\\/)?((?:assets\\/)?[\\w.-]+\\.(?:js|css))["')\`]/g)) vistos.add('/' + (m[1].startsWith('assets/') ? m[1] : 'assets/' + m[1]))
    }
    // La política de privacidad está en el repositorio, que es público.
    const malas = [...todo.replaceAll('github.com/gecasas/lumbre/blob/main/PRIVA', '').matchAll(/.{0,30}(germ[aá]n(?!i)|gecasas|casas gil|\\/home\\/|[a-z]:\\\\\\\\users|@gmail|datosDePrueba|ejemplo=).{0,30}/gi)].map((m) => m[0])
    return { archivos: leidos.join(), letras: todo.length, malas }
  })()`)
  ok('dentro no hay nombres, rutas ni datos de ejemplo', servido.letras > 400000 && servido.archivos.includes('PanelSecreto') && !servido.malas.length, `${servido.archivos}, ${servido.letras} letras ${servido.malas.join(' | ')}`)

  await pulsar('button', T.plantilla)
  await ver('.plantilla')
  await espera(500)
  await captura(`02-plantilla-${IDIOMA}`)
  await pulsar('.plantilla .boton-principal')
  await ver('.tour')
  const titulos = []
  let contado = ''
  for (let i = 1; i <= 8; i++) {
    await hasta(`el paso ${i}`, async () => (await texto('.tour footer .suave')) === `${i} ${T.de} 8`)
    await espera(900)
    titulos.push(await texto('.tour h2'))
    contado += await texto('.tour p')
    ok(`el paso ${i} cabe en la ventana`, await app.evaluar(`(() => { const c = document.querySelector('.tour-tarjeta').getBoundingClientRect(); return c.top >= 0 && c.left >= 0 && c.bottom <= innerHeight && c.right <= innerWidth })()`))
    await captura(`1${i}-tour-${IDIOMA}`)
    if (i === 8) break
    await pulsar('.tour .boton-principal', T.siguiente)
  }
  ok('los ocho pasos del tour', titulos.join() === T.titulos, titulos.join())
  ok('el tour cuenta lo nuevo', T.nuevo.every((t) => contado.includes(t)))
  if (await cuantos('.tour-faro')) {
    const f = await app.evaluar(`(() => { const c = document.querySelector('.tour-faro').getBoundingClientRect(); return { x: c.x + c.width / 2, y: c.y + c.height / 2 } })()`)
    for (let i = 0; i < 3; i++) await app.clic(f.x, f.y)
  }
  else { console.log('      el faro no cabe: con el atajo'); await app.tecla('f', { ctrl: true, mayus: true }) }
  await ver('.secreto')
  ok('el secreto se abre y el tour acaba', !(await cuantos('.tour')))
  await captura(`20-secreto-${IDIOMA}`)
  await app.tecla('Escape')
  await hasta('que se cierre el panel', async () => !(await cuantos('.secreto')))
  await app.tecla('f', { ctrl: true, mayus: true })
  await ver('.secreto')
  await app.tecla('Escape')
  ok('el atajo funciona', true)

  await pulsar('.fila-marca')
  await hasta('el hábito marcado', () => cuantos('.fila-marca[aria-pressed=true]'))
  await espera(1500)
  await captura(`21-marcado-${IDIOMA}`)
  const fuera = await app.evaluar(`[...new Set(performance.getEntriesByType('resource').map((e) => new URL(e.name).host))].filter((h) => !h.endsWith('localhost'))`)
  writeFileSync(ESTRENO, await pantalla())
  ok('la única conexión es con Open-Meteo', fuera.every((h) => h.endsWith('open-meteo.com')), fuera.join())
}

async function segunda() {
  await ver('.fila', 60000)
  await espera(2000)
  ok('no vuelven a salir el idioma, la bienvenida ni el tour', !(await cuantos('.idiomas')) && !(await cuantos('.bienvenida')) && !(await cuantos('.tour')))
  ok('sigue en su idioma', (await app.evaluar('document.documentElement.lang')) === IDIOMA)
  ok('no pregunta el cumpleaños a quien ya lo vio en la bienvenida', !(await hayPregunta()))
  const visto = await pantalla()
  ok('sigue todo', visto === readFileSync(ESTRENO, 'utf8') && (await cuantos('.fila-marca[aria-pressed=true]')) === 1, visto)
  if (TIENDA) ok('no vuelve a pedir permiso', !(await cuantos('.permiso')))
  await captura(`30-${fase}-${IDIOMA}`)
}

async function vieja() {
  await pulsar('button', 'Usar una plantilla')
  await pulsar('.plantilla .boton-principal')
  // Recién abierto, el tour se está colocando y el clic caería al lado.
  await espera(2000)
  await pulsar('.tour button', 'Saltar')
  await espera(800)
  await llenar(app, VIEJA)
  await app.cerrar()
  app = await abrir()
  await ver('.fila', 60000)
  await espera(2500)
  const visto = await pantalla()
  ok('la versión anterior tiene rachas largas', /Racha de (\d{2,}) días/.test(visto), visto)
  await captura('05-version-anterior')
  await app.cerrar()
  const tablas = volcado(join(DATOS, 'lumbre.db'))
  ok('y datos en todas las tablas', Object.values(tablas).every((t) => t.length), Object.entries(tablas).map(([t, f]) => `${t} ${f.length}`).join(', '))
  writeFileSync(REFERENCIA, JSON.stringify({ visto, tablas }))
  app = null
}

/** Se apunta algo y se queda abierta. Quien la cierra es el instalador. */
async function abierta() {
  await ver('.fila', 60000)
  await espera(1000)
  await app.evaluar(`window.__TAURI_INTERNALS__.invoke('ajustar', { clave: 'prueba.abierta', valor: 'justo antes de actualizar' })`)
  writeFileSync(join(capturas, 'abierta.txt'), '')
  await hasta('que la cierre el instalador', () => app.evaluar('1').then(() => false, () => true), 100000)
  ok('el instalador cierra la que estaba abierta', true)
  app.abandonar()
  app = null
}

const referencia = () => JSON.parse(readFileSync(REFERENCIA, 'utf8'))
/** Desde la 1.0.0, lo hecho durante una pausa también cuenta: los siete días de viaje del gimnasio. */
const loDeAntes = () => referencia().visto.replace('Racha de 92 días', 'Racha de 99 días')
function sigueIgual(que, archivo, exacta) {
  const { tablas } = referencia()
  tablas.ajuste.push(['prueba.abierta', 'justo antes de actualizar'])
  const distinto = comparar(tablas, volcado(archivo), exacta)
  ok(`${que}: ${Object.values(tablas).flat().length} filas iguales`, !distinto.length, distinto.slice(0, 5).join(' | '))
}

async function actualizada() {
  // A la 0.6.0 ya se le contestó en la bienvenida.
  const pregunta = VIEJA === '0.5.1'
  if (pregunta) await hasta('la pregunta del cumpleaños', hayPregunta, 60000)
  else await ver('.fila', 60000)
  await espera(1500)
  ok('sin elegir idioma, bienvenida ni tour', !(await cuantos('.idiomas')) && !(await cuantos('.bienvenida')) && !(await cuantos('.tour')))
  ok('sigue en español, también con el sistema en inglés', (await app.evaluar('document.documentElement.lang')) === 'es', await app.evaluar('navigator.language'))
  const visto = await pantalla()
  ok('en Hoy se lee lo mismo que antes, y la racha gana lo hecho en la pausa', visto === loDeAntes(), visto)
  const aspecto = await app.evaluar(`document.documentElement.dataset.estilo + ' ' + document.documentElement.dataset.colores`)
  if (pregunta) ok('un estilo que ya no existe pasa a Píxel', aspecto.startsWith('pixel '), aspecto)
  else { ok('conserva el estilo y los colores', aspecto === 'editorial azulejo', aspecto); ok('no pregunta el cumpleaños', !(await hayPregunta())) }
  await captura('38-recien-actualizada')
  const copias = readdirSync(join(DATOS, 'copias'))
  const previa = copias.filter((c) => c.startsWith('antes-de-migrar'))
  ok('hay una copia de antes de actualizar', previa.length === 1, copias.join())
  sigueIgual('la copia previa', join(DATOS, 'copias', previa[0]), true)
  sigueIgual('los datos', join(DATOS, 'lumbre.db'), false)
  if (pregunta) {
    await escribir('dialog input[inputmode]', '14')
    await pulsar('dialog .opcion', 'mar')
    await pulsar('dialog .boton-principal', 'Guardar')
    await hasta('que se cierre la pregunta', async () => !(await cuantos('dialog[open]')))
  }
  await captura('39-actualizada')
  await pulsar('.fila button', 'He caído', 2400)
  await hasta('la caída apuntada', async () => (await app.evaluar(`document.querySelector('main').textContent`)).includes('Hoy has caído'))
  await espera(600)
  await pulsar('.fila button', 'Deshacer')
  await hasta('la caída deshecha', async () => !(await app.evaluar(`document.querySelector('main').textContent`)).includes('Hoy has caído'))
  ok('mantener pulsado funciona, y se deshace', (await pantalla()) === visto)
  ok('anota la versión nueva', readFileSync(join(DATOS, 'version'), 'utf8') === process.env.VERSION, process.env.VERSION)
  await ir('Ajustes')
  await hasta('la copia en la lista', async () => (await texto('main')).includes('Antes de actualizar la app'))
  await pulsar('button', 'Exportar en JSON')
  const ruta = await hasta('la exportación', () => app.evaluar(`[...document.querySelectorAll('.ruta')].map((e) => e.textContent.trim()).find((t) => t.endsWith('.json'))`))
  ok('exporta en Documentos', existsSync(ruta) && readFileSync(ruta, 'utf8').includes('Hacer ejercicio'), ruta)
  if (!WINDOWS) ok('la exportación y los datos, solo para su dueño', [DATOS, join(ruta, '..')].every((r) => (statSync(r).mode & 0o077) === 0))
  await captura('40-ajustes')
}

/** Al abrirla de nuevo: ni otra pregunta, ni otra copia, ni nada cambiado. */
async function otraVez() {
  await ver('.fila', 60000)
  await espera(3000)
  ok('no vuelve a preguntar el cumpleaños', !(await hayPregunta()))
  ok('y en Hoy se lee lo mismo', (await pantalla()) === loDeAntes())
  ok('no hace otra copia previa', readdirSync(join(DATOS, 'copias')).filter((c) => /antes-de-(migrar|actualizar)/.test(c)).length === 1)
  sigueIgual('los datos', join(DATOS, 'lumbre.db'), false)
  ok('guarda el cumpleaños', volcado(join(DATOS, 'lumbre.db')).ajuste.some(([c, v]) => c === 'cumpleanos' && v === '03-14'))
}

/** La base de antes, preparada para que la migración falle. `LUMBRE_DATOS` dice dónde está. */
async function sinMigrar() {
  await hasta('el aviso', async () => (await texto('h1')).includes('No he podido actualizar tus datos'), 60000)
  ok('avisa y dice que no se ha perdido nada', (await texto('main')).includes('No has perdido nada'), await texto('main .suave'))
  ok('la base sigue igual, byte a byte', readFileSync(join(DATOS, 'lumbre.db')).equals(readFileSync(join(DATOS, 'original.db'))))
  ok('y hay copia', readdirSync(join(DATOS, 'copias')).some((c) => c.startsWith('antes-de-migrar')))
  await captura('45-sin-migrar')
}

/** Lo que solo pasa en Windows: dos ventanas, minimizar y los atajos de Edge. */
async function ventanas() {
  await ver('.fila', 60000)
  const otra = await app.otra()
  await hasta('el aviso', async () => (await otra.evaluar('document.body.textContent')).includes('ya está abierta'))
  ok('la segunda ventana avisa y no toca nada', !(await otra.evaluar(`document.querySelectorAll('.fila').length`)))
  await otra.captura(join(capturas, '50-segunda-ventana.png'))
  const oculta = () => app.evaluar('document.hidden')
  ok('a la vista, se mueve', !(await oculta()))
  // Con una sola: si se ordena a las dos a la vez, Windows deja a veces una sin minimizar (3 de 75).
  otra.soltar()
  ventana('cerrar-otra')
  // Varias veces: un fallo que va y viene no se ve a la primera.
  for (let i = 0; i < 5; i++) {
    ventana('minimizar')
    await hasta('que se entere de que está minimizada', oculta)
    ventana('restaurar')
    await hasta('que se entere de que ha vuelto', async () => !(await oculta()))
  }
  ok('minimizada, se para; al volver, sigue', true)
  await espera(500)
  ok('y no ha perdido nada', await cuantos('.fila'))
  await captura('51-restaurada')
  await app.evaluar('window.marca = 1')
  await app.tecla('r', { ctrl: true })
  await espera(1500)
  ok('Ctrl+R no recarga', (await app.evaluar('window.marca')) === 1)
}

/** Lo de la 1.0 que depende del sistema, desde cero y como lo haría una persona. */
async function novedades() {
  await elegirIdioma()
  await pulsar('button', 'Empezar de cero')
  // Recién abierto, el tour se está colocando y el clic caería al lado.
  await espera(2000)
  await pulsar('.tour button', 'Saltar')
  await espera(800)

  await ir('Listas')
  await pulsar('.plantillas button')
  await pulsar('dialog .boton-principal', 'Crear lista')
  await ver('form.anadir input')
  for (const n of ['Una con ñ', 'Otra «rara» 🙂']) {
    await escribir('form.anadir input', n)
    await pulsar('form.anadir .boton-principal')
    await hasta(n, async () => (await app.evaluar(`document.querySelector('main').textContent`)).includes(n))
  }
  const { elemento, lista } = volcado(join(DATOS, 'lumbre.db'))
  ok('crear una lista y añadir', lista.length === 1 && elemento.length === 2, JSON.stringify(elemento.map((e) => e[2])))
  await captura('60-lista')

  await ir('Ajustes')
  await pulsar('main .credito a')
  await hasta('el aviso con el enlace', async () => (await app.evaluar('document.body.textContent')).includes('Copiar enlace'))
  await captura('61-enlace')
  const abierto = WINDOWS
    ? () => spawnSync('powershell', ['-NoProfile', '-Command', `Get-CimInstance Win32_Process | Where-Object { $_.Name -ne 'powershell.exe' -and $_.Name -ne 'node.exe' -and $_.CommandLine -match 'open-meteo\\.com' } | Select-Object -ExpandProperty Name`], { encoding: 'utf8' }).stdout.trim()
    : () => readFileSync('/tmp/xdg-open.txt', 'utf8').includes('open-meteo.com') && 'xdg-open'
  // Que falle esto no corta lo demás.
  const navegador = await hasta('el navegador', abierto, 30000).catch(() => '')
  ok('el enlace se abre en el navegador', Boolean(navegador), navegador.replaceAll(/\s+/g, ' '))
  if (WINDOWS) {
    spawnSync('taskkill', ['/F', '/T', '/IM', 'msedge.exe'])
    ventana('restaurar')
  }

  await pulsar('main button', 'Conectar un calendario')
  await escribir('dialog input[type=password]', ENLACE)
  await escribir('dialog input[maxlength="60"]', 'Inventado')
  await pulsar('dialog .boton-principal', 'Conectar')
  await hasta('la conexión', async () => (await app.evaluar('document.body.textContent')).includes('ya está en tu calendario'), 30000).catch(async (e) => { throw new Error(`${e.message} ${await texto('dialog .error')}`) })
  ok('conecta y descarga un calendario', google.veces >= 1 && readdirSync(join(DATOS, 'google')).some((a) => a.endsWith('.ics')), `${google.veces} descargas`)
  if (WINDOWS) ok('el enlace está en el Administrador de credenciales', credenciales().includes('Lumbre de prueba'))
  ok('y en ningún archivo de Lumbre', !conElSecreto(DATOS).length, conElSecreto(DATOS).join())
  await ir('Calendario')
  await hasta('su evento', async () => (await app.evaluar(`document.querySelector('main').textContent`)).includes('Reunión inventada ñ'))
  ok('el evento sale en el calendario', true)
  await captura('62-calendario')

  // En Windows, donde se abre el diálogo: así la carpeta está a la vista.
  const otra = WINDOWS ? join(homedir(), 'Documents', 'novedades-segunda') : `${DATOS}-segunda`
  mkdirSync(otra, { recursive: true })
  await ir('Ajustes')
  if (WINDOWS) {
    // La ventana de Windows, manejada desde fuera.
    await pulsar('main button', 'Elegir una segunda carpeta')
    const r = spawnSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', fileURLToPath(new URL('elegir-carpeta.ps1', import.meta.url)), otra, join(capturas, '63-elegir-carpeta.png')], { encoding: 'utf8', timeout: 60000 })
    console.log(`      ${(r.stdout + r.stderr).trim().replaceAll(/\s+/g, ' ').slice(0, 400)}`)
    ok('la carpeta se elige en la ventana de Windows', r.status === 0)
    // Si no, se sigue sin la ventana, para saber al menos si las copias van bien.
    if (r.status === 0) {
      await hasta('la carpeta elegida', async () => (await texto('[role=alertdialog] .ruta')).includes('segunda'))
      await pulsar('[role=alertdialog] button', 'Usar esta carpeta')
    } else await pedir('usar_segunda', { ruta: otra })
  } else await pedir('usar_segunda', { ruta: otra })
  await hasta('la primera copia', () => readdirSync(otra).some((a) => a.endsWith('.db')), 30000)
  await pulsar('main button', 'Copiar ahora')
  const copias = (c) => readdirSync(c).filter((a) => a.endsWith('.db')).sort()
  await hasta('las dos carpetas iguales', () => copias(otra).length >= 2 && copias(otra).join() === copias(join(DATOS, 'copias')).join(), 30000)
  ok('segunda carpeta: marcada y con las mismas copias, byte a byte', existsSync(join(otra, 'lumbre-copias.txt')) && copias(otra).every((c) => readFileSync(join(otra, c)).equals(readFileSync(join(DATOS, 'copias', c)))), copias(otra).join())
  ok('el enlace tampoco está en las copias', !conElSecreto(otra).length)
  await captura('64-segunda-carpeta')

  // Otra vez con Lumbre cerrada, cuando Windows deja leerlo todo: aquí, lo que no se pueda leer también es un fallo.
  await app.cerrar()
  app = null
  const todo = [DATOS, otra].flatMap((c) => readdirSync(c, { recursive: true }).map((a) => join(c, a))).filter((a) => statSync(a).isFile())
  const con = todo.filter((a) => ['utf8', 'utf16le'].some((c) => readFileSync(a).includes(Buffer.from('private-0123456789abcdef', c))))
  ok('con Lumbre cerrada, el enlace no está en ningún archivo', todo.length > 3 && !con.length, con.join() || `${todo.length} archivos`)
}
const credenciales = () => spawnSync('cmdkey', ['/list'], { encoding: 'latin1' }).stdout
/** Los archivos que llevan dentro el enlace secreto, también en UTF-16. */
const conElSecreto = (carpeta) => readdirSync(carpeta, { recursive: true }).map((a) => join(carpeta, a)).filter((a) => {
  try { const t = readFileSync(a); return ['utf8', 'utf16le'].some((c) => t.includes(Buffer.from('private-0123456789abcdef', c))) } catch { return false }
})

/** Al abrir otra vez: el enlace sigue en el llavero, y al quitar el calendario se borra. */
async function novedadesDespues() {
  await ver('main', 60000)
  await espera(2500)
  await ir('Ajustes')
  const antes = google.veces ?? 0
  await pulsar('main button', 'Actualizar ahora')
  await hasta('otra descarga', () => (google.veces ?? 0) > antes)
  ok('tras cerrar y abrir, el enlace sigue en el llavero', true)
  const { calendarios } = await pedir('cargar')
  await pedir('quitar_google', { id: calendarios[0].id, aunqueQuede: false })
  if (WINDOWS) ok('al quitarlo se borra del Administrador de credenciales', !credenciales().includes('Lumbre de prueba'))
  ok('y se borra lo descargado', !readdirSync(join(DATOS, 'google')).some((a) => a.endsWith('.ics')))
  ok('las listas siguen', volcado(join(DATOS, 'lumbre.db')).elemento.length === 2)
}

const FASES = { novedades, 'novedades-despues': novedadesDespues, vieja, abierta, actualizada, 'otra-vez': otraVez, 'sin-migrar': sinMigrar, primera, segunda, ventanas }
try {
  await FASES[fase]()
} catch (e) {
  ok(fase, false, e.message)
  if (app) await captura(`fallo-${fase}`).catch(() => undefined)
}
await app?.cerrar().catch((e) => ok('se cierra', false, e.message))
console.log(fallos ? `${fallos} fallos en «${fase}»` : `«${fase}»: todo bien`)
process.exit(fallos ? 1 : 0)
