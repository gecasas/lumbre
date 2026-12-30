// Hace de Google Calendar en este ordenador, con calendarios inventados: node scripts/google-de-prueba.mjs [puerto]
// Los enlaces tienen la forma de los de verdad para poder pegarlos en la app de prueba, pero en Google no existen.
import { createServer } from 'node:http'
import { fileURLToPath } from 'node:url'
import { runnerImport } from 'vite'

const { module: { calendariosInventados } } = await runnerImport(fileURLToPath(new URL('../src/desarrollo/googleDePrueba.ts', import.meta.url)), { configFile: false, logLevel: 'error' })

const puerto = Number(process.argv[2] ?? 14230)
const secreto = 'private-inventado0123456789abcdef'
const enlace = (id) => `https://calendar.google.com/calendar/ical/${id}%40prueba.invalid/${secreto}/basic.ics`
let cortado = false
let caduca = false

const hoy = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-') }
createServer((p, r) => {
  const orden = { '/cortar': () => { cortado = true }, '/volver': () => { cortado = caduca = false }, '/caducar': () => { caduca = true } }[p.url]
  if (orden) { orden(); return r.end('Hecho.\n') }
  // Sin conexión no hay respuesta ninguna.
  if (cortado) return p.socket.destroy()
  const [, id, clave] = /^\/calendar\/ical\/(\w+)%40prueba\.invalid\/(private-\w+)\/basic\.ics$/.exec(p.url) ?? []
  const calendario = calendariosInventados(hoy()).find((c) => c.id === id)
  if (!calendario || clave !== secreto || (caduca && id === 'trabajo')) {
    r.writeHead(404, { 'Content-Type': 'text/html' })
    return r.end('<html>404</html>')
  }
  r.writeHead(200, { 'Content-Type': 'text/calendar; charset=UTF-8' })
  r.end(calendario.ics)
}).listen(puerto, '127.0.0.1', () => {
  console.log('Enlaces inventados, para pegar en Ajustes > Google Calendar:\n')
  for (const c of calendariosInventados(hoy(), 1)) console.log(`${c.nombre}:\n${enlace(c.id)}\n`)
  console.log(`Desde otra terminal, para probar los fallos (y luego «Actualizar ahora»):
  curl http://127.0.0.1:${puerto}/cortar    como si no hubiera internet
  curl http://127.0.0.1:${puerto}/caducar   el enlace de Trabajo deja de valer
  curl http://127.0.0.1:${puerto}/volver    todo vuelve a ir bien\n`)
})
