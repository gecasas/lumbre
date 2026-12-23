-- Migración 4. Calendario, Dinero y Objetivos.

-- Eventos con día. Sin hora duran todo el día; con hora, los minutos dicen hasta cuándo.
CREATE TABLE evento (
  id      INTEGER PRIMARY KEY,
  titulo  TEXT NOT NULL CHECK (length(trim(titulo)) BETWEEN 1 AND 300),
  clase   TEXT NOT NULL CHECK (clase IN ('evento', 'examen', 'entrega', 'cita')),
  fecha   TEXT NOT NULL CHECK (date(fecha) IS fecha AND fecha >= '1900-01-01'),
  hora    TEXT CHECK (hora IS NULL OR strftime('%H:%M', hora) IS hora),
  -- Hasta un día entero: puede acabar pasada la medianoche.
  minutos INTEGER CHECK (minutos BETWEEN 5 AND 1440),
  nota    TEXT NOT NULL DEFAULT '' CHECK (length(nota) <= 1000),
  CHECK ((hora IS NULL) = (minutos IS NULL))
) STRICT;
CREATE INDEX evento_fecha ON evento (fecha);

CREATE TABLE categoria (
  id        INTEGER PRIMARY KEY,
  nombre    TEXT NOT NULL UNIQUE COLLATE NOCASE CHECK (length(trim(nombre)) BETWEEN 1 AND 40),
  color     TEXT NOT NULL CHECK (color <> '' AND color NOT GLOB '*[^a-z_]*'),
  archivada INTEGER NOT NULL DEFAULT 0 CHECK (archivada IN (0, 1))
) STRICT;

-- En céntimos: positivo es un ingreso y negativo, un gasto.
CREATE TABLE movimiento (
  id           INTEGER PRIMARY KEY,
  fecha        TEXT    NOT NULL CHECK (date(fecha) IS fecha AND fecha >= '1900-01-01'),
  concepto     TEXT    NOT NULL CHECK (length(trim(concepto)) BETWEEN 1 AND 120),
  centimos     INTEGER NOT NULL CHECK (centimos <> 0 AND abs(centimos) <= 100000000000),
  -- Borrar una categoría no borra dinero: sus movimientos se quedan sin ella.
  categoria_id INTEGER REFERENCES categoria (id) ON DELETE SET NULL
) STRICT;
CREATE INDEX movimiento_fecha ON movimiento (fecha);
CREATE INDEX movimiento_categoria ON movimiento (categoria_id);

-- El límite de gasto vale desde un mes en adelante: cambiarlo no altera los meses pasados. Vacío es sin límite.
CREATE TABLE limite (
  desde    TEXT PRIMARY KEY NOT NULL CHECK (date(desde) IS desde AND desde LIKE '%-01' AND desde >= '1900-01-01'),
  centimos INTEGER CHECK (centimos BETWEEN 1 AND 100000000000)
) STRICT, WITHOUT ROWID;

CREATE TABLE objetivo (
  id        INTEGER PRIMARY KEY,
  nombre    TEXT    NOT NULL CHECK (length(trim(nombre)) BETWEEN 1 AND 120),
  color     TEXT    NOT NULL CHECK (color <> '' AND color NOT GLOB '*[^a-z_]*'),
  nota      TEXT    NOT NULL DEFAULT '' CHECK (length(nota) <= 1000),
  orden     INTEGER NOT NULL,
  archivado INTEGER NOT NULL DEFAULT 0 CHECK (archivado IN (0, 1))
) STRICT;

CREATE TABLE paso (
  id          INTEGER PRIMARY KEY,
  objetivo_id INTEGER NOT NULL REFERENCES objetivo (id) ON DELETE CASCADE,
  texto       TEXT    NOT NULL CHECK (length(trim(texto)) BETWEEN 1 AND 200),
  -- El día en que se hizo. Vacío mientras falte.
  hecho       TEXT CHECK (hecho IS NULL OR (date(hecho) IS hecho AND hecho >= '1900-01-01')),
  orden       INTEGER NOT NULL
) STRICT;
CREATE INDEX paso_objetivo ON paso (objetivo_id);
