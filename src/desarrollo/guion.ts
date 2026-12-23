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
  | ['espera', number]
  | ['leer', string]
  /** Milisegundos desde el clic hasta que el cambio está en pantalla, varias veces. */
  | ['medir', string, number, string?]
  | ['bajar', number]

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
        case 'bajar': scrollTo(0, paso[1]); await pausa(200); break
        case 'leer': anotar({ leer: paso[1], hay: [...document.querySelectorAll(paso[1])].map((e) => `${e.getAttribute('aria-label') ?? ''} ${e instanceof HTMLInputElement ? e.value : e.textContent}`.trim()) }); break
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
