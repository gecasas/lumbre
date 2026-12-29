import { expect, it } from 'vitest'
import { crearDatosTauri } from './tauri'

it('guarda en el orden en que se pide, aunque la primera tarde más, y un fallo no atasca la cola', async () => {
  const hechas: unknown[] = []
  const datos = crearDatosTauri(async <T>(_: string, d?: Record<string, unknown>) => {
    await new Promise((listo) => setTimeout(listo, d!.valor === 100 ? 20 : 0))
    // Rust rechaza con un texto, no con un `Error`.
    // eslint-disable-next-line @typescript-eslint/only-throw-error
    if (d!.valor === 200) throw 'Base de datos: no'
    hechas.push(d!.valor)
    return undefined as T
  })
  const [, segunda] = await Promise.allSettled([100, 200, 300].map((v) => datos.marcar(1, '2026-12-23', v)))
  expect(hechas).toEqual([100, 300])
  expect(segunda).toMatchObject({ status: 'rejected', reason: new Error('Base de datos: no') })
})

it('abrir una página no hace esperar a lo que se guarda', async () => {
  const datos = crearDatosTauri(<T>(orden: string) => (orden === 'abrir_enlace' ? new Promise<T>(() => {}) : Promise.resolve(undefined as T)))
  void datos.abrirEnlace('https://a.es/')
  await expect(datos.marcar(1, '2026-12-23', 100)).resolves.toBeUndefined()
})
