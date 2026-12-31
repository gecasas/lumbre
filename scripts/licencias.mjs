// Junta en un archivo las licencias de todo lo ajeno que va dentro de los instaladores: lo que se compila en cada
// sistema, la web, las fuentes y las piezas del instalador de Windows.
//   npm run licencias                  rehace src-tauri/licencias/TERCEROS.txt
//   npm run licencias -- --comprobar   falla si no está al día
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const raiz = fileURLToPath(new URL('..', import.meta.url))
const SALIDA = join(raiz, 'src-tauri/licencias/TERCEROS.txt')
const SIN_TEXTO = join(raiz, 'src-tauri/licencias/sin-texto')
const leer = (...ruta) => readFileSync(join(...ruta), 'utf8').replaceAll('\r\n', '\n').replaceAll(/[ \t]+$/gm, '').trim()

/** Lo que llega al programa en Linux y en Windows. Lo que solo ayuda a compilar no se reparte. */
function deRust() {
  const vistos = new Map()
  for (const sistema of ['x86_64-unknown-linux-gnu', 'x86_64-pc-windows-msvc']) {
    const m = JSON.parse(execFileSync('cargo', ['metadata', '--format-version', '1', '--locked', '--filter-platform', sistema, '--manifest-path', join(raiz, 'src-tauri/Cargo.toml')], { maxBuffer: 1 << 28, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }))
    const paquetes = new Map(m.packages.map((p) => [p.id, p]))
    const nodos = new Map(m.resolve.nodes.map((n) => [n.id, n]))
    const pila = [m.resolve.root]
    const suyos = new Set(pila)
    while (pila.length)
      for (const d of nodos.get(pila.pop()).deps)
        if (!suyos.has(d.pkg) && d.dep_kinds.some((k) => k.kind === null)) { suyos.add(d.pkg); pila.push(d.pkg) }
    for (const id of suyos) if (id !== m.resolve.root) vistos.set(id, paquetes.get(id))
  }
  return [...vistos.values()].map((p) => ({ nombre: p.name, version: p.version, licencia: p.license, carpeta: dirname(p.manifest_path), sitio: `https://crates.io/crates/${p.name}/${p.version}` }))
}

function deLaWeb() {
  const { packages } = JSON.parse(leer(raiz, 'package-lock.json'))
  return Object.entries(packages).filter(([ruta, p]) => ruta && !p.dev && !p.optional).map(([ruta, { version }]) => {
    const nombre = ruta.replace(/^.*node_modules\//, '')
    return { nombre, version, licencia: JSON.parse(leer(raiz, ruta, 'package.json')).license, carpeta: join(raiz, ruta), sitio: `https://www.npmjs.com/package/${nombre}/v/${version}` }
  })
}

/** Los que no traen el texto de su licencia: se ha copiado de su repositorio o es el de siempre, que está en otro. */
const PRESTADO = { 'alloc-stdlib': 'alloc-stdlib.txt', 'webview2-com': 'webview2-com.txt', 'webview2-com-sys': 'webview2-com.txt', 'webview2-com-macros': 'webview2-com.txt', dlopen2: 'dlopen2.txt', dlopen2_derive: 'dlopen2.txt', 'libappindicator-sys': 'libappindicator-sys.txt' }
const MPL = leer(raiz, 'node_modules/ical.js/LICENSE')
function textos({ nombre, licencia, carpeta }) {
  const suyos = readdirSync(carpeta).filter((a) => /^(licen[cs]e|copying|notice|unlicense|copyright)/i.test(a) && /(^[^.]+|\.(txt|md|mit|apache|bsd|zlib)|-[\d.]+)$/i.test(a)).sort().map((a) => leer(carpeta, a))
  if (suyos.length) return suyos
  if (PRESTADO[nombre]) return [leer(SIN_TEXTO, PRESTADO[nombre])]
  if (licencia === 'MPL-2.0') return [MPL]
  throw new Error(`${nombre} no trae el texto de su licencia (${licencia}). Cópialo de su repositorio en ${SIN_TEXTO}.`)
}

const FUENTES = [['Instrument Sans', 'OFL-instrumentsans.txt'], ['Newsreader', 'OFL-newsreader.txt'], ['Rubik', 'OFL-rubik.txt']].map(([nombre, a]) => ({ nombre, version: '', licencia: 'OFL-1.1', textos: [leer(raiz, 'src/fuentes', a)], sitio: 'https://fontsource.org' }))
const DEL_INSTALADOR = [
  { nombre: 'NSIS (Windows installer only)', version: '', licencia: 'Zlib', textos: [leer(SIN_TEXTO, 'nsis.txt')], sitio: 'https://nsis.sourceforge.io' },
  { nombre: 'nsis-tauri-utils (Windows installer only)', version: '', licencia: 'MIT OR Apache-2.0', textos: [leer(SIN_TEXTO, 'nsis-tauri-utils.txt')], sitio: 'https://github.com/tauri-apps/nsis-tauri-utils' },
]

const grupos = [
  ['Web libraries and fonts / Bibliotecas de la web y fuentes', [...deLaWeb(), ...FUENTES]],
  ['Rust libraries / Bibliotecas de Rust', [...deRust(), { nombre: 'Rust standard library', version: '', licencia: 'MIT OR Apache-2.0', textos: [leer(SIN_TEXTO, 'rust.txt')], sitio: 'https://github.com/rust-lang/rust' }]],
  ['Installer / Instalador', DEL_INSTALADOR],
]
const RAYA = '='.repeat(78)
const numeros = new Map()
const lineas = []
for (const [titulo, lista] of grupos) {
  lineas.push('', RAYA, titulo, RAYA, '')
  for (const p of lista.sort((a, b) => (a.nombre + a.version < b.nombre + b.version ? -1 : 1))) {
    const suyos = (p.textos ?? textos(p)).map((t) => { if (!numeros.has(t)) numeros.set(t, numeros.size + 1); return numeros.get(t) })
    lineas.push(`${p.nombre}${p.version && ` ${p.version}`} · ${p.licencia} · [${[...new Set(suyos)].join(', ')}]`, `    ${p.sitio}`)
  }
}
const todo = `THIRD-PARTY SOFTWARE IN LUMBRE / SOFTWARE DE TERCEROS EN LUMBRE

Lumbre itself is under the MIT licence. This file lists everything made by others that
its installers contain, with a link to its source code and the number of its licence text,
below. Where there is a choice of licences, any of them applies. The libraries under the
Mozilla Public License 2.0 are used unmodified: their source code is at the link.
The database is SQLite (https://sqlite.org), in the public domain.

Lumbre tiene licencia MIT. Aquí está todo lo ajeno que llevan sus instaladores, con el
enlace a su código fuente y el número del texto de su licencia, más abajo. Donde hay varias
licencias, vale cualquiera. Las bibliotecas con la Mozilla Public License 2.0 se usan sin
modificar: su código fuente está en el enlace. La base de datos es SQLite, de dominio público.
${lineas.join('\n')}

${RAYA}
Licence texts / Textos de las licencias
${RAYA}
${[...numeros].map(([t, n]) => `\n[${n}] ${'-'.repeat(72)}\n\n${t}\n`).join('')}`

if (process.argv.includes('--comprobar')) {
  if (!existsSync(SALIDA) || leer(SALIDA) !== todo.trim()) { console.error('Las licencias no están al día: npm run licencias'); process.exit(1) }
  console.log('Las licencias están al día.')
} else {
  writeFileSync(SALIDA, `${todo.trim()}\n`)
  console.log(`${grupos.map(([t, l]) => `${t}: ${l.length}`).join('\n')}\n${numeros.size} textos, ${Math.round(todo.length / 1024)} KB`)
}
