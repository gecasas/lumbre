/** De un dibujo con un # por píxel al trazo de un SVG, juntando los seguidos de cada fila. */
export const trazar = (filas: readonly string[]): string =>
  filas.flatMap((f, y) => [...f.matchAll(/#+/g)].map((m) => `M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`)).join('')
