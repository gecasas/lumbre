/**
 * Solo en la compilación `medir`: maneja la app desde `LUMBRE_ESCENA` para probarla en WebKit de verdad.
 * `guion=[["clic","Añadir"],["escribir",".formulario input","Leer"],["espera",300],["leer",".fila-nombre"]]`
 */
type Paso =
  /** Un botón, opción o casilla por su texto o etiqueta, y opcionalmente dentro de qué. */
  | ['clic', string, string?]
  | ['escribir', string, string]
  /** Como elegir un archivo: `[selector, nombre, contenido]`. */
  | ['archivo', string, string, string]
  /** Aprieta un botón esos milisegundos y lo suelta. */
  | ['mantener', string, number, string?]
  | ['espera', number]
  | ['leer', string]
  /** Milisegundos desde el clic hasta que el cambio está en pantalla, varias veces. */
  | ['medir', string, number, string?]
  | ['bajar', number]
  /** Clics en un punto, contado desde la esquina de un elemento: `[selector, x, y, veces]`. */
  | ['pulsar', string, number, number, number]
  /** Dónde está cada uno, para llevar allí un ratón de verdad. */
  | ['donde', string]
  /** Cuánto tarda cada fotograma durante esos milisegundos. */
  | ['cuadros', number]
  /** Con Ctrl y Mayús. */
  | ['atajo', string]
  /** De un elemento a otro con el puntero, y si hace falta agarrado de otro punto: `[desde, hasta, dx, dy]` desde su esquina. */
  | ['arrastrar', string, string, number?, number?]

const PULSABLE = 'button, label, a, [role="gridcell"], summary'
const pausa = (ms: number) => new Promise((r) => setTimeout(r, ms))
const enPantalla = () => new Promise<void>((r) => requestAnimationFrame(() => setTimeout(r)))

function buscar(texto: string, dentro?: string): HTMLElement {
  const raices = dentro ? [...document.querySelectorAll(dentro)] : [document.querySelector('dialog[open]') ?? document.body]
  for (const raiz of raices)
    for (const e of raiz.querySelectorAll<HTMLElement>(PULSABLE))
      if ((e.getAttribute('aria-label') ?? e.textContent).trim().startsWith(texto)) return e
  throw new Error(`No encuentro «${texto}»`)
}

export async function ejecutarGuion(texto: string, anotar: (datos: object) => void): Promise<void> {
  for (const paso of JSON.parse(texto) as Paso[]) {
    try {
      switch (paso[0]) {
        case 'clic': buscar(paso[1], paso[2]).click(); await pausa(120); break
        case 'espera': await pausa(paso[1]); break
        case 'mantener': {
          const boton = buscar(paso[1], paso[3])
          const { left, top, width, height } = boton.getBoundingClientRect()
          const donde = { bubbles: true, isPrimary: true, button: 0, clientX: left + width / 2, clientY: top + height / 2 }
          boton.dispatchEvent(new PointerEvent('pointerdown', donde))
          await pausa(paso[2])
          boton.dispatchEvent(new PointerEvent('pointerup', donde))
          boton.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }))
          await pausa(120)
          break
        }
        case 'pulsar': {
          const e = document.querySelector<HTMLElement>(paso[1])!
          const { left, top } = e.getBoundingClientRect()
          for (let i = 0; i < paso[4]; i++) {
            e.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: left + paso[2], clientY: top + paso[3] }))
            await pausa(120)
          }
          break
        }
        case 'atajo': dispatchEvent(new KeyboardEvent('keydown', { key: paso[1], ctrlKey: true, shiftKey: true, cancelable: true })); await pausa(200); break
        case 'bajar': scrollTo(0, paso[1]); await pausa(200); break
        case 'leer': anotar({ leer: paso[1], hay: [...document.querySelectorAll(paso[1])].map((e) => `${e.getAttribute('aria-label') ?? ''} ${e instanceof HTMLInputElement ? e.value : e.textContent}`.trim()) }); break
        case 'donde': anotar({ donde: paso[1], hay: [...document.querySelectorAll(paso[1])].slice(0, 200).map((e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round) }) }); break
        case 'cuadros': {
          const ms: number[] = []
          const lentos: [number, number][] = []
          const fin = performance.now() + paso[1]
          for (let antes = performance.now(); antes < fin;) {
            const ahora = await new Promise<number>((r) => requestAnimationFrame(r))
            ms.push(ahora - antes)
            if (ahora - antes > 45) lentos.push([Date.now(), Math.round(ahora - antes)])
            antes = ahora
          }
          ms.sort((a, b) => a - b)
          anotar({ cuadros: ms.length, mediana: Math.round(ms[ms.length >> 1]!), p95: Math.round(ms[Math.floor(ms.length * 0.95)]!), peor: Math.round(ms.at(-1)!), pagina: Math.round(scrollY), lentos })
          break
        }
        case 'arrastrar': {
          const [de, a] = [paso[1], paso[2]].map((x) => document.querySelector<HTMLElement>(x)!.getBoundingClientRect()) as [DOMRect, DOMRect]
          const [x0, y0] = [de.left + (paso[3] ?? de.width / 2), de.top + (paso[4] ?? de.height / 2)]
          const lanzar = (tipo: string, x: number, y: number) => (document.elementFromPoint(x, y) ?? document.body).dispatchEvent(new PointerEvent(tipo, { bubbles: true, button: 0, clientX: x, clientY: y }))
          lanzar('pointerdown', x0, y0)
          for (let i = 1; i <= 5; i++) {
            lanzar('pointermove', x0 + ((a.left + a.width / 2 - x0) * i) / 5, y0 + ((a.top + a.height / 2 - y0) * i) / 5)
            await enPantalla()
          }
          lanzar('pointerup', a.left + a.width / 2, a.top + a.height / 2)
          await pausa(200)
          break
        }
        case 'escribir': {
          const e = document.querySelector<HTMLInputElement | HTMLTextAreaElement>(paso[1])!
          // React guarda su propio valor: hay que escribir por debajo para que se entere.
          Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e) as object, 'value')!.set!.call(e, paso[2])
          e.dispatchEvent(new Event('input', { bubbles: true }))
          await pausa(80)
          break
        }
        case 'archivo': {
          const d = new DataTransfer()
          d.items.add(new File([paso[3]], paso[2], { type: 'application/json' }))
          const e = document.querySelector<HTMLInputElement>(paso[1])!
          e.files = d.files
          e.dispatchEvent(new Event('change', { bubbles: true }))
          await pausa(200)
          break
        }
        case 'medir': {
          const ms: number[] = []
          for (let i = 0; i < paso[2]; i++) {
            const antes = performance.now()
            buscar(paso[1], paso[3]).click()
            await enPantalla()
            ms.push(performance.now() - antes)
            await pausa(60)
          }
          ms.sort((a, b) => a - b)
          anotar({ medir: paso[1], mediana: Math.round(ms[ms.length >> 1]!), peor: Math.round(ms.at(-1)!) })
        }
      }
    } catch (e) {
      anotar({ fallo: String(e), paso })
    }
  }
}
