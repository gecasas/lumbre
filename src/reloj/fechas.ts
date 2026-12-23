/** Un día del calendario, `AAAA-MM-DD`. Sin hora ni zona: los cambios de hora no le afectan. */
export type Fecha = string

const MS_DIA = 86_400_000

/** Días desde 1970. Se calcula en UTC, donde todos los días duran 24 horas. */
export const aNumero = (f: Fecha): number => Date.UTC(Number(f.slice(0, 4)), Number(f.slice(5, 7)) - 1, Number(f.slice(8, 10))) / MS_DIA
export const aFecha = (n: number): Fecha => new Date(n * MS_DIA).toISOString().slice(0, 10)

export const sumarDias = (f: Fecha, dias: number): Fecha => aFecha(aNumero(f) + dias)

/** Los `n` días que acaban en ese, incluido. */
export const ultimosDias = (hasta: Fecha, n: number): Fecha[] => Array.from({ length: n }, (_, i) => sumarDias(hasta, i + 1 - n))

/** 0 es lunes y 6, domingo. El 1 de enero de 1970 fue jueves. */
export const diaSemana = (numero: number): number => (((numero + 3) % 7) + 7) % 7

/** El día que marca el reloj de la pared en ese instante. */
export function fechaLocal(d: Date): Fecha {
  const dos = (n: number) => String(n).padStart(2, '0')
  return `${String(d.getFullYear()).padStart(4, '0')}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`
}
