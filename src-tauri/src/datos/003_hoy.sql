-- Migración 3. El resto de Hoy: tarjetas, ánimo, Cuando pueda y qué bloques se ven.

-- Un contador o una cantidad sale en la lista de hábitos (vacío) o como tarjeta con gráfica (su sitio entre
-- ellas). Es el mismo hábito y los mismos registros: aquí solo se dice dónde se ve.
ALTER TABLE habito ADD COLUMN tarjeta INTEGER CHECK (tarjeta IS NULL OR tipo IN ('contador', 'cantidad'));
UPDATE habito SET tarjeta = orden WHERE tipo IN ('contador', 'cantidad');

-- Tarjetas que solo apuntan un número al día, sin meta ni racha. Comparten numeración con `habito.tarjeta`.
CREATE TABLE tarjeta (
  id        INTEGER PRIMARY KEY,
  nombre    TEXT    NOT NULL CHECK (length(trim(nombre)) BETWEEN 1 AND 80),
  color     TEXT    NOT NULL CHECK (color <> '' AND color NOT GLOB '*[^a-z_]*'),
  unidad    TEXT    NOT NULL DEFAULT '' CHECK (length(unidad) <= 20),
  paso      INTEGER NOT NULL DEFAULT 100 CHECK (paso > 0),
  orden     INTEGER NOT NULL,
  archivada INTEGER NOT NULL DEFAULT 0 CHECK (archivada IN (0, 1))
) STRICT;

-- En centésimas. Aquí el cero vale: «hoy, ningún café» no es lo mismo que no haberlo apuntado.
CREATE TABLE apunte (
  tarjeta_id INTEGER NOT NULL REFERENCES tarjeta (id) ON DELETE CASCADE,
  fecha      TEXT    NOT NULL CHECK (date(fecha) IS fecha AND fecha >= '1900-01-01'),
  valor      INTEGER NOT NULL CHECK (valor >= 0),
  PRIMARY KEY (tarjeta_id, fecha)
) STRICT, WITHOUT ROWID;

-- Una fila por día con algo anotado. Las escalas van de 1 a 5.
CREATE TABLE animo (
  fecha   TEXT PRIMARY KEY NOT NULL CHECK (date(fecha) IS fecha AND fecha >= '1900-01-01'),
  animo   INTEGER CHECK (animo BETWEEN 1 AND 5),
  energia INTEGER CHECK (energia BETWEEN 1 AND 5),
  nota    TEXT NOT NULL DEFAULT '' CHECK (length(nota) <= 500),
  CHECK (animo IS NOT NULL OR energia IS NOT NULL OR nota <> '')
) STRICT, WITHOUT ROWID;

-- Cuando pueda. Si lleva fecha, pasará al calendario en la fase 4.
CREATE TABLE pendiente (
  id     INTEGER PRIMARY KEY,
  texto  TEXT NOT NULL CHECK (length(trim(texto)) BETWEEN 1 AND 300),
  fecha  TEXT CHECK (fecha IS NULL OR (date(fecha) IS fecha AND fecha >= '1900-01-01')),
  -- HH:MM, solo si hay fecha.
  hora   TEXT CHECK (hora IS NULL OR (fecha IS NOT NULL AND strftime('%H:%M', hora) IS hora)),
  -- El día en que se hizo. Vacío mientras esté pendiente.
  hecho  TEXT CHECK (hecho IS NULL OR (date(hecho) IS hecho AND hecho >= '1900-01-01'))
) STRICT;

-- Preferencias que viajan con los datos. Solo hay fila si algo no está como de fábrica.
CREATE TABLE ajuste (
  clave TEXT PRIMARY KEY NOT NULL CHECK (length(clave) BETWEEN 1 AND 60),
  valor TEXT NOT NULL CHECK (length(valor) <= 200)
) STRICT, WITHOUT ROWID;
