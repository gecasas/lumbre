-- Migración 7. Las vacaciones que se ven en el calendario. Solo añade una tabla: no toca nada de lo que había.
-- No son pausas: no congelan rachas ni cambian ningún hábito.
CREATE TABLE vacaciones (
  id     INTEGER PRIMARY KEY,
  nombre TEXT NOT NULL CHECK (length(trim(nombre)) BETWEEN 1 AND 60),
  desde  TEXT NOT NULL CHECK (date(desde) IS desde AND desde >= '1900-01-01'),
  -- El último día, incluido.
  hasta  TEXT NOT NULL CHECK (date(hasta) IS hasta AND hasta >= desde)
) STRICT;
