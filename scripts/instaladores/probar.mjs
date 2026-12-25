// Prueba la app instalada como la usaría alguien. Solo en una máquina de usar y tirar: escribe en la carpeta de datos de verdad.
//   node probar.mjs primera|segunda|actualizada|ventanas carpeta-de-capturas
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { abrir, espera, hasta, ventana, WINDOWS } from './conducir.mjs'

if (process.env.GITHUB_ACTIONS !== 'true') {
  console.error('Esto borra y crea datos de Lumbre: solo se ejecuta en GitHub Actions.')
  process.exit(1)
}
const [fase, capturas] = process.argv.slice(2)
mkdirSync(capturas, { recursive: true })
const DATOS = WINDOWS ? join(process.env.LOCALAPPDATA, 'io.github.gecasas.lumbre') : join(homedir(), '.local/share/io.github.gecasas.lumbre')

let fallos = 0
const ok = (que, bien, detalle = '') => {
  if (!bien) fallos++
  console.log(`${bien ? 'bien ' : 'FALLA'} ${que}${detalle && ` · ${detalle}`}`)
}

if (fase === 'primera') ok('antes de abrir no hay datos', !existsSync(join(DATOS, 'lumbre.db')))
const inicio = Date.now()
const app = await abrir()
const cuantos = (selector) => app.evaluar(`document.querySelectorAll(${JSON.stringify(selector)}).length`)
const texto = (selector) => app.evaluar(`document.querySelector(${JSON.stringify(selector)})?.textContent ?? ''`)
const ver = (selector, ms) => hasta(selector, () => cuantos(selector), ms)
/** Pulsa en el centro de un elemento, cuando está quieto y dentro de la ventana. */
async function pulsar(selector, contiene = '') {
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
  await app.clic(sitio.x, sitio.y)
}
const captura = async (nombre) => process.env.SIN_CAPTURAS || app.captura(join(capturas, `${nombre}.png`))
const ir = async (seccion) => { await app.evaluar('scrollTo(0, 0)'); await espera(400); await pulsar('.boton-menu'); await pulsar('.menu-opcion', seccion); await espera(300) }

async function primera() {
  await ver('.bienvenida', 60000)
  console.log(`      abierta en ${Date.now() - inicio} ms, con el arranque de la prueba`)
  ok('arranca vacía, con la bienvenida', !(await cuantos('.fila')) && !(await cuantos('.boton-menu')))
  console.log(`      ventana ${await app.evaluar('`${innerWidth}×${innerHeight}, a ${devicePixelRatio}`')}`)
  ok('cabe sin desplazar', await app.evaluar('document.documentElement.scrollHeight <= innerHeight + 1'))
  await captura('00-bienvenida')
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
    const malas = [...todo.matchAll(/.{0,30}(germ[aá]n(?!i)|gecasas|casas gil|\\/home\\/|[a-z]:\\\\\\\\users|@gmail|datosDePrueba|ejemplo=).{0,30}/gi)].map((m) => m[0])
    return { archivos: leidos.join(), letras: todo.length, malas }
  })()`)
  ok('dentro no hay nombres, rutas ni datos de ejemplo', servido.letras > 400000 && servido.archivos.includes('PanelSecreto') && !servido.malas.length, `${servido.archivos}, ${servido.letras} letras ${servido.malas.join(' | ')}`)

  await pulsar('button', 'Usar una plantilla')
  await ver('.plantilla')
  await captura('01-plantilla')
  await pulsar('.plantilla .boton-principal')
  await ver('.tour')
  const titulos = []
  for (let i = 1; i <= 8; i++) {
    await hasta(`el paso ${i}`, async () => (await texto('.tour footer .suave')) === `${i} de 8`)
    await espera(900)
    titulos.push(await texto('.tour h2'))
    await captura(`1${i}-tour`)
    if (i === 8) break
    await pulsar('.tour .boton-principal', 'Siguiente')
  }
  ok('los ocho pasos del tour', titulos.join() === 'Tu día,Tus hábitos,Cómo estás,Seguimiento,Cuando pueda,Cómo vas,El menú,Un secreto', titulos.join())
  if (await cuantos('.tour-faro')) {
    const f = await app.evaluar(`(() => { const c = document.querySelector('.tour-faro').getBoundingClientRect(); return { x: c.x + c.width / 2, y: c.y + c.height / 2 } })()`)
    for (let i = 0; i < 3; i++) await app.clic(f.x, f.y)
  }
  else { console.log('      el faro no cabe: con el atajo'); await app.tecla('f', { ctrl: true, mayus: true }) }
  await ver('.secreto')
  ok('el secreto se abre y el tour acaba', !(await cuantos('.tour')))
  await captura('20-secreto')
  await app.tecla('Escape')
  await hasta('que se cierre el panel', async () => !(await cuantos('.secreto')))
  await app.tecla('f', { ctrl: true, mayus: true })
  await ver('.secreto')
  await app.tecla('Escape')
  ok('el atajo funciona', true)

  await pulsar('.fila-marca')
  await hasta('el hábito marcado', () => cuantos('.fila-marca[aria-pressed=true]'))
  await espera(1500)
  await captura('21-marcado')
  const fuera = await app.evaluar(`[...new Set(performance.getEntriesByType('resource').map((e) => new URL(e.name).host))].filter((h) => !h.endsWith('localhost'))`)
  ok('la única conexión es con Open-Meteo', fuera.every((h) => h.endsWith('open-meteo.com')), fuera.join())
}

async function segunda() {
  await ver('.fila', 60000)
  await espera(2000)
  ok('no vuelven a salir la bienvenida ni el tour', !(await cuantos('.bienvenida')) && !(await cuantos('.tour')))
  ok('sigue todo', (await cuantos('.fila-marca')) === 2 && (await cuantos('.fila-marca[aria-pressed=true]')) === 1)
  await captura(`30-${fase}`)
}

async function actualizada() {
  await segunda()
  const copias = readdirSync(join(DATOS, 'copias'))
  ok('hay copia de antes de actualizar', copias.filter((c) => c.startsWith('antes-de-actualizar')).length === 1, copias.join())
  ok('anota la versión nueva', readFileSync(join(DATOS, 'version'), 'utf8') === process.env.VERSION, process.env.VERSION)
  await ir('Ajustes')
  await hasta('la copia en la lista', async () => (await texto('main')).includes('Antes de actualizar la app'))
  await pulsar('button', 'Exportar en JSON')
  const ruta = await hasta('la exportación', () => texto('.ruta'))
  ok('exporta en Documentos', existsSync(ruta) && readFileSync(ruta, 'utf8').includes('Hacer ejercicio'), ruta)
  if (!WINDOWS) ok('la exportación y los datos, solo para su dueño', [DATOS, join(ruta, '..')].every((r) => (statSync(r).mode & 0o077) === 0))
  await captura('40-ajustes')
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
  // PROVISIONAL: las dos ventanas a la vez, para ver si es eso lo que falla.
  for (let i = 0; i < 25; i++) {
    ventana('minimizar')
    console.log(`      doble ${i} oculta=${await oculta()}`)
    ventana('restaurar')
  }
  otra.soltar()
  ventana('cerrar-otra')
  // Varias veces: un fallo que va y viene no se ve a la primera.
  for (let i = 0; i < 25; i++) {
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

const FASES = { primera, segunda, actualizada, ventanas }
try {
  await FASES[fase]()
} catch (e) {
  ok(fase, false, e.message)
  await captura(`fallo-${fase}`).catch(() => undefined)
}
await app.cerrar().catch((e) => ok('se cierra', false, e.message))
console.log(fallos ? `${fallos} fallos en «${fase}»` : `«${fase}»: todo bien`)
process.exit(fallos ? 1 : 0)
