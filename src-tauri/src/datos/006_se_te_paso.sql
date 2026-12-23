-- Migración 6. Qué eventos vienen de Cuando pueda, para poder recordar los que se pasan de fecha sin hacer.
-- Vacío en los eventos normales, que nunca se recuerdan.
ALTER TABLE evento ADD COLUMN tarea TEXT CHECK (tarea IN ('pendiente', 'hecha'));

-- Los que acaba de traer la migración 5 también cuentan. Solo se sabe con certeza si no hay ningún otro evento:
-- quien actualiza desde la versión 3. En los demás casos no se toca nada.
UPDATE evento SET tarea = 'pendiente'
  WHERE (SELECT count(*) FROM evento) = (SELECT CAST(valor AS INTEGER) FROM ajuste WHERE clave = 'aviso.calendario')
    AND (SELECT max(id) FROM evento) = (SELECT CAST(valor AS INTEGER) FROM ajuste WHERE clave = 'aviso.calendario');
