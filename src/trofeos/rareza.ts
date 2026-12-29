/**
 * La rareza de cada evento del paisaje. Este es el único archivo que hay que tocar para cambiarla: se pasa el nombre de
 * una lista a otra. El motivo de cada una está en `docs/TROFEOS.md`, y los tests avisan si falta alguna en cualquiera
 * de los dos sitios.
 */
export const RAREZAS = ['bronce', 'plata', 'oro', 'diamante', 'rubi'] as const
export type Rareza = (typeof RAREZAS)[number]
export const NOMBRE_RAREZA: Record<Rareza, string> = { bronce: 'Bronce', plata: 'Plata', oro: 'Oro', diamante: 'Diamante', rubi: 'Rubí' }

export const CLASIFICACION: Record<Rareza, readonly string[]> = {
  bronce: [
    'pescador', 'pescador.pez', 'pescador.bota', 'autobus', 'gato', 'cangrejo', 'ciclistas', 'peces', 'globo-perdido', 'corredores',
    'jabega', 'musico', 'avion', 'perro', 'gaviotas', 'ropa', 'cometa', 'murcielagos', 'globos',
  ],
  plata: [
    'helicoptero', 'delfines', 'crucero', 'globo-aerostatico', 'persecucion', 'carrera', 'moto-agua', 'paraguas', 'charcos',
    'barrendero', 'castanas', 'castillo-arena', 'zambullida', 'muneco-nieve', 'mariposas', 'villancicos',
  ],
  oro: ['tiburon', 'calamar', 'enmascarado', 'biznaga', 'foco', 'senal-biznaga', 'estrellas-fugaces', 'pescador.dorado', 'objetivo'],
  diamante: ['ballena', 'fenix', 'dragon', 'pelea', 'feria', 'verdiales', 'reyes'],
  rubi: ['barco-fantasma', 'ovni', 'san-juan', 'fuegos'],
}
