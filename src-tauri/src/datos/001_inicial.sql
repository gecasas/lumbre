-- Migración 1. Una migración publicada no se toca: los cambios van en otra.
-- Las cantidades (paso, meta, valor) van en centésimas enteras.
-- `date(x) IS x` solo se cumple con fechas reales escritas AAAA-MM-DD.

CREATE TABLE habito (
  id       INTEGER PRIMARY KEY,
  nombre   TEXT    NOT NULL CHECK (length(trim(nombre)) BETWEEN 1 AND 80),
  tipo     TEXT    NOT NULL CHECK (tipo IN ('si_no', 'contador', 'cantidad', 'dejar')),
  -- Nombre de la paleta, nunca un código: cada estilo lo reinterpreta.
  color    TEXT    NOT NULL CHECK (color <> '' AND color NOT GLOB '*[^a-z_]*'),
  unidad   TEXT    NOT NULL DEFAULT '' CHECK (length(unidad) <= 20),
  paso     INTEGER NOT NULL DEFAULT 100 CHECK (paso > 0),
  en_rueda INTEGER NOT NULL DEFAULT 1 CHECK (en_rueda IN (0, 1)),
  orden    INTEGER NOT NULL
) STRICT;

-- Una fila por cambio: cada una vale desde su fecha hasta la siguiente. La primera es el inicio del hábito.
CREATE TABLE habito_config (
  habito_id INTEGER NOT NULL REFERENCES habito (id) ON DELETE CASCADE,
  desde     TEXT    NOT NULL CHECK (date(desde) IS desde AND desde >= '1900-01-01'),
  activo    INTEGER NOT NULL DEFAULT 1 CHECK (activo IN (0, 1)),
  -- Máscara: el bit 0 es el lunes y el 6, el domingo.
  dias      INTEGER NOT NULL CHECK (dias BETWEEN 1 AND 127),
  margen    INTEGER NOT NULL CHECK (margen BETWEEN 0 AND 2),
  meta      INTEGER NOT NULL CHECK (meta > 0),
  PRIMARY KEY (habito_id, desde)
) STRICT, WITHOUT ROWID;

-- Sin valor no hay fila. En «dejar algo», la fila es una recaída.
CREATE TABLE registro (
  habito_id INTEGER NOT NULL REFERENCES habito (id) ON DELETE CASCADE,
  fecha     TEXT    NOT NULL CHECK (date(fecha) IS fecha AND fecha >= '1900-01-01'),
  valor     INTEGER NOT NULL CHECK (valor > 0),
  PRIMARY KEY (habito_id, fecha)
) STRICT, WITHOUT ROWID;

CREATE TABLE pausa (
  id     INTEGER PRIMARY KEY,
  desde  TEXT NOT NULL CHECK (date(desde) IS desde AND desde >= '1900-01-01'),
  -- Último día en pausa. NULL si sigue abierta.
  hasta  TEXT CHECK (hasta IS NULL OR (date(hasta) IS hasta AND hasta >= desde)),
  motivo TEXT NOT NULL CHECK (motivo IN ('vacaciones', 'viaje', 'enfermedad', 'otro')),
  nota   TEXT NOT NULL DEFAULT '' CHECK (length(nota) <= 200)
) STRICT;
