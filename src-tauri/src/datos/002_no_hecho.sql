-- Migración 2. Los «No lo hice» de la franja de ayer, para no volver a preguntar.
-- Es solo memoria de la interfaz: la racha se calcula igual haya fila o no.
-- No va en `registro` con valor 0 porque allí una fila significa siempre que algo se hizo.
CREATE TABLE no_hecho (
  habito_id INTEGER NOT NULL REFERENCES habito (id) ON DELETE CASCADE,
  fecha     TEXT    NOT NULL CHECK (date(fecha) IS fecha AND fecha >= '1900-01-01'),
  PRIMARY KEY (habito_id, fecha)
) STRICT, WITHOUT ROWID;
