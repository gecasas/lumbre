/**
 * Los movimientos de El Boquerón, calculados enteros antes de salir: gravedad, péndulo y una capa que
 * se queda atrás. Funciones puras: la misma semilla da siempre el mismo recorrido, y otra, otro.
 */
import { azar } from '../rejilla'

/** Lo más alto que hay en una columna del mundo. */
export interface Cima {
  y: number
  /** Si ahí se puede enganchar el sedal: un tejado, una torre, una grúa. Las rocas del espigón, no. */
  gancho: boolean
}
export interface Terreno {
  /** Primera y última columna que se ven. */
  desde: number
  hasta: number
  cima: (x: number) => Cima | null
}

export type Piernas = 'pie' | 'zancada' | 'cruce' | 'encogidas' | 'delante' | 'atras' | 'cuclillas' | 'sentado'

/** Un fotograma. `x`, `y` es el hombro; de pie, las botas quedan 3 filas más abajo. */
export interface Cuadro {
  x: number
  y: number
  mira: 1 | -1
  /** Cuánto se desplaza el cuerpo a un lado por cada fila hacia abajo, de -1 a 1. */
  inclina: number
  piernas: Piernas
  /** Punta de la capa. */
  capa: readonly [number, number]
  /** Punta de la caña. */
  cana: readonly [number, number]
  /** Dónde está el anzuelo, y cuánto cuelga el hilo. `firme`, si está enganchado. */
  sedal: { x: number; y: number; flojo: number; firme: boolean } | null
  /** Aún asoma por detrás del dibujo. */
  detras?: boolean
}

const FPS = 12
/** Pasos de cálculo por fotograma. */
const FINO = 6
const DT = 1 / FPS / FINO
const GRAVEDAD = 118
/** El paseo, donde pisa la gente. */
const PASEO = 97
/** Del hombro a la suela. */
const ALTURA = 4
/** Lo más que baja el hombro colgado: los pies no rozan el paseo. */
const FONDO = 87
const CANA = 4
/** Nadie se queda a verlo más de minuto y medio. */
const TOPE = FPS * 90

type Modo = 'corre' | 'quieto' | 'prepara' | 'cae' | 'cuelga' | 'aterriza'

class Heroe {
  readonly cuadros: Cuadro[] = []
  x = 0
  y = 0
  vx = 0
  vy = 0
  modo: Modo = 'cae'
  /** Fotogramas en este modo, y los que va a durar si se sabe. */
  va = 0
  dura = 0
  mira: 1 | -1
  private agacha = false
  private vuelve = false
  private ancla: { x: number; y: number } | null = null
  private largo = 0
  private recoge = 0
  private intentos = 0
  /** El anzuelo en el aire: a la ida, `ida`; de vuelta a la caña, `vuelta`. */
  private lance: { x: number; y: number; paso: number; pasos: number } | null = null
  private suelta: { x: number; y: number; paso: number } | null = null
  private quiereTejado = false
  private enPaseo = false
  private tramo = 0
  private zancadas = 0
  private capa: [number, number] = [0, 0]
  private capaAntes: [number, number] = [0, 0]

  readonly t: Terreno
  constructor(terreno: Terreno, readonly dir: 1 | -1, readonly rnd: () => number) {
    // Las mismas columnas se miran cientos de veces.
    const vistas = new Map<number, Cima | null>()
    const cima = (x: number) => {
      if (!vistas.has(x)) vistas.set(x, terreno.cima(x))
      return vistas.get(x)!
    }
    this.t = { ...terreno, cima }
    this.mira = dir
  }
  entre = (a: number, b: number): number => a + (b - a) * this.rnd()
  pasa(modo: Modo, dura = 0): void {
    this.modo = modo
    this.va = 0
    this.dura = Math.round(dura)
  }
  colocar(x: number, y: number): void {
    this.x = x
    this.y = y
    this.capa = [x - this.mira * 5, y + 3]
    this.capaAntes = [...this.capa]
  }

  /** Donde pisaría en esa columna: las almenas sueltas no son un escalón. */
  tejado(x: number): number {
    const c = Math.round(x)
    return Math.min(...[-1, 0, 1].map((i) => this.t.cima(c + i)?.y ?? PASEO))
  }
  private suelo = (x: number): number => (this.enPaseo ? PASEO : this.tejado(x))

  /** Un punto de verdad donde enganchar, por delante y por encima. El azar decide entre los buenos. */
  private buscar(): { x: number; y: number } | null {
    let mejor = null
    let nota = 0.06
    for (let d = 12; d <= 60; d++) {
      const x = Math.round(this.x + this.dir * d)
      if (x < this.t.desde + 1 || x > this.t.hasta - 1) break
      const c = this.t.cima(x)
      if (!c?.gancho || c.y > 73) continue
      const sube = this.y - c.y
      if (sube < 9 || d > sube * 2.3 || Math.hypot(d, sube) > 66) continue
      // Mejor en una esquina, y ni muy cerca ni muy lejos.
      const antes = this.t.cima(x - this.dir)
      const esquina = !antes || antes.y > c.y + 2 ? 1.6 : 1
      const v = Math.exp(-(((d - 30) / 15) ** 2)) * esquina * (0.25 + this.rnd())
      if (v > nota) [mejor, nota] = [{ x, y: c.y }, v]
    }
    return mejor
  }
  private lanzar(a: { x: number; y: number }): void {
    this.lance = { ...a, paso: 0, pasos: Math.max(3, Math.ceil(Math.hypot(a.x - this.x, a.y - this.y) / 12)) }
    this.suelta = null
  }
  saltar(vx: number, vy: number): void {
    this.vx = vx
    this.vy = -vy
    this.enPaseo = false
    this.pasa('cae')
  }

  /** Lo que decide una vez por fotograma. */
  private pensar(): void {
    const { dir } = this
    switch (this.modo) {
      case 'corre': {
        this.tramo -= Math.abs(this.vx) / FPS
        const aqui = this.suelo(this.x)
        const delante = this.suelo(this.x + dir * 4)
        if (Math.abs(delante - aqui) > 2) {
          // Un borde o una pared: se lanza, o salta.
          const a = this.rnd() < 0.7 ? this.buscar() : null
          if (a) return this.preparar(a)
          return this.saltar(dir * this.entre(34, 46), delante < aqui ? Math.min(64, 26 + (aqui - delante) * 3.2) : this.entre(24, 40))
        }
        if (this.tramo > 0) return
        this.tramo = this.entre(14, 46)
        const suerte = this.rnd()
        if (suerte < 0.28) {
          this.agacha = this.rnd() < 0.45
          this.vuelve = this.rnd() < 0.6
          return this.pasa('quieto', this.entre(9, 34))
        }
        const a = suerte < 0.85 || this.enPaseo ? this.buscar() : null
        if (a) return this.preparar(a)
        if (suerte > 0.8) this.saltar(dir * this.entre(34, 44), this.entre(28, 42))
        return
      }
      case 'quieto':
        if (this.va < this.dura) return
        this.mira = dir
        this.tramo = this.entre(8, 30)
        return this.pasa('corre')
      case 'prepara':
        if (this.lance || !this.ancla) return
        // Ya está enganchado: coge impulso y se deja ir.
        this.colgarse()
        this.vx = dir * this.entre(24, 36)
        this.vy = -this.entre(30, 44)
        return
      case 'cae': {
        if (this.lance || this.va < 2 || this.quiereTejado) return
        const a = this.buscar()
        if (a) this.lanzar(a)
        return
      }
      case 'aterriza':
        if (this.va >= this.dura) {
          this.tramo = this.entre(8, 40)
          this.pasa('corre')
        }
        return
      case 'cuelga':
    }
  }
  private preparar(a: { x: number; y: number }): void {
    this.lanzar(a)
    this.pasa('prepara')
  }
  private colgarse(): void {
    const a = this.ancla!
    this.largo = Math.hypot(this.x - a.x, this.y - a.y)
    // Si arranca de abajo, recoge más sedal para ganar altura.
    this.recoge = Math.min(FONDO - a.y, this.largo * this.entre(this.y > 72 ? 0.66 : 0.8, this.y > 72 ? 0.8 : 0.97))
    this.intentos = 0
    this.enPaseo = false
    this.pasa('cuelga')
  }
  private soltarse(): void {
    const a = this.ancla!
    this.suelta = { ...a, paso: 0 }
    this.ancla = null
    // Un tirón final: por eso sube un poco más antes de caer.
    this.vx = this.dir * Math.max(Math.abs(this.vx), this.entre(20, 32))
    this.vy = Math.min(this.vy, 0) * 0.5 - this.entre(26, 44)
    this.quiereTejado = this.rnd() < 0.4
    this.pasa('cae')
  }

  /** Un pasito de física. */
  private mover(): void {
    const { dir } = this
    if (this.modo === 'cae') {
      const antes = this.y + ALTURA
      this.vy = Math.min(105, this.vy + GRAVEDAD * DT)
      this.x += this.vx * DT
      this.y += this.vy * DT
      const pies = this.y + ALTURA
      const techo = this.tejado(this.x)
      const piso = antes <= techo + 1.2 ? techo : PASEO
      if (this.vy > 0 && pies >= piso) {
        this.enPaseo = piso === PASEO
        this.y = piso - ALTURA
        this.quiereTejado = false
        const golpe = this.vy
        this.vy = 0
        this.vx *= 0.45
        if (this.lance || this.ancla) this.pasa('prepara')
        else this.pasa('aterriza', golpe > 70 ? 5 : 3)
      }
    } else if (this.modo === 'cuelga') {
      const a = this.ancla!
      if (this.largo > this.recoge) {
        const nuevo = Math.max(this.recoge, this.largo - 34 * DT)
        // Al acortar el hilo va más rápido, como quien encoge los brazos al girar.
        const sube = Math.min(1.02, this.largo / nuevo)
        this.vx *= sube
        this.vy *= sube
        this.largo = nuevo
      }
      const subia = this.vy < 0
      this.vy += GRAVEDAD * DT
      this.x += this.vx * DT
      this.y += this.vy * DT
      const [dx, dy] = [this.x - a.x, this.y - a.y]
      const d = Math.hypot(dx, dy) || 1
      if (d > this.largo) {
        const [nx, ny] = [dx / d, dy / d]
        this.x = a.x + nx * this.largo
        this.y = a.y + ny * this.largo
        const fuera = this.vx * nx + this.vy * ny
        if (fuera > 0) {
          this.vx -= nx * fuera
          this.vy -= ny * fuera
        }
      }
      // Con el hilo largo, los pies rozan el paseo pero no lo atraviesan.
      if (this.y > PASEO - ALTURA) {
        this.y = PASEO - ALTURA
        this.vy = Math.min(0, this.vy)
      }
      const pasado = dir * (this.x - a.x)
      const cumbre = subia && this.vy >= 0 && this.va > 2
      // Se suelta arriba del todo, donde el péndulo se para.
      if ((pasado > 3 && (cumbre || dir * this.vx < 0)) || this.y < a.y + 5 && pasado > 0) return this.soltarse()
      if (pasado <= 3 && dir * this.vx < 0 && this.va > 3) {
        // No llegó: toma impulso otra vez. A la segunda, salta.
        this.vx = dir * 26
        if (++this.intentos > 2) this.soltarse()
      }
    } else {
      const meta = this.modo === 'corre' ? dir * this.ritmo : 0
      const cambio = (this.modo === 'corre' ? 95 : 130) * DT
      this.vx += Math.max(-cambio, Math.min(cambio, meta - this.vx))
      this.x += this.vx * DT
      const piso = this.suelo(this.x) - ALTURA
      // Baja los escalones de uno en uno y no de golpe.
      this.y += Math.max(-0.5, Math.min(0.5, piso - this.y))
    }
  }
  private ritmo = 30

  /** Un fotograma entero: decide, se mueve y se apunta. */
  paso(): void {
    if (this.modo === 'corre' && this.va === 0) this.ritmo = this.entre(25, 35)
    this.pensar()
    if (this.lance && ++this.lance.paso >= this.lance.pasos) {
      this.ancla = { x: this.lance.x, y: this.lance.y }
      this.lance = null
      if (this.modo === 'cae') this.colgarse()
    }
    if (this.suelta && ++this.suelta.paso > 4) this.suelta = null
    for (let i = 0; i < FINO; i++) this.mover()
    this.va++
    this.anotar()
  }

  private anotar(): void {
    const { x, y, modo, ancla, lance, suelta, va, vx, vy } = this
    this.zancadas += Math.abs(vx) / FPS
    let mira = this.mira
    let inclina = 0
    let piernas: Piernas
    let punta: [number, number] = [mira * 3, -4]
    if (modo === 'cuelga' && ancla) {
      const [dx, dy] = [x - ancla.x, y - ancla.y]
      const d = Math.hypot(dx, dy) || 1
      inclina = dx / Math.max(1, dy)
      const pasado = this.dir * dx
      // Baja estirado hacia atrás, se encoge al pasar por abajo y lanza las piernas al subir.
      piernas = vy > 14 ? 'atras' : Math.abs(vy) <= 14 && Math.abs(pasado) < 12 ? 'encogidas' : pasado > 0 && d > 0 && Math.abs(vx) + Math.abs(vy) > 26 ? 'delante' : 'encogidas'
      punta = [(-dx / d) * CANA, (-dy / d) * CANA]
    } else if (modo === 'cae') {
      inclina = -vx / 85
      piernas = vy < -8 ? 'atras' : vy < 40 ? 'encogidas' : 'delante'
      punta = [this.dir * 3, -4]
    } else if (modo === 'corre') {
      inclina = -vx / 70
      piernas = Math.floor(this.zancadas / 2.6) % 2 ? 'zancada' : 'cruce'
      punta = [mira * 4, -3]
    } else if (modo === 'quieto') {
      if (this.vuelve && va > this.dura * 0.35 && va < this.dura * 0.75) mira = -mira as 1 | -1
      piernas = this.agacha ? 'cuclillas' : 'pie'
      punta = [mira * 3, -4]
    } else {
      piernas = 'cuclillas'
      if (modo === 'prepara' && lance) punta = lance.paso < 2 ? [-this.dir * 3, -3] : [this.dir * 4, -3]
      if (modo === 'prepara' && lance && lance.paso >= 2) piernas = 'pie'
    }
    const cana = [x + punta[0], y - 1 + punta[1]] as const
    let sedal: Cuadro['sedal'] = null
    if (ancla) sedal = { ...ancla, flojo: modo === 'cuelga' ? Math.max(0, this.largo - Math.hypot(x - ancla.x, y - ancla.y)) * 0.6 : 0, firme: true }
    else if (lance) {
      const k = lance.paso / lance.pasos
      sedal = { x: cana[0] + (lance.x - cana[0]) * k, y: cana[1] + (lance.y - cana[1]) * k - Math.sin(k * Math.PI) * 5, flojo: 3 * (1 - k), firme: false }
    } else if (suelta) {
      const k = 1 - suelta.paso / 5
      sedal = { x: cana[0] + (suelta.x - cana[0]) * k, y: cana[1] + (suelta.y - cana[1]) * k + 3 * (1 - k), flojo: 4, firme: false }
    }
    this.apuntar({ x, y, mira, inclina: Math.max(-1, Math.min(1, inclina)), piernas, cana, sedal })
  }

  /** Añade el fotograma con la capa, que va con retraso y se mueve con el viento. */
  apuntar(c: Omit<Cuadro, 'capa'>): void {
    const n = this.cuadros.length
    const racha = Math.sin(n * 0.21) + 0.6 * Math.sin(n * 0.47 + 1.3)
    const [hx, hy] = [c.x - c.mira, c.y]
    const [cx, cy] = this.capa
    // Conserva parte de su velocidad; el aire la empuja hacia atrás y pesa un poco.
    let nx = cx + (cx - this.capaAntes[0]) * 0.62 - c.mira * 0.55 + racha * 0.22
    let ny = cy + (cy - this.capaAntes[1]) * 0.62 + 0.42 + racha * 0.3
    const [dx, dy] = [nx - hx, ny - hy]
    const d = Math.hypot(dx, dy) || 1
    const largo = Math.max(4.2, Math.min(6, d))
    nx = hx + (dx / d) * largo
    ny = hy + (dy / d) * largo
    // No atraviesa el suelo del paseo.
    ny = Math.min(ny, PASEO - 2)
    this.capaAntes = this.capa
    this.capa = [nx, ny]
    this.cuadros.push({ ...c, capa: [nx, ny] })
  }

  /** Sigue hasta salir por el otro lado. */
  cruzar(): Cuadro[] {
    const fin = this.dir === 1 ? this.t.hasta + 12 : this.t.desde - 12
    while ((fin - this.x) * this.dir > 0 && this.cuadros.length < TOPE) this.paso()
    return this.cuadros
  }
}

/** Entra por un lado, cruza la ciudad y sale por el otro. */
export function recorrido(t: Terreno, semilla: number): Cuadro[] {
  const rnd = azar(semilla)
  const h = new Heroe(t, rnd() < 0.5 ? 1 : -1, rnd)
  const x = h.dir === 1 ? t.desde - 9 : t.hasta + 9
  // Unas veces llega corriendo por los tejados y otras, por el aire.
  if (rnd() < 0.5) {
    h.colocar(x, h.tejado(x) - ALTURA)
    h.vx = h.dir * 30
    h.pasa('corre')
  } else {
    h.colocar(x, h.entre(28, 44))
    h.saltar(h.dir * h.entre(40, 52), h.entre(6, 22))
  }
  return h.cruzar()
}

/** Asoma en lo alto de la Farola, vigila un rato y se va balanceándose. */
export function vigia(t: Terreno, semilla: number, farola: number): Cuadro[] {
  const rnd = azar(semilla)
  // Si la Farola no cabe en la ventana, la torre más alta que se vea entera.
  let sitio = farola
  if (farola < t.desde + 14 || farola > t.hasta - 14) {
    sitio = Math.round((t.desde + t.hasta) / 2)
    for (let x = t.desde + 60; x < t.hasta - 14; x++) if ((t.cima(x)?.y ?? PASEO) < (t.cima(sitio)?.y ?? PASEO)) sitio = x
  }
  const h = new Heroe(t, sitio > t.desde + 60 ? -1 : 1, rnd)
  const arriba = h.tejado(sitio) - ALTURA + (sitio === farola ? 2 : 0)
  h.colocar(sitio, arriba + 9)
  const posa = (piernas: Piernas, mira: 1 | -1, punta: readonly [number, number], mas: Partial<Cuadro> = {}) => {
    const c = { x: sitio, y: arriba, mira, inclina: 0, piernas, sedal: null, ...mas }
    h.apuntar({ ...c, cana: [c.x + punta[0], c.y - 1 + punta[1]] })
  }
  let mira: 1 | -1 = rnd() < 0.5 ? 1 : -1
  // Trepa por detrás: rápido al principio y frenando.
  for (let k = 1; k <= 11; k++) posa(k > 7 ? 'cuclillas' : 'encogidas', mira, [mira * 3, -4], { y: arriba + 9 * (1 - k / 11) ** 2, detras: true })
  const gestos: Record<'mira' | 'agacha' | 'pesca', () => void> = {
    mira() {
      for (let veces = 2 + Math.floor(rnd() * 3); veces > 0; veces--) {
        mira = -mira as 1 | -1
        // Se asoma un poco hacia donde mira.
        for (let k = h.entre(9, 24); k > 0; k--) posa('pie', mira, [mira * 3, -4], { inclina: k > 4 ? -mira * 0.25 : 0 })
      }
    },
    agacha() {
      if (rnd() < 0.5) mira = -mira as 1 | -1
      for (let k = h.entre(20, 42); k > 0; k--) posa('cuclillas', mira, [mira * 4, -2])
    },
    pesca() {
      if (rnd() < 0.5) mira = -mira as 1 | -1
      const [cuanto, hilo] = [Math.round(h.entre(70, 130)), h.entre(12, 20)]
      const pica = Math.round(h.entre(0.35, 0.8) * cuanto)
      for (let k = 0; k < cuanto; k++) {
        const tira = k >= pica && k < pica + 9 ? 1 + (k % 2) : 0
        const baja = Math.min(1, k / 12, (cuanto - k) / 8) * hilo
        const [px, py] = [mira * 5, -2 - tira]
        const vaiven = Math.sin(k * 0.17) * 1.5
        posa('sentado', mira, [px, py], { sedal: { x: sitio + px + vaiven, y: arriba - 1 + py + Math.max(1, baja), flojo: 0, firme: false } })
      }
    },
  }
  // Hace las tres cosas, en cualquier orden, y a veces repite alguna.
  const orden = (['mira', 'agacha', 'pesca'] as const).map((g) => [rnd(), g] as const).sort((a, b) => a[0] - b[0]).map(([, g]) => g)
  if (rnd() < 0.5) orden.push('mira')
  if (rnd() < 0.3) orden.push('agacha')
  for (const g of orden) gestos[g]()
  for (let k = 0; k < 5; k++) posa('cuclillas', h.dir, [-h.dir * 3, -3])
  h.mira = h.dir
  h.colocar(sitio, arriba)
  h.saltar(h.dir * h.entre(38, 48), h.entre(34, 46))
  return h.cruzar()
}
