-- Migración 5. Lo que tenía fecha en Cuando pueda y seguía sin hacer pasa al calendario. Lo ya hecho se queda
-- donde estaba, con su fecha.

-- Cuántas cosas se han movido, para decirlo una vez.
INSERT INTO ajuste (clave, valor)
  SELECT 'aviso.calendario', CAST(n AS TEXT)
  FROM (SELECT count(*) AS n FROM pendiente WHERE fecha IS NOT NULL AND hecho IS NULL) WHERE n > 0;

INSERT INTO evento (titulo, clase, fecha, hora, minutos)
  SELECT texto,
    CASE
      WHEN texto LIKE '%examen%' OR texto LIKE '%exámenes%' OR texto LIKE '%parcial%' THEN 'examen'
      WHEN texto LIKE 'entrega%' OR texto LIKE '% entrega%' THEN 'entrega'
      WHEN texto LIKE 'cita %' OR texto LIKE '% cita %' OR texto LIKE '%dentista%' OR texto LIKE '%médico%' THEN 'cita'
      ELSE 'evento'
    END,
    fecha, hora, CASE WHEN hora IS NULL THEN NULL ELSE 60 END
  FROM pendiente WHERE fecha IS NOT NULL AND hecho IS NULL ORDER BY id;

DELETE FROM pendiente WHERE fecha IS NOT NULL AND hecho IS NULL;
