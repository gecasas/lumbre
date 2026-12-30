// Hace las capturas del README con la app compilada (`npm run compilar:medir`) y los datos inventados de `datos.py`.
//   node hacer.mjs guion.json carpeta
// Cada captura: { nombre, datos, escena, sitio, color, estilo, pasos, corte, cuadros }. Necesita WebKitWebDriver y una pantalla,
// aunque sea de mentira (Xvfb). La app se busca donde la deja el .deb y siempre abre una copia de los datos.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { abrir, espera, hasta } from '../instaladores/conducir.mjs'

const [guion, carpeta] = process.argv.slice(2)
mkdirSync(carpeta, { recursive: true })
for (const c of JSON.parse(readFileSync(guion, 'utf8'))) {
  const datos = join(tmpdir(), `lumbre-captura-${process.pid}`)
  rmSync(datos, { recursive: true, force: true })
  cpSync(c.datos, datos, { recursive: true })
  const base = new DatabaseSync(join(datos, 'lumbre.db'))
  for (const [clave, valor] of Object.entries(c.ajustes ?? {})) base.prepare('INSERT OR REPLACE INTO ajuste VALUES (?, ?)').run(clave, valor)
  base.close()
  Object.assign(process.env, { LUMBRE_DATOS: datos, LUMBRE_ESCENA: c.escena })
  const app = await abrir()
  try {
    await hasta('la app', () => app.evaluar(`!!document.querySelector('.bloque, .paisaje canvas')`))
    // El botón de desarrollo no está en la app de verdad.
    await hasta('el botón de desarrollo', () => app.evaluar(`(() => { const b = document.querySelector('.panel-abrir'); if (b) b.style.display = 'none'; return !!b })()`))
    await espera(1200)
    for (const [que, a, b] of c.pasos ?? []) {
      if (que === 'espera') await espera(a)
      else if (que === 'bajar') await app.evaluar(`(() => { const e = document.querySelector(${JSON.stringify(a)}); scrollTo({ top: e.getBoundingClientRect().top + scrollY - ${b ?? 0}, behavior: 'instant' }) })()`)
      else if (que === 'atajo') await app.tecla(a, { ctrl: true, mayus: true })
      else if (que === 'seccion') {
        await app.evaluar(`document.querySelector('.boton-menu').click()`)
        await espera(500)
        await app.evaluar(`document.querySelectorAll('dialog[open] nav button')[${a}].click()`)
        await espera(400)
      } else if (que === 'js') await app.evaluar(a)
      else {
        const p = await hasta(`${a} ${b ?? ''}`, () => app.evaluar(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(a)})].find((e) => (e.textContent + (e.ariaLabel ?? '')).includes(${JSON.stringify(b ?? '')})); if (!e) return null; e.scrollIntoView({ block: 'nearest', behavior: 'instant' }); const c = e.getBoundingClientRect(); return [c.x + c.width / 2, c.y + c.height / 2] })()`))
        await app.clic(...p)
      }
      await espera(500)
    }
    if (c.cuadros) {
      // El paisaje, píxel a píxel y sin escalar: un fotograma cada vez que el motor pinta.
      const { n, cada = 85, antes = '' } = c.cuadros
      const fotos = []
      while (fotos.length < n) fotos.push(...await app.evaluar(`new Promise((fin) => { const l = document.querySelector('.paisaje canvas'); const f = []; let i = ${fotos.length}; const antes = () => { ${antes} }; antes(); const t = setInterval(() => { f.push(l.toDataURL()); if (f.length === 24) { clearInterval(t); fin(f) } i++; antes() }, ${cada}) })`))
      mkdirSync(join(carpeta, c.nombre), { recursive: true })
      fotos.slice(0, n).forEach((f, i) => writeFileSync(join(carpeta, c.nombre, `${String(i).padStart(4, '0')}.png`), Buffer.from(f.split(',')[1], 'base64')))
    } else await app.captura(join(carpeta, `${c.nombre}.png`))
    console.log('hecha', c.nombre)
  } catch (e) { console.log('FALLA', c.nombre, e.message); await app.captura(join(carpeta, `${c.nombre}-fallo.png`)).catch(() => {}) } finally { await app.cerrar(); rmSync(datos, { recursive: true, force: true }) }
}
