// Cuánto cuesta ver cada evento del paisaje, con el tiempo real de Málaga de 2022 a 2025. De aquí sale `docs/TROFEOS.md`.
//   node scripts/simular-paisaje.mjs [personas por perfil] [años]
// Descarga los datos de Open-Meteo una sola vez, a `.prueba/`. No toca ningún dato de la app.
import { fork } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const raiz = fileURLToPath(new URL('..', import.meta.url))
const archivo = `${raiz}.prueba/tiempo-malaga.json`
const PERFILES = ['aratos', 'puesto']

if (process.send) {
  const vite = await createServer({ root: raiz, configFile: false, server: { middlewareMode: true, watch: null, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' })
  const { vivir } = await vite.ssrLoadModule('/src/desarrollo/simularPaisaje.ts')
  const real = JSON.parse(readFileSync(archivo, 'utf8'))
  process.on('message', ({ perfil, semilla, dias }) => process.send({ perfil, ...vivir(real, perfil, semilla, dias) }))
  process.on('disconnect', () => process.exit(0))
  process.send('listo')
} else {
  const [personas, anos] = [Number(process.argv[2] ?? 120), Number(process.argv[3] ?? 6)]
  if (!existsSync(archivo)) {
    mkdirSync(`${raiz}.prueba`, { recursive: true })
    const r = await (await fetch('https://historical-forecast-api.open-meteo.com/v1/forecast?latitude=36.72&longitude=-4.42&start_date=2022-01-01&end_date=2025-12-31&hourly=weather_code,wind_speed_10m&timezone=Europe%2FMadrid')).json()
    writeFileSync(archivo, JSON.stringify({ desde: '2022-01-01', codigos: r.hourly.weather_code, viento: r.hourly.wind_speed_10m }))
  }
  const cola = PERFILES.flatMap((perfil, p) => Array.from({ length: personas }, (_, i) => ({ perfil, semilla: 1000 * p + i + 1, dias: Math.round(anos * 365.25) })))
  const hechas = []
  const obreros = Math.max(1, Math.min(8, availableParallelism() - 3))
  await Promise.all(Array.from({ length: obreros }, () => new Promise((acabar, mal) => {
    const h = fork(fileURLToPath(import.meta.url), { stdio: ['ignore', 'inherit', 'inherit', 'ipc'] })
    h.on('error', mal)
    h.on('exit', (c) => (c ? mal(new Error(`Un proceso ha fallado (${c})`)) : acabar()))
    h.on('message', (m) => {
      if (m !== 'listo') hechas.push(m)
      const otra = cola.shift()
      if (otra) h.send(otra)
      else h.disconnect()
    })
  })))
  const ids = [...new Set(hechas.flatMap((h) => Object.keys(h.primera)))]
  const mediana = (l) => l.sort((a, b) => a - b)[l.length >> 1]
  const filas = ids.map((id) => {
    const de = (perfil) => {
      const suyas = hechas.filter((h) => h.perfil === perfil)
      const d = mediana(suyas.map((h) => h.primera[id] ?? Infinity))
      return { mediana: d, ano: suyas.filter((h) => (h.primera[id] ?? Infinity) < 365).length / suyas.length, alAno: suyas.reduce((n, h) => n + (h.veces[id] ?? 0), 0) / suyas.length / anos }
    }
    const [r, p] = PERFILES.map(de)
    return { id, r, p, orden: Math.sqrt((Math.min(9999, r.mediana) + 1) * (Math.min(9999, p.mediana) + 1)) }
  }).sort((a, b) => a.orden - b.orden)
  const dia = (n) => (Number.isFinite(n) ? String(n) : `>${Math.round(anos * 365)}`)
  console.log(`${personas} personas de cada perfil, ${anos} años cada una.\nevento | a ratos: días hasta verlo, % en un año, veces al año | puesto: lo mismo`)
  for (const f of filas) console.log([f.id.padEnd(22), dia(f.r.mediana).padStart(5), `${Math.round(f.r.ano * 100)} %`.padStart(6), f.r.alAno.toFixed(1).padStart(7), '|', dia(f.p.mediana).padStart(5), `${Math.round(f.p.ano * 100)} %`.padStart(6), f.p.alAno.toFixed(1).padStart(7)].join(' '))
  writeFileSync(`${raiz}.prueba/simulacion.json`, JSON.stringify(filas))
}
