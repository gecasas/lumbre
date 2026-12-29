-- Migración 8. Listas de cosas que recordar. Solo añade tablas: no toca nada de lo que había.
-- AUTOINCREMENT: un número borrado no se reutiliza, y así «Deshacer» devuelve cada cosa a su sitio exacto.
CREATE TABLE lista (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre           TEXT    NOT NULL CHECK (length(trim(nombre)) BETWEEN 1 AND 60),
  icono            TEXT    NOT NULL CHECK (icono <> '' AND icono NOT GLOB '*[^a-z_]*'),
  color            TEXT    NOT NULL CHECK (color <> '' AND color NOT GLOB '*[^a-z_]*'),
  orden            INTEGER NOT NULL,
  archivada        INTEGER NOT NULL DEFAULT 0 CHECK (archivada IN (0, 1)),
  creada           TEXT    NOT NULL CHECK (date(creada) IS creada AND creada >= '1900-01-01'),
  -- Cómo se ve la nota. Por dentro es la misma, de 0 a 100.
  escala           TEXT    NOT NULL DEFAULT 'estrellas' CHECK (escala IN ('estrellas', 'diez')),
  -- Los nombres de los estados. El de en medio puede ir vacío: entonces no se usa.
  estado_pendiente TEXT    NOT NULL CHECK (length(trim(estado_pendiente)) BETWEEN 1 AND 30),
  estado_curso     TEXT    NOT NULL DEFAULT '' CHECK (length(estado_curso) <= 30),
  estado_hecho     TEXT    NOT NULL CHECK (length(trim(estado_hecho)) BETWEEN 1 AND 30),
  -- Con qué estado se apunta algo nuevo: el último que se eligió.
  al_anadir        TEXT    NOT NULL DEFAULT 'pendiente' CHECK (al_anadir IN ('pendiente', 'curso', 'hecho')),
  vista            TEXT    NOT NULL DEFAULT 'compacta' CHECK (vista IN ('compacta', 'fichas')),
  ordenar          TEXT    NOT NULL DEFAULT 'apuntado' CHECK (ordenar IN ('apuntado', 'hecho', 'nota', 'nombre', 'propio')),
  al_reves         INTEGER NOT NULL DEFAULT 0 CHECK (al_reves IN (0, 1))
) STRICT;

-- Los campos de siempre que usa cada lista. Quitar uno solo lo oculta: lo escrito sigue en su elemento.
CREATE TABLE lista_campo (
  lista_id INTEGER NOT NULL REFERENCES lista (id) ON DELETE CASCADE,
  campo    TEXT    NOT NULL CHECK (campo IN ('comentario', 'nota', 'estado', 'hecho', 'ubicacion', 'precio', 'enlace', 'etiquetas', 'favorito')),
  PRIMARY KEY (lista_id, campo)
) STRICT, WITHOUT ROWID;

-- Los campos propios. Desactivar uno también conserva lo escrito.
CREATE TABLE campo (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  lista_id INTEGER NOT NULL REFERENCES lista (id) ON DELETE CASCADE,
  nombre   TEXT    NOT NULL CHECK (length(trim(nombre)) BETWEEN 1 AND 40),
  tipo     TEXT    NOT NULL CHECK (tipo IN ('texto', 'numero', 'fecha', 'si_no', 'opciones')),
  -- Una por línea.
  opciones TEXT    NOT NULL DEFAULT '' CHECK (length(opciones) <= 4000),
  activo   INTEGER NOT NULL DEFAULT 1 CHECK (activo IN (0, 1)),
  orden    INTEGER NOT NULL
) STRICT;
CREATE INDEX campo_lista ON campo (lista_id);

CREATE TABLE elemento (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  lista_id   INTEGER NOT NULL REFERENCES lista (id) ON DELETE CASCADE,
  nombre     TEXT    NOT NULL CHECK (length(trim(nombre)) BETWEEN 1 AND 200),
  orden      INTEGER NOT NULL,
  -- El día en que se apuntó. Se pone solo y no se cambia.
  apuntado   TEXT    NOT NULL CHECK (date(apuntado) IS apuntado AND apuntado >= '1900-01-01'),
  comentario TEXT    NOT NULL DEFAULT '' CHECK (length(comentario) <= 4000),
  -- De 0 a 100: una estrella son 20 y un punto sobre diez, 10.
  nota       INTEGER CHECK (nota BETWEEN 0 AND 100),
  estado     TEXT    NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'curso', 'hecho')),
  -- El día en que se hizo de verdad.
  hecho      TEXT    CHECK (hecho IS NULL OR (date(hecho) IS hecho AND hecho >= '1900-01-01')),
  ubicacion  TEXT    NOT NULL DEFAULT '' CHECK (length(ubicacion) <= 200),
  -- En céntimos.
  precio     INTEGER CHECK (precio BETWEEN 0 AND 100000000000),
  -- Solo direcciones de internet: nada que abra un programa o un archivo.
  enlace     TEXT    NOT NULL DEFAULT '' CHECK (enlace = '' OR ((enlace GLOB 'http://?*' OR enlace GLOB 'https://?*') AND length(enlace) <= 2000)),
  -- Una por línea.
  etiquetas  TEXT    NOT NULL DEFAULT '' CHECK (length(etiquetas) <= 2000),
  favorito   INTEGER NOT NULL DEFAULT 0 CHECK (favorito IN (0, 1))
) STRICT;
CREATE INDEX elemento_lista ON elemento (lista_id);

-- Lo escrito en los campos propios, como texto: «12.5», «2026-12-23», «si» o lo que sea.
CREATE TABLE valor (
  elemento_id INTEGER NOT NULL REFERENCES elemento (id) ON DELETE CASCADE,
  campo_id    INTEGER NOT NULL REFERENCES campo (id) ON DELETE CASCADE,
  valor       TEXT    NOT NULL CHECK (length(valor) BETWEEN 1 AND 1000),
  PRIMARY KEY (elemento_id, campo_id)
) STRICT, WITHOUT ROWID;
CREATE INDEX valor_campo ON valor (campo_id);
