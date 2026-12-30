-- Migración 9. Los calendarios de Google que se enseñan. Solo añade dos tablas: no toca nada de lo que había.
-- Aquí nunca va el enlace secreto, que está en el llavero del sistema, ni los eventos descargados.
CREATE TABLE calendario_google (
  id      INTEGER PRIMARY KEY,
  -- Al azar. Es el nombre de su entrada en el llavero y el de su archivo de eventos. No dice nada del enlace.
  clave   TEXT    NOT NULL UNIQUE CHECK (length(clave) = 32 AND clave NOT GLOB '*[^0-9a-f]*'),
  nombre  TEXT    NOT NULL CHECK (length(trim(nombre)) BETWEEN 1 AND 60),
  color   TEXT    NOT NULL CHECK (color <> '' AND color NOT GLOB '*[^a-z_]*'),
  visible INTEGER NOT NULL DEFAULT 1 CHECK (visible IN (0, 1))
) STRICT;

-- «Ocultar en Lumbre». El título y el día son para reconocerlo en la lista de Ajustes, también sin conexión.
CREATE TABLE oculto_google (
  id            INTEGER PRIMARY KEY,
  calendario_id INTEGER NOT NULL REFERENCES calendario_google (id) ON DELETE CASCADE,
  uid           TEXT    NOT NULL CHECK (length(uid) BETWEEN 1 AND 1000),
  -- Qué día de la serie, por su inicio original: así sigue oculto aunque lo muevan. Vacío es la serie entera.
  ocurrencia    TEXT CHECK (length(ocurrencia) BETWEEN 1 AND 40),
  titulo        TEXT    NOT NULL CHECK (length(titulo) BETWEEN 1 AND 500),
  fecha         TEXT    NOT NULL CHECK (date(fecha) IS fecha AND fecha >= '1900-01-01')
) STRICT;
CREATE UNIQUE INDEX oculto_google_unico ON oculto_google (calendario_id, uid, ifnull(ocurrencia, ''));
