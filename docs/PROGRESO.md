# Progreso

**Fase actual:** versión 1.0.0, publicada en GitHub y en la [Microsoft Store](https://apps.microsoft.com/detail/9n3x1rptzm0w), que es la forma principal de instalarla en Windows desde el 1 de enero de 2027. Cómo se publica la siguiente está en `docs/DESARROLLO.md`. La parte 1 (Listas) está cerrada con el visto bueno de Germán del 29 de diciembre de 2026, con sus arreglos, y fusionada en `main`. La parte 2 (trofeos y álbum por rareza) está cerrada con el visto bueno de Germán del 30 de diciembre de 2026, con «Probar logros», y fusionada en `main`. La parte 3 (Google Calendar y segunda carpeta de copias) está cerrada con el visto bueno de Germán del 30 de diciembre de 2026 y fusionada en `main`. La **versión en inglés** está cerrada con el visto bueno de Germán del 30 de diciembre de 2026 y fusionada en `main`. La parte 4 (instaladores 1.0 y README) está hecha y espera las pruebas de Germán. La 6A está cerrada con el visto bueno de Germán del 25 de diciembre de 2026, con sus arreglos y mantener pulsado (etiqueta `fase-6a`, en `main`). Lo que era la 6B es ahora la parte 3.
**Instaladores 0.6.0:** hechos y probados el 26 de diciembre de 2026. Falta un Windows de verdad.
**Bienvenida:** aprobada el 25 de diciembre de 2026. Está en `main`.
**Ciudad, tour e instaladores:** fusionados en `main` el 25 de diciembre de 2026 (etiqueta `v0.5.1`). Falta probarlo en un Windows de verdad.

**Fase 1:** cerrada con el visto bueno de Germán el 23 de diciembre de 2026.
**Fase 2:** cerrada el 23 de diciembre de 2026 (etiqueta `fase-2`). Germán dio por bueno el diseño y pidió los cambios de abajo. Falta que haga sus pruebas manuales.
**Fases 3 y 4:** cerradas con el visto bueno de Germán el 24 de diciembre de 2026 (etiquetas `fase-3` y `fase-4`), con los ajustes de `ajustes-4` incluidos. Están en `main`.
**Fase 5:** cerrada con el visto bueno de Germán el 24 de diciembre de 2026 (etiqueta `fase-5`), con la rueda «telaraña», el logo «llama», los iconos nuevos, las dos rondas de retoques y las decisiones anotadas. Está en `main`.

## Camino a la 1.0

Pedido por Germán el 29 de diciembre de 2026. Una parte cada vez, y cada una espera su visto bueno.

1. **Listas.** Aprobada el 29 de diciembre de 2026, con arreglos.
2. **Trofeos y álbum por rareza.** Aprobada el 30 de diciembre de 2026, con «Probar logros».
3. **Google Calendar** de solo lectura y segunda carpeta de copias. Aprobada el 30 de diciembre de 2026.
4. **Versión en inglés.** Aprobada el 30 de diciembre de 2026.
5. **Instaladores 1.0 y README** (la «parte 4»). Hecha; falta que Germán la pruebe en su Windows, abra el repositorio y publique la versión. Está en «Versión 1.0.0», justo debajo.

### Versión 1.0.0

Pedida por Germán el 30 de diciembre de 2026. Hacer público el repositorio, publicar la versión y crear la etiqueta `v1.0.0` lo hace él.

**Revisión antes de abrir el repositorio.** Mirados los archivos, los 115 commits que había, las ramas, las etiquetas, los autores, los mensajes y los registros y artefactos de las 18 ejecuciones de Actions: sin claves, enlaces de calendario reales, bases de datos, copias ni correos personales. En los archivos se han quitado la ruta de una carpeta personal, el nombre de un navegador y unos ejemplos de la maqueta. El historial no se ha tocado.

**Cambios en la app**

- Los nombres de las fiestas se leen enteros en la semana, aunque ocupen otro renglón.
- **Fallo corregido:** al actualizar desde la 0.5.1 hay varias migraciones, y cada una entraba por su lado. Si fallaba la segunda, la base se quedaba a medio camino, aunque el aviso decía que estaba como antes. No se perdían datos, y la copia previa estaba. Ahora entran todas o ninguna (`migrar`, en `src-tauri/src/datos/base.rs`). Lo encontró la prueba del `.deb` y tiene su test.
- El aviso de ese fallo ya no dice «avisa a quien te la pasó».

**Portátil sin memoria, 30 de diciembre de 2026, 16:12.** Lo provocó Claude, no Lumbre. Buscando un fallo intermitente, lanzó desde el terminal un bucle que ejecutaba el binario de los tests de Rust cuatro veces por ronda. La espera entre rondas estaba mal escrita: `wait` recibía el texto «$!» en vez de los números de proceso, fallaba al momento y empezaba otra ronda. Quedan registros de 994 copias; ninguna llegó a acabar.

- **Cómo se sabe:** los registros del bucle (249 rondas), los PID de las carpetas que quedaron sin borrar (994, los mismos que los registros) y los avisos del sistema nombran ese binario. La espera rota se ha reproducido con `sleep`.
- **La app no puede hacerlo.** Ni la 1.0.0 ni la 0.5.1 ni la 0.6.0 se lanzan a sí mismas: solo abren el navegador y, en Windows, `curl`. El binario de los tests no va en los instaladores.
- **Protección:** `src-tauri/src/procesos.rs`. Solo desde ahí se preparan otros programas, y se niega a lanzar Lumbre; un test mira que nadie se lo salte. El binario de los tests se cierra solo si ya hay cuatro copias. Comprobado con doce a la vez: siguen cuatro y se cierran ocho.
- **Límites:** `scripts/limites.sh` pone tope de memoria y procesos a tests, compilaciones y app de prueba, y no deja dos tareas pesadas a la vez. `npm run check` va ahora paso a paso: pico de 1,5 GB y 136 tareas.
- **Sin explicar:** el fallo intermitente que se buscaba. Las comprobaciones de Rust fallaron una vez, sin que quedara escrito cuál, y no ha vuelto a pasar, tampoco con el procesador frenado al 40 %.

**Licencias.** MIT para Lumbre. `npm run licencias` hace el archivo con las de terceros y las pruebas de Actions miran que esté al día. Va dentro de los dos instaladores.

**Instaladores**

- El de Windows pregunta el idioma, español o inglés, y lo recuerda. Al actualizar sigue sin ofrecer desinstalar ni borrar los datos.
- `publisher` se queda en «Lumbre»: es parte de la clave del registro donde se busca la versión anterior. Si cambia, al actualizar no la encuentra.
- Las pruebas actualizan desde la 0.5.1 y la 0.6.0, y tienen una fase nueva, `novedades`: listas, enlaces, un calendario inventado, el llavero y la segunda carpeta, en la app ya instalada.
- Los `.deb` y `.exe` de esas dos versiones caducan en Actions el 1 de enero de 2027. Para la siguiente, el flujo tiene que bajar la anterior de la publicación `v1.0.0`.

**Dónde está (31 de diciembre de 2026).** Los instaladores definitivos salieron de `e724f33`, en la ejecución 52879348087 de Actions. Los commits posteriores solo cambian guiones de prueba y documentos, así que la etiqueta `v1.0.0` va en `e724f33` y la crea GitHub al publicar el borrador.

- Linux, en verde: Ubuntu 22.04, 24.04 y 26.04, y Debian 12 y 13.
- Windows, en verde en tres equipos, uno sin WebView2 (ejecución 52884767352): instalar en los dos idiomas, actualizar desde la 0.5.1 y la 0.6.0, desinstalar, calendario, Administrador de credenciales, enlaces, listas y segunda carpeta.
- Las dos ejecuciones de Windows anteriores fallaron por el guion que maneja la ventana de elegir carpeta, no por Lumbre.
- Los archivos del borrador son los probados, byte a byte.
- Los instaladores 0.5.1 y 0.6.0 están guardados fuera del repositorio, en `Documentos/Lumbre-instaladores` de Germán.
- No se ha probado en un Windows 10 u 11 de casa: los equipos de GitHub son Windows Server.

Falta, y lo hace Germán: probarla en su Windows, abrir el repositorio y publicar el borrador.

**Control Inteligente de Aplicaciones (31 de diciembre de 2026).** Ya publicada la 1.0.0, a un amigo de Germán con Windows 11 le bloqueó el instalador, sin dejarle continuar. Según Microsoft, no admite excepciones para una sola app: o se desactiva o la app va firmada. Está avisado en los dos README y en las notas de la versión, sin recomendar desactivarlo. Los instaladores, con sus `LEEME`, y la etiqueta no se han tocado.

**Capturas y GIF.** Los hace la app 1.0.0 compilada con `npm run compilar:medir`, con datos inventados: `scripts/imagenes/`. Primero `datos.py`, después `hacer.mjs` y al final `preparar.py`.

### Microsoft Store

Pedida por Germán el 31 de diciembre de 2026. Se hizo en la rama `tienda`. La envió él, y está publicada y firmada por Microsoft. Eligió que los datos de esta versión vayan en `C:\Users\<usuario>\Lumbre`.

- **Comprobado antes de construir** (ejecución 52994657881, paquete mínimo, en Windows Server 2022 y 2025 y en un Windows 11): la carpeta no se redirige, sobrevive a actualizar, restablecer y desinstalar, y se reutiliza al reinstalar. Las entradas del Administrador de credenciales también se quedan. Lo de AppData se borra.
- **Hecho:** paso desde la versión de la web, aviso, segunda carpeta y llavero separados, dónde están los datos en Ajustes, paquete, política de privacidad y ficha. Las reglas están en la especificación.
- **En Linux,** con la app compilada para la tienda, el paso desde la 0.5.1, la 0.6.0 y la 1.0.0 va bien con `completa.sh`.
- **Permiso antes de guardar,** pedido por Germán por la norma 10.5.5 (políticas 7.20, releídas el 31 de diciembre de 2026). Solo en la versión de la tienda. Las reglas están en la especificación.
- **El paquete definitivo** salió de `66c7f84`, en la ejecución 53007992119: `Lumbre-1.0.0-Tienda.msix`, sin firmar, SHA-256 `1359626527e543a0d8353cfc6d00dd221f2a719877c6496274dd543b32b51e46`. Los commits posteriores solo cambian guiones de prueba y documentos. El de la ejecución 53000589933 (`b22d9dd4…`) no pide permiso y no vale.
- **En Windows,** con ese paquete, en Server 2022 (desde la 0.5.1), Server 2025 (desde la 0.6.0 cerrada de golpe, y desde la 1.0.0) y Windows 11 (desde la 1.0.0), pasa: salir dos veces sin aceptar y que no quede ni la carpeta, aceptar con el teclado, datos y copias iguales, original intacto, aviso, exportar, importar, desinstalar la de la web sin tocar la nueva, actualizar, desinstalar, reinstalar, volver a preguntar al borrar los datos, y desde cero en los dos idiomas. Desde la 1.0.0, también en Windows 11, la segunda carpeta en la ventana del sistema y restaurar.
- **Kit de certificación:** PASS en los tres Windows Server. De las opcionales falla «Blocked executables», porque Lumbre abre otros programas: el navegador, el explorador y `curl`. El Windows 11 de GitHub no trae el kit.
- **Quinta y última ejecución** (53012355820), autorizada por Germán, con ese mismo paquete y sin compilar otro: su suma se compara al empezar. Solo lo que faltaba, todo en verde en Server 2022, Server 2025 y Windows 11:
  - Quitar un calendario en una versión borra su enlace y no toca el de la otra, en los dos sentidos.
  - El calendario inventado: se conecta, sale en el mes, su enlace solo está en el Administrador de credenciales y al quitarlo se borra.
  - El aviso de WebView2, en los dos Server: se lee entero en los dos idiomas y se cierra bien.
- **Los rojos de la cuarta** (53007992119) eran de los guiones: Edge se quedaba abierto y `cmdkey` no admitía los nombres de las entradas. Corregidos.
- **README y notas (1 de enero de 2027).** Los dos README llevan a la tienda, con la insignia oficial, y el `.exe` queda plegado en «Otras formas de instalar», con su SHA-256. Hay un apartado para pasar del `.exe` a la tienda, y están corregidos las actualizaciones, dónde están los datos y qué pasa al desinstalar. En las notas de la 1.0.0 la tienda va arriba; los archivos y la etiqueta no se han tocado. La web del repositorio es la ficha de la tienda.
- **Pendiente para la próxima versión:** los LEEME del `.exe` todavía explican cómo saltarse el aviso de Windows, porque van con la 1.0.0 publicada. Y las pruebas de Actions que actualizan desde la 0.5.1 y la 0.6.0 se quedan sin sus archivos el 1 de enero de 2027.
- **Sin comprobar:** un Windows 10 u 11 de casa, y si el Control Inteligente de Aplicaciones deja pasar la de la tienda, ya firmada.
- Para repetirlo con un paquete ya hecho: `-f que=probar-pendiente -f de=EJECUCIÓN -f suma=SHA-256`.

### Versión en inglés

Pedida por Germán el 30 de diciembre de 2026. Los instaladores y el README van después.

- [x] 1. Sacar los textos de la interfaz a `src/idioma/es.ts` y `src/idioma/en.ts`, sección a sección, sin que cambie nada en español.
- [x] 2. Formatos por idioma: fechas, plurales, decimales, orden, búsquedas, CSV, texto rápido y ciudades.
- [x] 3. Elegir idioma: la primera vez, en Ajustes y al importar o restaurar.
- [x] 4. Los errores y diálogos de Rust, y la entrada del menú de aplicaciones.
- [x] 5. Tests: sin textos del otro idioma, nada cortado, cambiar de idioma no toca datos.
- [x] 6. Glosario, relectura de todo el inglés, capturas y prueba en la app compilada.
- [x] 7. Arreglos antes de fusionar: textos cortados en español, `npm run cortes` con lo que se despliega y ciudades en los dos idiomas.

Decisiones de partida:

- `es.ts` manda y `en.ts` tiene su mismo tipo: si falta una traducción, no compila.
- Los textos se leen al pintar (`tx.seccion.clave`), nunca se guardan en constantes: así el idioma cambia al instante.
- En la base solo se guarda el ajuste `idioma`. No hace falta migración.
- Al escribir números valen la coma y el punto. Lo que podría ser mil o uno y pico («1.234» en inglés, «1,234» en español) no se adivina: se avisa.
- El texto rápido se escribe en el idioma de la app. En inglés, «1/2» es el 1 de febrero, y «sun» o «sat» solo son días con «on» delante o una hora detrás.
- El CSV en inglés va con comas y punto decimal; en español sigue con punto y coma y coma decimal.
- La primera vez se propone el idioma del sistema: español si está en español, catalán, gallego o vasco, e inglés en lo demás. A quien ya tenía datos no se le pregunta y sigue en español.
- Al restaurar en Ajustes vuelve el idioma de la copia. Si es de antes de que hubiera idiomas, se queda el que esté puesto. En la bienvenida manda el que se acaba de elegir.
- En Rust, un error guarda qué ha pasado y no cómo se dice (`src-tauri/src/textos/`): se escribe al enseñarlo, así que un aviso ya guardado también cambia de idioma.
- Los textos cortados se buscan con `npm run cortes`, en un navegador: necesita un Chromium y por eso va aparte de `npm run check`.
- Las fiestas de la semana se leen enteras en inglés siempre, y en español con la ventana estrecha: van debajo del dibujo y las palabras largas se parten con guion (`partible`). Con la ventana normal, en español se quedan en dos renglones, como estaban, por decisión de Germán.
- En la ventana estrecha, el motivo de una pausa va debajo del número del día y ocupa el sitio de un evento.
- `npm run cortes` pulsa todo lo que se puede pulsar, rellena los campos y pasa el puntero, a 720 y a 1280 px. A 1920 solo mira cada pantalla recién abierta. En las listas pulsa las primeras filas, no todas.
- Una ciudad se busca en los dos idiomas a la vez y se junta por su número en Open-Meteo. A lo que solo conoce el otro idioma se le pide después su nombre en el de la app.
- El catálogo del paisaje se ordena siempre por el título en español: el orden entra en el sorteo.

Comprobado el 30 de diciembre de 2026, con datos inventados y la app compilada en un escritorio aislado:

- **Español igual que antes:** las 89 pantallas de `main`, en tres fechas y con todo abierto y cerrado, dan el mismo HTML. Solo se añade «Idioma» en Ajustes.
- **Primera vez, en los dos idiomas:** se propone el del sistema, se elige una vez y al reabrir no se pregunta. La plantilla crea los hábitos en ese idioma y el recorrido sale una vez.
- **Cambiar en Ajustes:** al instante. En la base solo cambia la fila `idioma`.
- **Exportar en inglés e importar en español:** las mismas filas, salvo el idioma, que es el elegido al importar.
- **Actualizar desde la versión instalada** (`fase-6a-29-ge12e81c`), con el sistema en inglés: sigue en español, sin preguntas de idioma ni recorrido. 3.171 filas en 24 tablas, ninguna cambia. No hay migración, y la copia previa se hace igual.
- **Errores de Rust en inglés:** base dañada y base de una versión más nueva.
- **Textos cortados:** ninguno en los dos idiomas y los cuatro estilos, a 720, 1280 y 1920 px, salvo la excepción de abajo. Lo que se despliega sacó cortes nuevos, ya corregidos, todos en el calendario y en el año de Hoy: el motivo de una pausa, los títulos de semana largos en Editorial y los botones «Año» y «Mes» al mirar un día.
- **Ventana normal:** a 1280 px, 32 pantallas en español (calendario, Dinero y Hoy, en los cuatro estilos) son idénticas píxel a píxel a las de antes. Solo cambia el motivo de una pausa cuando antes no cabía.
- **Ciudades:** «Londres» y «London» contra Open-Meteo de verdad, en los dos idiomas: sale la primera y una sola vez. También Sevilla y Nueva York.
- **CPU:** 15,0 % de un núcleo, frente al 14,7 % de la instalada.

Sin comprobar: la app en Windows, y los avisos de Google en inglés contra un Google de verdad.

Excepción aceptada: en español y con la ventana normal o más ancha, «Semana Santa: …» e «Incorporación de Málaga a la Corona de Castilla» se cortan en el segundo renglón de la semana, según el estilo. El nombre entero sale al pasar por encima.

### Parte 1: Listas

Plan, por pasos. Cada uno se cierra con `npm run check` en verde, commit, rama subida y este apartado al día.

- [x] 1. Datos: migración 8, que solo añade tablas, copias, exportar e importar.
- [x] 2. Reglas, en funciones puras con tests: campos, plantillas, buscar, ordenar, filtrar, duplicados, pegar, resumen, elegir al azar, CSV y enlaces.
- [x] 3. Iconos en los cuatro estilos, la sección, la portada y crear una lista.
- [x] 4. Dentro de una lista: añadir, pegar, las dos vistas, el detalle, mover, ordenar y borrar.
- [x] 5. Resumen, «Elige por mí», buscar en todas, CSV y la línea del calendario.
- [x] 6. Los cuatro estilos, animaciones, teclado y contraste en las 36 combinaciones.
- [x] 7. Datos de `npm run prueba`, ensayo de la migración desde la versión instalada, rendimiento con 1.000 elementos y capturas.

Decisiones de partida:

- Lo de siempre (nota, estado, precio…) son columnas del elemento, y qué se usa en cada lista va aparte: desactivar un campo no toca lo escrito.
- La nota se guarda de 0 a 100. Las estrellas y el 0 a 10 son dos formas de ver el mismo número, así que cambiar de una a otra no pierde nada.
- El estado son tres sitios con nombre propio: pendiente, a medias (opcional) y hecho. Así «Elige por mí» y el resumen saben cuál es cuál.
- Los números de listas, campos y elementos no se reutilizan nunca: «Deshacer» devuelve lo borrado a su sitio exacto.

Comprobado el 29 de diciembre de 2026:

- **Migración 7 → 8,** con una copia del ejecutable instalado (`fase-6a-7-g6796574`) y datos inventados: 3.085 filas en 17 tablas, ninguna cambia. Solo aparecen cinco tablas nuevas, y la copia previa es igual a lo que había.
- **En la app compilada:** crear una lista, añadir, editar, borrar, deshacer y exportar a CSV. Lo creado sigue ahí al cerrar y abrir.
- **Con 1.000 elementos,** en la app compilada: cambiar de vista, 84 ms; filtrar, 27 ms; marcar un favorito, 24 ms. La lista abierta gasta un 4 % de un núcleo.
- **Hoy,** con las listas de ejemplo: 14 % de un núcleo a 12 fps, y se puede usar en 1,6 s.
- **Uso completo en Chrome de pruebas,** con teclado y ratón, con «reducir movimiento» y a 800 × 600. Contraste en las 36 combinaciones, que ahora mira también las estrellas y los campos de buscar.

Decisiones confirmadas por Germán:

- El calendario no tiene un panel de detalle del día: pulsar un día abre Hoy en esa fecha. La línea de las listas va ahí, y otra más corta en «Todo el día» de la semana.
- El mapa se abre en Google Maps, directamente (`src/listas/enlaces.ts`).
- El CSV lleva solo los campos que la lista enseña.

#### Arreglos del 29 de diciembre de 2026

**El mapa no se abría.** Dos causas:

- **Lo que lo rompió:** las pruebas sin pantalla de Claude. Compartían la carpeta de sesión de Germán (`/run/user/1000`) y arrancaron en ella un segundo portal de documentos, que desmontó el suyo. Desde entonces Flatpak no podía abrir el navegador desde ningún programa. Las pruebas usan ya su propia carpeta. La sesión se arregló reiniciando `xdg-document-portal`, con permiso de Germán.
- **Lo que hacía parecer que no pasaba nada:** Lumbre no miraba el resultado ni avisaba. Y no basta con mirarlo: KDE responde que todo va bien aunque el navegador falle.

**Ahora:** el mapa, los enlaces y Open-Meteo pasan por el mismo sitio y siempre sale un aviso con «Copiar enlace». El mapa busca nombre y ubicación; antes, solo la ubicación. El navegador ya no hereda las variables que Lumbre se pone.

**Arrastrar para ordenar,** rehecho y usado en las dos vistas de Listas, la portada, los campos propios, los objetivos, sus pasos y las tarjetas de Hoy. Del calendario no se aprovecha el gesto, que va por casillas y horas.

**Pie de los diálogos,** arreglado en los tres estilos modernos y en todas las secciones.

Comprobado:

- **App compilada, con ratón y teclado simulados y datos de prueba, en un escritorio aislado:** arrastrar, Escape, desplazarse solo y soltar. Mapa, enlace y Open-Meteo, con un navegador de mentira que abre y otro que falla: la dirección llega bien escrita y «Copiar enlace» la copia entera.
- **En la sesión de Germán, con la app compilada y datos de prueba:** el mapa, un enlace de una lista y Open-Meteo se abren en su navegador predeterminado.
- **Importar y restaurar desde los botones de Ajustes:** tras importar lo exportado, las 22 tablas son idénticas; tras restaurar la copia, también.
- **Con 1.000 elementos:** 60 fotogramas por segundo al arrastrar y al desplazarse. Responde en 57 ms al coger y en 53 al soltar. Con cientos de filas cargadas hay una pausa de unos 120 ms cuando la pieza ya ha caído y nada se mueve; no se ha encontrado la causa.
- **En Chrome de pruebas:** las dos vistas en los cuatro estilos, teclado, «reducir movimiento» y el resto de sitios donde se ordena.

Sin comprobar: Windows (usa el mismo camino, con `rundll32`), el `.deb` instalado y un lector de pantalla de verdad.

### Parte 2: trofeos y álbum por rareza

Pedida por Germán el 29 de diciembre de 2026. Rama `trofeos`. Aprobada el 30 de diciembre; la tabla de rarezas se queda como está.

- [x] 1. Clasificación medida con una simulación, fichas, textos y cuándo se reconoce cada evento.
- [x] 2. Miniaturas: arreglar el tamaño, revisarlas todas y rehacer las que no se entienden.
- [x] 3. Los cinco trofeos, en píxel y en los tres estilos modernos.
- [x] 4. El aviso de logro.
- [x] 5. El álbum y su ficha.
- [x] 6. El panel secreto.
- [x] 7. `npm run prueba -- trofeos`, contraste, CPU, ensayo desde la versión instalada y capturas.

Decisiones de partida:

- **Sin migración.** Todo cabe en los ajustes, que ya entran en copias, exportar, importar y restaurar: `sorpresa.<id>` es lo visto, como hasta ahora; se añaden las capturas (`sorpresa.pescador.bota`), los colores del dragón (`sorpresa.dragon.lluvia`) y los avisos pendientes (`trofeos.avisar`).
- **Salir y verse son cosas distintas.** `salida.<id>` recuerda cuándo salió algo grande, para que el reparto siga igual aunque no se haya visto. Al álbum solo llega lo que se ha visto: se miden los píxeles suyos que quedan en pantalla (`src/paisaje/mirada.ts`, `src/trofeos/reconocer.ts`).
- El pescador conserva su ficha de siempre, con sus veces. Sus capturas empiezan por descubrir, porque hasta ahora no se apuntaba qué sacaba. Con los colores del dragón pasa lo mismo.

**La miniatura del dragón se montaba sobre la de al lado** porque el álbum tenía un tamaño mínimo de tres píxeles por píxel, aunque no cupiera: el dragón mide 150 de ancho y salía a 450 en un hueco de 210. Ahora el tamaño sale del hueco, para todas (`src/trofeos/medidas.ts`), y el dragón se ha redibujado enroscado.

Comprobado el 29 de diciembre de 2026:

- **Miniaturas en Chrome:** las 55, en los cuatro estilos, a 720 y 1920 px y a escala 100, 125 y 150 %. Ninguna se sale, se solapa ni deforma sus píxeles. Miradas una a una, ampliadas; en claro, tres necesitaban contorno.
- **Avisos en Chrome:** cinco segundos, de uno en uno, sin tomar el foco. Con el ratón encima esperan, y con «reducir movimiento» no hay ninguna animación. Con un «Deshacer» a la vez, no lo tapan ni a 720 × 480.
- **Lo forzado no cuenta:** el autobús lanzado desde el panel no avisa ni entra en el álbum; cuando después pasa solo, avisa como la primera vez. Un paso cumplido mientras se simula espera a la vuelta.
- **Actualizar** desde una copia del programa instalado (`fase-6a-17-g6c66ff0`), con datos inventados: el álbum y el resto de tablas quedan iguales, sin ningún aviso en cola. La versión instalada sigue abriendo esos datos.
- **CPU,** app compilada, 1920 × 1080 y lluvia. Sin avisos gasta lo mismo que `main`: 15 % enchufado. Con el dragón, unos 18 a 21 %, igual que `main`.
- **CPU con un aviso a la vista:** pasa del 20 %, unos segundos. La primera versión llegaba al 50 %, porque una animación suelta obliga a presentar la ventana 60 veces por segundo. Ahora se mueven con el reloj del paisaje (`src/trofeos/interfaz/alRitmo.ts`). Medido con batería, donde todo sube: en Píxel, de 20 a 29 % con rubíes y a 25 con bronce y plata; en Limpio, de 27 a 46; en Táctil, de 19 a 39, por la entrada y la salida fluidas. **Aceptado por Germán** el 30 de diciembre de 2026: la entrada y la salida se quedan fluidas en los modernos.
- **En la app compilada:** los cinco avisos en los cuatro estilos, y dos eventos naturales que se apuntan y avisan solos.

#### Probar logros

Pedido por Germán el 30 de diciembre de 2026, para ver los avisos cuando quiera desde el panel secreto.

- **Cola aparte y solo en memoria** (`src/trofeos/probar.ts`). La de verdad sigue en su ajuste y espera a que acaben las muestras.
- «Parar» sale en una barra al pie del panel mientras quede alguna: así está a mano aunque se haya bajado por la lista.
- **Comprobado:** un test prueba los 55 avisos y compara todo lo guardado antes y después. En Chrome, con clics, en los cuatro estilos y de 720 a 1920 px: cinco segundos cada uno, de uno en uno, sin tomar el foco; «Parar» deja intactos los reales pendientes; lanzar el dragón no avisa; con «reducir movimiento» no se mueven.

### Parte 3: Google Calendar y segunda carpeta

Pedida y aprobada el 30 de diciembre de 2026.

- [x] 1. Rust: migración 9, el enlace en el llavero, la descarga y la segunda carpeta de copias, con tests.
- [x] 2. Leer el iCal, en funciones puras con tests: repeticiones, excepciones, zonas, cambio de hora y contenido hostil.
- [x] 3. Los eventos en el calendario, en Hoy y en «Por delante», y su detalle.
- [x] 4. Ajustes: conectar, editar, quitar, ocultos y las dos carpetas de copias.
- [x] 5. Los cuatro estilos, animaciones y contraste en las 36 combinaciones.
- [x] 6. Calendarios inventados para probar, ensayo de la migración, rendimiento, búsqueda del enlace y capturas.
- [x] 7. Al restaurar o importar, decir antes de confirmar qué calendarios habrá que volver a conectar.

Decisiones de partida:

- **El enlace** vive solo en el llavero, con una clave al azar que no es secreta y que sí está en la base. Si el llavero falla, no se guarda en ningún otro sitio.
- **Los eventos descargados** están en la carpeta `google/`, fuera de la base: ni copias ni exportaciones los llevan.
- **La segunda carpeta** se apunta en `segunda.json`, también fuera de la base: hace falta justo cuando la base no se puede abrir.
- **Lleva una marca** (`lumbre-copias.txt`). Sin ella, Lumbre no escribe: así no llena por error el sitio donde se monta un USB que no está puesto.
- **Dependencias nuevas:** `keyring` 4.2.0 (el llavero; licencia MIT o Apache 2.0) e `ical.js` 2.2.1 (leer iCal; licencia MPL 2.0, sin modificar). Están en `CREDITOS.md`. `gtk`, `soup3` y `windows` se nombran ahora en `Cargo.toml`, pero Tauri ya las traía.

Comprobado el 30 de diciembre de 2026, en la app compilada, en un escritorio aislado con su propio llavero (GNOME) y calendarios inventados:

- **Google:** enlace equivocado, enlace que no existe, conectar dos (uno con 3.000 eventos), detalle, ocultar, sin conexión, enlace que caduca y quitar, que borra también su entrada del llavero. Sin llavero, avisa y no guarda nada.
- **Segunda carpeta:** elegirla con la ventana del sistema, quitarla, ponerla al día al volver, copias idénticas byte a byte y restaurar desde ella. Con el sitio del USB vacío no escribe.
- **Migración 8 a 9** desde la versión de Trofeos, con 3.171 filas inventadas: ninguna cambia, y la copia previa es idéntica.
- **El enlace de prueba** no aparece en la base, las copias, la exportación, la salida de la app ni lo que guarda WebKit.
- **Rendimiento**, a 1920 × 1080: 14-15 % de un núcleo con y sin Google. Arranque hasta usar Hoy: 1,6 s en los dos casos.
- **Contraste** en las 36 combinaciones y `npm run check` en verde.

**Probado por Germán** el 30 de diciembre de 2026, en su sesión: conectar su calendario de Google en la app de prueba. Va bien.

Pendiente de probar:

- **Un USB de verdad** como segunda carpeta: elegirlo, sacarlo, seguir usando Lumbre y volver a ponerlo. Solo se ha hecho quitando y poniendo una carpeta.
- **En un Windows de verdad.** Todo esto compila, pero no se ha ejecutado:
  - guardar, leer y borrar el enlace en el Administrador de credenciales, también tras reiniciar;
  - descargar un calendario, que ahí se hace con el `curl` del sistema, y quedarse sin conexión;
  - la ventana de elegir la segunda carpeta, y un USB que cambia de letra;
  - renombrar y comparar las copias en un USB con FAT o exFAT;
  - actualizar desde la 0.6.0 con la migración a la versión 9.

Decidido por Germán:

- Al restaurar o importar se borra del llavero el enlace de los calendarios que no están en esos datos. Antes de confirmar se dice cuáles habrá que volver a conectar: esos y los que vuelven sin enlace por haberse quitado después de la copia. Con la base dañada no se sabe su nombre, y se dice cuántos son.
- 14 copias diarias y 14 hechas a mano, cada cuenta por su lado.

Para volver a la versión de Trofeos hace falta también la copia `antes-de-migrar` que se guarda al abrir esta: no abre la base en la versión 9. Su programa está en `ejecutables/lumbre-trofeos`.

## Marcar en pausa

Arreglo pedido por Germán el 26 de diciembre de 2026, fuera de fase.

- **Dónde se bloqueaba:** en `sePuedeMarcar` (`src/habitos/racha.ts`), que usan la lista de Hoy, las tarjetas y la tabla de Hábitos. Además, el cálculo ignoraba lo marcado en pausa.
- **Ahora** lo hecho en pausa es un día hecho en todas las vistas. Lo demás, como antes. Las reglas están en el apartado 5 de la especificación.
- **Sin migración:** no cambia nada de lo guardado.
- **Decidido por Germán:** las marcas que ya había dentro de una pausa también cuentan. Una racha con marcas así sube al instalar; ninguna baja.
- La rueda sigue la misma regla que el contador del día: en pausa, un hábito entra solo si se ha hecho. Ánimo, energía y dinero, como estaban.
- **Comprobado:** tests de rachas, contador del día, color del mes y animaciones; y en Chromium, con datos de ejemplo y en los cuatro estilos, marcar, desmarcar y apuntar vasos.
- **Sin verificar:** en WebKit, que es donde corre la app, y con los datos reales.

## Instaladores 0.6.0

Llevan la 6A a quien tiene la 0.5.1. Actualizar es instalar encima.

- **Fallo grave que había en Windows:** al instalar encima, la opción marcada era desinstalar antes la 0.5.1, y ese desinstalador trae la casilla de borrar los datos. Ahora se salta esa página (`src-tauri/instalador/preguntas.nsh`): bienvenida, instalar y fin. Dice de qué versión a cuál se pasa y que los datos se conservan.
- **Con Lumbre abierta:** en Windows pregunta y la cierra. En Linux la cierra el paquete (`cerrar.sh`), solo si es `/usr/bin/lumbre`: la app de diario no la toca.
- **Si falla la migración o su copia previa:** aviso propio, «No he podido actualizar tus datos», y la base igual byte a byte. Antes decía que había copia aunque fuese la copia lo que había fallado.
- **Tour:** cuenta mantener pulsado, estilos y colores, y fechas especiales, en los mismos ocho pasos. La bienvenida vuelve a caber entera: desde lo del cumpleaños sobraban unos píxeles.
- **Estilos retirados:** la 0.5.1 no tenía estilos. Se prueba igual, con el ajuste puesto a mano: pasa a Píxel.

### Comprobado

- Con el `.exe` y el `.deb` de la 0.5.1 que se entregaron, y datos inventados metidos por ella en todas sus tablas: tras actualizar, todas las filas iguales (188 en Linux y 189 en Windows), y las rachas se leen igual en Hoy. La copia previa es idéntica. El cumpleaños se pregunta una vez.
- También: migración que falla, desinstalar y volver a instalar, y desde cero con bienvenida y tour.
- **Windows** Server 2022, 2025 y 2025 sin WebView2, en GitHub: todo bien.
- **Linux:** Ubuntu 22.04, 24.04 y 26.04, y Debian 12 y 13. Con el `.deb` final, todo bien en sistemas limpios montados en el portátil. En GitHub no hay ninguna ejecución de Linux en verde: la primera falló por los permisos del contenedor y la segunda en una comprobación que no contaba con que fuera sábado. Las dos cosas eran de la prueba y están corregidas; la corrección de la segunda solo se ha pasado en local.
- `revisar.py` sobre los dos archivos finales: nada personal.

### Archivos

- Compilados por la ejecución 51860270055, del commit `a2f6ffb`. Lo que cambió después son solo pruebas y documentos.
- Dos ejecuciones: 64 minutos (38 de Linux y 26 de Windows), que cuentan como unos 90, porque los de Windows valen el doble.
- El flujo ya no se lanza con etiquetas, sino con `gh workflow run`. `ANTERIOR` apunta a la ejecución de la 0.5.1, que caduca el 1 de enero de 2027: para la próxima versión hay que dar a las pruebas los archivos entregados de otra forma.

### Sin verificar

- Windows 10 y 11 de verdad, SmartScreen y el escalado de pantalla.
- El doble clic en el `.deb` en la tienda de cada sistema (se instaló con `apt`) y Linux Mint.
- Los nombres de los menús de animaciones que dan los LEEME.

## Arreglos de la fase 6A

### Plan

Cada bloque se cierra con `npm run check` en verde, commit, rama subida y este apartado al día. Al acabar no se fusiona ni se instala.

1. **Errores.** Botón de deshacer, contraste de todo en todos los estados (con test), barcos y animales por el agua, enganches de El Boquerón y tachado en el mapa mental.
2. **Marca del mes.** Solo por recaídas en lo que se está dejando.
3. **Animaciones** en todo lo que se pulsa, con inventario en `docs/ANIMACIONES.md`.
4. **Estilos.** Se quitan Cuaderno, Ventanas, Cartel, Mosaico y Terminal; entran Limpio, Editorial y Táctil.
5. **Escalones** con más detalle según lo largo que sea el objetivo.
6. **Fechas especiales** en el calendario: cumpleaños, vacaciones y fiestas.

Decisiones de partida:

- Las vacaciones van en una tabla nueva (migración 7, que solo añade). El cumpleaños y ocultar las fiestas son ajustes de los de siempre.
- Las fuentes nuevas se guardan como archivos en el repositorio, con su licencia: no se añade ninguna dependencia.

### Estado

- [x] Bloque 1
  - **Botón de deshacer.** Causa confirmada con capturas: no era la mezcla de colores, era el estilo Terminal. Quitaba el fondo a todos los botones con una regla que ganaba a la del aviso, y el texto se quedaba del mismo color que el aviso (contraste 1,00). Con el ratón encima cambiaba el color del texto y aparecía (14,4). Ahora el relleno y la tinta de un botón van siempre en pareja.
  - **Contraste.** `src/tema/contraste.test.ts` pinta todas las pantallas y diálogos con React, sin navegador, y resuelve los CSS de verdad con `src/desarrollo/cascada.ts`: textos 4,5:1; iconos, contornos y raya del foco 3:1; en normal, ratón encima, pulsado, foco y desactivado. Con el estilo Terminal, falla justo en ese botón. En Píxel encontró 480 casos: lo desactivado (iba con opacidad), contornos de campos y casillas, ejemplos de los campos, horas en las etiquetas y algún foco.
  - **Mar.** `mar.test.ts` pinta cada evento a diez anchos. Además del barco fantasma, pisaban la playa los delfines (con la ventana estrecha) y la moto de agua.
  - **El Boquerón.** En la pelea colgaba de un punto fijo del cielo. Ahora asoma por un tejado, se engancha a la torre de la Alcazaba y se va por el mismo sitio. `enganches.test.ts` comprueba todos sus eventos a diez anchos.
  - **Mapa mental.** Casilla y tachado animados, los mismos que en la lista.
- [x] Bloque 2. La marca sale solo por recaídas, también hoy, y no depende del color. En pausa no sale: ahí no se apunta nada.
- [x] Bloque 3. Inventario en `docs/ANIMACIONES.md`. Casillas, caras, pilas, escalones e iconos del menú son ahora piezas con partes que se mueven (`Casilla.tsx`, `Nivel.tsx`, `Escalera.tsx`, `Icono.tsx`). Revisado con tiras de fotogramas.
- [x] Bloque 4. Limpio, Editorial y Táctil, cada uno en su archivo (`src/estilos/estilo-<id>.css`), con su fuente, sus iconos (`iconosModernos.ts`), sus escalones y sus gestos. Quien tuviera uno de los retirados pasa a Píxel.
  - Comparados en Hoy, Calendario, Objetivos y Ajustes con el mismo color, también en blanco y negro.
  - El contraste pasa en las 36 combinaciones. A 900, 1180, 1280, 1500 y 1920 px no se sale nada; de paso, el año de Hoy ya cabe entero a 1500.
  - El logo y el icono del tiempo del letrero siguen en pixel art en todos los estilos.
- [x] Bloque 5. `escalera.ts` calcula el recorrido y cada estilo lo pinta en `Escalera.tsx`. El siguiente se señala siempre, también si es un descansillo o la meta. Probado de 3 a 40 pasos, con textos de más de cien letras y a 900 y 1280 px. Los datos de prueba llevan ahora un objetivo de doce pasos.
- [x] Bloque 6. Todo en `src/fechas/`: las reglas (`fiestas.ts`, `especiales.ts`) son funciones puras y los veinte dibujos están en `dibujos.ts`, en píxeles y en trazo.
  - **Migración 7:** solo añade la tabla `vacaciones`, con copia previa. Un test comprueba que las filas de la versión 6 quedan idénticas y que su exportación sigue entrando.
  - **Pascua** comprobada con 17 años conocidos y, de 1900 a 2200, que cae en domingo y dentro de sus límites.
  - **Feria:** la regla acierta en 2024, 2025 y 2026, comprobados con lo publicado. En los demás años el nombre dice «fechas aproximadas». El dibujo del paisaje sigue con sus fechas fijas, del 14 al 22 de agosto.
  - **Punto ciego del test de contraste, corregido:** en cada grupo de opciones solo medía la primera. Al distinguir elegidas y sin elegir apareció un fallo de Táctil, de 2,51:1 en el contorno de las teclas, ya arreglado.
  - Una base de la versión 7 ya no la abre la versión de diario actual, que solo conoce hasta la 6.

- [x] Mantener pulsado, con la 6A ya aprobada. `src/componentes/mantener.ts` lleva los tiempos y las reglas, sin React; `BotonMantener.tsx` lo usan «He caído», la tabla de Hábitos y los pasos en Hoy, la lista y el mapa. No había diálogos de confirmación que sustituir. El test de contraste mira la barra en las 36 combinaciones.

### Decidido por Germán al revisar los arreglos

- El consumo del dragón y del fénix se queda como está.
- El cumpleaños del 29 de febrero se marca el 28 los años que no lo tienen.
- **Pendiente menor:** el paisaje dibuja la feria siempre del 14 al 22 de agosto y el calendario la calcula cada año, así que pueden no coincidir. Se deja así por ahora.

### CPU de los arreglos

Maximizada a 1920 × 1080, en un escritorio virtual, sumando todos los procesos, a 12 fps. Mismo día y mismas escenas; «antes» es la 6A sin los arreglos.

| Escena | Antes | Ahora |
|---|---|---|
| Calma | 15,4 y 15,2 % | 15,2 y 15,1 % |
| Lluvia | 14,9 % | 14,9 % |
| Pelea | 18,1 % | 15,1 % |
| Dragón | 20,6, 19,7 y 18,5 % | 19,5, 19,0, 19,5 y 20,1 % |
| Fénix | 18,2, 19,0, 18,8 y 18,8 % | 19,7, 19,1, 20,7 y 18,6 % |
| Lluvia en Limpio, Editorial y Táctil | – | 16,6, 15,3 y 15,4 % |

La media queda por debajo del 20 %, pero durante el dragón y el fénix, que son raros y duran poco, alguna medida suelta lo pasa. Ya ocurría antes con el dragón. Bajarlo exige tocar el dibujo del paisaje, que en estos arreglos no se cambia.

### Comprobado en la app de verdad (WebKit)

Con una copia de la base de prueba en la versión 6: migra a la 7 con copia previa, las filas que había quedan iguales, pregunta el cumpleaños y, una vez contestado, no vuelve a preguntar. Si se cierra la app con la pregunta abierta, sale otra vez.

## Fase 6A

### Plan

1. **Interfaz.** Tiempo con icono y nombre, temperatura según la zona, tachado de «Cuando pueda», logo, microanimaciones y marca de fallos en el mes.
2. **Colores y estilos.** 9 colores y 6 estilos, con selector.
3. **Estaciones.** Es la base sobre la que se dibujan los eventos.
4. **Paisaje vivo.** Planificador, eventos, objetivos y panel del faro.

Cada bloque se cierra con `npm run check` en verde y este documento al día. Al acabar no se fusiona ni se instala.

Decisiones de partida:

- **Sin migración.** Lo nuevo cabe en la tabla de ajustes: colores, estilo, tramos de cada ciudad y qué pasos ya se celebraron. Así la versión de diario sigue pudiendo abrir la base.
- Las trece sorpresas de la fase 5 pasan al planificador nuevo, con el mismo nombre interno: el álbum no pierde nada.

### Estado

- [x] Bloque 1. Letrero con icono, temperatura y nombre del tiempo (nuevo «viento»: 39 km/h o más); si no se sabe, no se dice nada. Tramos en `src/tiempo/tramos.ts`; en otras ciudades salen de cinco años de Open-Meteo, una vez por ciudad (ajuste `tramos.LAT,LON`). Tachado y casilla que se dibujan (`Tachable.tsx`), placa del logo, microanimaciones en `src/estilos/movimiento.css` y `src/componentes/movimiento.ts` (lo que se cierra es una copia que se desvanece: nada espera) y aspa en el mes con los hábitos fallados. Una recaída en «dejar algo» cuenta como fallo; el margen de descanso, no.
- [x] Bloque 2. Nueve paletas en `src/estilos/colores.css` y seis estilos, cada uno en `src/estilos/estilo-<id>.css`; la lista está en `src/tema/temas.ts`. `temas.test.ts` lee las paletas y comprueba el contraste de cada pareja que se usa. Las miniaturas del selector (`Miniatura.tsx`) son un trozo de la app con los estilos de verdad, aislado en una sombra del documento. Ajustes `colores` y `estilo`; `public/tema.js` los adelanta al arrancar para que no parpadee. Los tonos 2 y 3 del año pasan del 50 y 74 % al 46 y 80 %, para que el número se lea en todas las paletas.
- [x] Bloque 3. `src/paisaje/estacion.ts` da el peso de cada estación en una fecha (funciones puras, con tests). La ciudad se vuelve a dibujar solo cuando cambia ese peso: árboles y flores en `ciudad.ts`, puestos, luces, hojas y nieve posada en `temporada.ts`, playa en `playa.ts`, ropa y golondrinas en `vida.ts`. La nieve posada es un número de 0 a 8 que vive en la memoria de la escena: baja al llover y vuelve en unos minutos. El panel secreto ya simula época y temperatura, y `LUMBRE_ESCENA` acepta `epoca`.
- [x] Bloque 4. 52 eventos, cada uno en su archivo de `src/paisaje/sorpresas/`; un archivo nuevo sale solo en el álbum, el panel y los tests.
  - **Reparto:** `cuando.ts` decide (funciones puras) y `frecuencias.ts` tiene todos los números. Lo cotidiano se elige cada 10 s y lo grande cada minuto. Nada sale con el paisaje fuera de la vista ni con movimiento reducido.
  - **Piezas comunes:** `elenco.ts` (gente a escala), `vehiculos.ts` (coches y helicóptero), `foco.ts` (señales), `cohetes.ts`, `heroina.ts` (La Biznaga) y `pesca/escena.ts`, que comparten el pescador, el tiburón y el calamar.
  - **Los que van por la calle** pasan por detrás de árboles y farolas y se pierden tras la Farola: a su derecha solo hay mar.
  - **Objetivos:** `src/objetivos/celebrar.ts`. Lo celebrado se guarda en los ajustes `celebrado.paso.N` y `celebrado.objetivo.N`. Lo que ya estaba hecho antes de esta versión tampoco se celebra al desmarcarlo y volver a marcarlo.
  - **Fondo:** molinos, pueblos y torres de vigía en la sierra.
  - **Panel secreto:** queda por debajo del paisaje, para ver lo que se lanza.

### Comprobado

- `npm run check` en verde: 395 tests de la web y 38 de Rust. `cuando.test.ts` vive 30 días minuto a minuto y mira descansos, topes y condiciones. `eventos.test.ts` pinta cada evento con cada forma, a tres anchos, y comprueba que se mueve, que dura lo razonable y que no hay destellos.
- En la app de verdad (WebKit), con datos inventados: temas, miniaturas, que se recuerdan al reiniciar, letrero con temperatura y la pelea.
- En Chrome: panel, celebraciones, desmarcar y volver a marcar, y movimiento reducido.

### CPU

Maximizada a 1920 × 1080, en un escritorio virtual, sumando todos los procesos. Tope: 20 %. Siempre a 12 fps.

| Escena | Antes (0.5.1) | Ahora |
|---|---|---|
| Calma, dos medidas | 14,5 y 14,4 % | 14,9 y 13,7 % |
| Lluvia | 13,0 % | 14,4 % |
| Nieve | 13,0 % | 12,6 % |
| Dragón | 17,9 % | 16,8 % |
| Fénix, el que más gasta | – | 18,2 % |
| Pelea | – | 17,5 % |
| Calamar con helicóptero | – | 15,1 % |

Los demás medidos (objetivo, persecución, San Juan, crucero, paraguas con lluvia) quedan entre 12,0 y 14,4 %. La app se puede usar entre 1,1 y 1,7 s después de abrirla, y ocupa unos 260 MB (antes, 250).

### Sin comprobar

- Windows, y la app en la sesión de escritorio normal: se ha medido en un escritorio virtual.
- El paso de las semanas en tiempo real: los cambios de estación y las frecuencias están comprobados con fechas simuladas.

## Ciudad, tour e instaladores

### Ciudad

- Se busca al pulsar «Buscar», no con cada letra. Las reglas están en `src/tiempo/ciudad.ts`; lo elegido es el ajuste `ciudad`, sin migración.
- El sol y la luna ya no miran la fecha del ordenador, sino el día que va por el sol de la ciudad: si no, con una ciudad lejana salía la luna a mediodía. Para Málaga da lo mismo que antes en 50.058 instantes de dos años.
- El letrero de Open-Meteo dice de qué ciudad es el tiempo.
- Comprobado: tests con Tokio, Lima, Fiyi y Tromsø; en Chrome, con la red de verdad y con una falsa, sin conexión, sin resultados, y con el tiempo de la anterior llegando tarde.

### Tour

- Está en `src/tour/`: los textos y la colocación son funciones puras; el componente solo mide y baja por la página. Sustituye al aviso de primeros pasos, que ya no existe.
- Para saber dónde está el faro, la escena dice su zona: es la misma que abre el panel.
- Comprobado: tests de los pasos, de la colocación y del faro; 29 comprobaciones en Chrome, a 1280, maximizada y en la ventana mínima, con teclado y con movimiento reducido. Capturas en `capturas/tour/`.

### Datos seguros

- Al abrir, la app cierra su carpeta a los demás usuarios (modo 700 en Linux), aunque ya existiera abierta: la de Germán está ahora en 775 y se cerrará al actualizar. Al exportar, `Documentos/Lumbre` se crea también cerrada; si ya existía, no se toca.
- La app anota su versión en el archivo `version` de la carpeta de los datos. Si al abrir es otra, guarda antes `copias/antes-de-actualizar-FECHA.db`. Estas copias no se borran solas.
- Comprobado con tests: la copia sale una vez por versión, se puede restaurar y no se repite si ya hay una de antes de migrar; la carpeta abierta se cierra.

### Instaladores

- Un `.exe` para Windows 10 y 11 de 64 bits y un `.deb`. Los compila GitHub Actions (`.github/workflows/instaladores.yml`), solo a mano o con una etiqueta `instaladores-N`. No publica nada: quedan 7 días en la ejecución. Lo compilado en el portátil no sirve para repartir: lleva dentro rutas de la carpeta personal.
- **Versión 0.5.1:** la fase 5 y lo añadido después. Antes ponía 0.1.0.
- **Windows, lo que hubo que cambiar:** asentar un archivo en el disco, abrir el enlace de Open-Meteo, enterarse de que la ventana está minimizada, los atajos y el menú de Edge (recargar, imprimir), y que la ventana quepa en pantallas pequeñas o con escalado. Está en `tauri.windows.conf.json` y detrás de `cfg(windows)`: en Linux no cambia nada.
- **Instalador de Windows:** en español, para el usuario y sin administrador. Trae el instalador pequeño de WebView2, que lo descarga si falta. Al desinstalar, borrar los datos es una casilla sin marcar y pide confirmación.
- **`.deb`:** compilado en Ubuntu 22.04, la versión más antigua con soporte que tiene el WebKit necesario.
- **Qué llevan dentro:** `scripts/instaladores/revisar.py` abre el instalador terminado y busca bases de datos, copias, capturas, claves, correos, rutas y nombres, también en UTF-16. La interfaz va comprimida dentro del programa, así que la prueba la lee además desde la app instalada. `io.github.gecasas.lumbre`, el identificador, lleva el usuario de GitHub: solo se ve como nombre de la carpeta de los datos.
- **Pruebas en sistemas limpios** (`scripts/instaladores/`), en Windows Server 2022 y 2025, Ubuntu 22.04, 24.04 y 26.04 y Debian 12 y 13: instalar una versión anterior, arrancar vacía, bienvenida, plantilla, tour, faro o atajo, marcar, cerrar, reabrir, instalar encima, comprobar la copia, exportar, desinstalar y volver a instalar. En Windows, además, dos ventanas, minimizar, partir sin WebView2 e instalar con un usuario sin permisos.
- La herramienta de pruebas de WebKit 2.50 (Ubuntu 22.04 y Debian 12) se cuelga al hacer capturas a mitad del tour. Ahí se prueba todo sin capturas; con capturas de pantalla hechas por fuera de ella, los ocho pasos se ven bien.
- Minimizar en Windows se prueba con una sola ventana. Al ordenarlo a dos a la vez, Windows dejó una sin minimizar 3 veces de 75; con una, 75 de 75 bien.
- **Entregados:** los de la etiqueta `instaladores-10`. Lo que cambió después son solo las pruebas de Windows, que se repitieron con esos mismos archivos.
- **Sin verificar:** Windows 10 y 11 de verdad (Server 2022 y 2025 son sus equivalentes, no lo mismo), el aviso de SmartScreen, el escalado al 125 o 150 %, la CPU y los fps en Windows, abrir el enlace de Open-Meteo con el navegador, la doble pulsación del `.deb` en la tienda de cada sistema y Linux Mint.

### Pruebas manuales en un Windows de verdad

1. Doble clic en el `.exe`. Puede salir «Windows protegió su PC»: «Más información», «Ejecutar de todas formas». Se instala en español y sin pedir contraseña de administrador.
2. Ábrela desde el menú Inicio. Sale la bienvenida, sin ningún dato, y las letras y los dibujos se ven nítidos, también con la pantalla al 125 o 150 %.
3. Cambia la ciudad, crea la plantilla y recorre el tour. Con la ventana maximizada, tres clics en el faro abren el panel.
4. Marca un hábito, cierra y abre. Sigue marcado y no vuelven a salir la bienvenida ni el tour.
5. Pulsa «Open-Meteo», arriba a la derecha. Se abre en el navegador.
6. Con el Administrador de tareas abierto, minimiza Lumbre. Su CPU baja casi a 0 y, al restaurarla, el paisaje sigue.
7. Instala otra vez encima y después desinstala sin marcar nada. Al volver a instalar, todo sigue ahí.

## Bienvenida

Rama `bienvenida`. Se prueba con `npm run prueba -- bienvenida`: abre la app sin nada guardado, cada vez como si fuera la primera. Lo de la vez anterior se aparta en `.prueba/`.

- La pantalla, la lista de la plantilla y «Añadir desde plantilla» en Hábitos. Las reglas están en `src/bienvenida/` y no tocan ni React ni la base.
- Una orden nueva, `crear_varios`, guarda los hábitos, las tarjetas y la respuesta en una sola transacción. No hay migración: la respuesta es un ajuste, `bienvenida`.
- **Arreglado de paso:** al cerrar cualquier diálogo se perdía el foco del teclado. Ahora vuelve al botón que lo abrió.

Comprobado: tests de cuándo sale, de la creación, de que no duplica y de que un fallo a medias no deja nada; 47 comprobaciones en Chrome, también solo con teclado y a 720, 1280 y 1920. En la app compilada: crear, matar el proceso y reabrir, cerrar el aviso y reabrir, un archivo malo, uno bueno, y una base inventada con hábitos y sin respuesta, donde no sale. Capturas en `capturas/bienvenida/`.

### Pruebas manuales de la bienvenida

1. `npm run prueba -- bienvenida`. Sale la bienvenida, sin menú y con «Usar una plantilla» destacada.
2. Pulsa Intro. Se abre la lista con cinco marcados y el botón «Crear 5 hábitos». Quita uno: «Crear 4 hábitos».
3. Toca un día de uno sin marcar. Se marca solo y el botón sube.
4. Pon 0 en la meta de Beber agua. Dice qué falla y no deja crear. Pon 6 y crea.
5. En Hoy empieza el tour. Recórrelo con «Siguiente» o con las flechas. En el último paso, tres clics en el faro abren el panel.
6. Hábitos → «Añadir desde plantilla». No están los que ya tienes y no hay nada marcado.
7. Cierra y repite el comando. Vuelve a salir la bienvenida. Elige «Ya tengo una copia» y abre `capturas/bienvenida/copia-de-ejemplo.json`: entra un año de datos inventados.
8. Repite el comando y elige «Empezar de cero». Entra sin hábitos, y el tour tiene un paso menos.

## La app de diario

- Es una copia de `main` en `~/.local/share/lumbre-app/lumbre`, fuera de `target`: compilar no la cambia. Se abre desde el menú de aplicaciones, «Lumbre», y usa los datos reales.
- **Cómo se actualiza:** al aprobar una fase se fusiona en `main` y se ejecuta `npm run instalar`. Comprueba, compila y cambia el archivo de golpe. No se actualiza sola.
- La versión de la fase anterior queda al lado, como `lumbre.anterior`, y `version` dice cuál está puesta. Reinstalar la misma fase con un arreglo no la pisa.
- `npm run instalar` pone también el icono, en diez tamaños, el acceso del menú y el del escritorio. Este se crea una sola vez: si lo borras, lo mueves o lo cambias, no se vuelve a tocar. Para que lo haga de nuevo, se borra `escritorio-hecho` de esa carpeta y se instala otra vez.
- **La hoja en blanco del menú (24 de diciembre de 2026):** KDE anota qué carpetas de iconos hay al arrancar la sesión, y la primera instalación creó dos nuevas con la sesión ya abierta. Ahora el instalador avisa a KDE de que hay iconos nuevos. Reproducido y comprobado en un Plasma aparte, con otra carpeta personal y datos de prueba: menú, buscador, escritorio, barra de tareas, ventana y doble clic.
- Al abrir una versión que cambia la base de datos se guarda antes una copia. Es `copias/antes-de-migrar-FECHA.db`, en la carpeta de los datos.
- La 6A pasa la base de la versión 6 a la 7: añade la tabla de vacaciones y no cambia nada más.

### Volver a la versión anterior

De la 6A a la 5. **La fase 5 no abre la base que deja la 6A:** avisa de que es de una versión más nueva y no la toca. Hay que volver también a la copia, y se pierde lo apuntado desde la actualización. Con Lumbre cerrada:

```
cd ~/.local/share/lumbre-app
mv lumbre lumbre.fase-6a
cp lumbre.anterior lumbre
echo fase-5 > version
cd ~/.local/share/io.github.gecasas.lumbre
mkdir base-apartada
mv lumbre.db* base-apartada/
cp copias/antes-de-migrar-*.db lumbre.db
```

Si hay varias copias `antes-de-migrar`, el último comando falla sin hacer nada: se escribe el nombre de la que toque. Lo apartado no se borra: al volver a la 6A se puede poner otra vez en su sitio.

Ensayado el 25 de diciembre de 2026 con el programa que estaba instalado (`fase-5-1-gc79c23c`), el de la 6A y una base inventada de 3.089 filas:

- Al abrir la 6A, la base pasa a la versión 7 íntegra y con todas las filas iguales. Antes guarda una copia, idéntica a lo que había. Al abrirla otra vez no hace nada más.
- La fase 5 no cambia ni un byte de la base en la versión 7. Con la copia en su sitio, la abre con todas las tablas como estaban.

## Hecho en la fase 1

- Base del proyecto: Tauri 2, React, TypeScript estricto y Vite, con `npm run check` y hook pre-commit.
- Menú lateral con engranaje y seis secciones, probado en Tauri y en Chrome con teclado y ratón.
- Motor del paisaje a 12 fps, con la escena como módulo intercambiable. Se detiene con la ventana minimizada.
- Sol, luna y fase lunar calculados en local, con tests.
- Málaga detallada: Alcazaba, Gibralfaro, catedral, Farola, puerto, espigón, paseo y tres barcos. Alba, día, atardecer, crepúsculo, noche con focos y lluvia.
- Panel de desarrollo: hora, fecha y lluvia.
- Medición en producción.

## Hecho en la fase 2, parte A

- Reglas puras en `src/habitos` y `src/reloj`: rachas, márgenes, avisos, pausas, archivo, cambios de configuración, «Ya llevaba esta racha», niveles del fuego y paso de medianoche.
- Base de datos en `src-tauri/src/datos`: esquema, migraciones, copias, restauración, JSON y cerrojo. `src/datos/datos.ts` es lo único que verá la interfaz.
- Carpetas en `~/.local/share/`: `io.github.gecasas.lumbre` (real), con `.desarrollo` y `.medicion` aparte. `LUMBRE_DATOS=/ruta` fuerza otra.
- Dentro: `lumbre.db`, `copias/`, `apartadas/` (bases sustituidas por estar mal) y `lumbre.lock`.

Medido en la app compilada, en el disco del portátil, el 23 de diciembre de 2026:

| | Resultado |
|---|---|
| Guardar una marca, ida y vuelta (200 veces) | 11 ms de mediana, 15 ms la peor |
| Cargar 20 hábitos con 10 años diarios (en `/tmp`, en memoria) | 37 ms |
| Calcular esas 20 rachas | 24 ms |

También en la app compilada: crear, borrar, restaurar y comparar (idéntico), segunda ventana bloqueada y datos intactos tras matar el proceso.

## Hecho en la fase 2, parte B

- Hoy: hábitos, flechas de día, franja «Ayer te quedó sin marcar», pausa activa y fuegos de siete niveles.
- Sección Hábitos: semana (dos si la ventana pasa de 1500 px), crear, editar, archivar, recuperar y borrar. Pausas por rango o sin fecha de fin.
- Ajustes: exportar, importar y restaurar copias. Pantalla propia si la base está mal; «empezar de cero» pide confirmación.
- Migración 2: tabla `no_hecho`, para recordar «No lo hice».
- Ejemplos para capturas con `?ejemplo=normal|riesgo|ayer|pausa|fuegos|vacio`. Viven en memoria y no entran en el paquete final.
- `guion=[…]` en `LUMBRE_ESCENA`, solo en la compilación `medir`: maneja la app de verdad para probarla en WebKit (`src/desarrollo/guion.ts`).

Cambios pedidos al cerrar: barra de desplazamiento superpuesta, fuegos quietos y grises en pausa, sección Hábitos a todo el ancho, «Deshacer» visible tras «He caído», frase del margen y pantalla vacía recompuesta.

**La captura de la pausa: eran los datos de ejemplo, no el cálculo.** El ejemplo creaba las rachas ya terminadas antes de la pausa, así que no había nada dentro que descontar; en los de «dejar algo» sí. Ahora usa el mismo historial que el día normal y Gimnasio baja de 17 a 14 (lunes, martes y hoy) y Estirar de 6 a 3. Hay un test con ese caso exacto para los tres tipos.

### Rendimiento al cerrar la fase 2

App compilada, enchufado, 23 de diciembre de 2026. CPU en porcentaje de un núcleo, sumando todos los procesos, 9 segundos.

| | Límite | Resultado |
|---|---|---|
| CPU, 1280, despejado | 20 % | 14,8 % |
| CPU, 1280, lluvia | 20 % | 15,8 % |
| CPU, maximizada, despejado | 20 % | 15,8 % |
| CPU, maximizada, lluvia | 20 % | 16,6 % |
| CPU, maximizada, lluvia y 14 fuegos | 20 % | 15,8 % |
| CPU, maximizada, lluvia y en pausa | 20 % | 18,1 % |
| Arranque hasta usar Hoy, con la caché caliente | 2 s | 1,0 s |
| Memoria | sin objetivo | 213-219 MB |
| Marcar un hábito, en WebKit | 100 ms | 16 ms |

Con batería y ahorro de energía, el mismo trabajo ocupa más porcentaje de un procesador más lento: entre 18 y 20 %, y 22 % con 14 fuegos. Lo que quede fuera de la vista al desplazar ya no se pinta.

Comprobado en la app compilada: medianoche con reloj simulado, también con un formulario a medias; importar por la interfaz un JSON de la versión 1; exportar; un JSON roto no cambia nada; todo sigue tras matar el proceso.

## Hecho en la fase 3

- Ánimo y energía: escalas de 5 con caras y pilas de píxel, gráfica de 14 días y nota.
- Seguimiento: hábitos de contador o cantidad y tarjetas sueltas. Crear, editar, ordenar, archivar, recuperar y borrar.
- Cuando pueda y «Vaciar cabeza», con fechas escritas a mano («jue 16:30», «15/1», «mañana», «5 de enero»).
- Rueda en píxeles, con lista de mejor a peor. Dinero está preparado (`dinero` en `calcularRueda`) y no aparece.
- Año, con vista mensual, años anteriores y teclado.
- Ajustes: qué bloques se ven.
- Migración 3. Los contadores que ya existían pasan a ser tarjetas. Los JSON de las versiones 1 y 2 se importan.
- Ejemplos nuevos: `?ejemplo=ano` y `?ejemplo=pocos`.

Comprobado: tests de reglas y de datos; 59 interacciones en Chrome; en la app compilada, ánimo, nota, tarjeta nueva y Vaciar cabeza siguen tras matar el proceso. Capturas a 720, 1280 y maximizada, y también en WebKit.

### Rendimiento de la fase 3

App compilada, enchufado, 23 de diciembre de 2026, con un año de datos en SQLite (1.748 registros). **La sesión estaba bloqueada**, así que la CPU y el arranque se midieron en un escritorio virtual de KWin (`capturas/.herramientas/virtual.sh`), en Wayland y sin XWayland. Sin hábitos da 13,6 %, lo mismo que con pantalla en la fase 1. Conviene repetirlo con la pantalla encendida.

| | Límite | Resultado |
|---|---|---|
| CPU, 1280, despejado | 20 % | 13,4 % |
| CPU, 1280, lluvia | 20 % | 14,9 % |
| CPU, maximizada, despejado | 20 % | 13,6 % |
| CPU, maximizada, lluvia | 20 % | 18,8-19,1 % |
| CPU al bajar hasta las tarjetas / hasta el año | 20 % | 7,1 % / 0,9 % |
| Arranque hasta usar Hoy, con el procesador en reposo | 2 s | 1,46 s (1,41 s sin datos) |
| Memoria | sin objetivo | 231-237 MB |
| Marcar, mediana / peor (con pantalla) | 100 ms | 16 / 21 ms |
| Ánimo, tarjeta, mes, cambiar de día, peor caso (con pantalla) | 100 ms | 33 ms |

## Hecho en la fase 4, parte A

Solo datos y reglas: la app se ve igual que en la fase 3.

- Migración 4: `evento`, `categoria`, `movimiento`, `limite`, `objetivo` y `paso`. Entran en las copias y en exportar e importar. Los JSON de las versiones 1 a 3 se importan.
- Calendario: semanas de un mes, próximos eventos, mover, estirar, reparto de los que coinciden, texto rápido y validación.
- Dinero: cantidades escritas a mano sin perder céntimos, balance, 6 meses, reparto por categorías, límite y nota para la rueda.
- Objetivos: progreso, siguiente paso, orden y validación.

Comprobado: 34 tests de Rust y 201 de TypeScript. En la app compilada, una base de la versión 3 con un año de datos pasa a la 4 sin perder nada, deja copia previa y se abre en 1,5 s.

Falta para la parte B: la interfaz, que lo de Cuando pueda con fecha pase al calendario, conectar el eje de Dinero y los bloques Por delante, Dinero y Objetivos de Hoy.

## Hecho en la fase 4, parte B

- Calendario: mes y semana. Crear con + o en un hueco, arrastrar, estirar, editar, borrar y deshacer (botón o Ctrl+Z). Texto rápido solo desde +. Pausas en su color.
- Cuando pueda: lo que lleva fecha va al calendario. La migración 5 mueve lo que ya estaba escrito y lo avisa una vez.
- Dinero: ingresos y gastos, balance, 6 meses, categorías y límite. Su eje está en la rueda, con «Cómo se calcula».
- Objetivos: pasos, orden, archivo, lista y mapa mental.
- Hoy: Por delante, Dinero y Objetivos. Los vacíos comparten una sola línea.
- `npm run prueba`: abre la fase 4 (o la 3) con datos inventados en `.prueba/`. Los ejecutables guardados están en `ejecutables/`, fuera de git.

Comprobado: 34 tests de Rust y 216 de TypeScript; el uso completo en Chrome, a 1280; capturas a 720, 1280 y maximizada. En la app compilada: una base de la versión 3 pasa a la 5 y su pendiente con fecha aparece una sola vez, en el calendario; arrastrar un evento; y un evento y un paso siguen tras matar el proceso.

### Rendimiento de la fase 4

App compilada (sin la optimización final de enlazado, para ir más rápido), enchufado, 23 de diciembre de 2026, con un año de datos. **Sesión bloqueada**, así que se midió en un escritorio virtual, como la fase 3.

| | Límite | Resultado |
|---|---|---|
| CPU, 1280, despejado / lluvia | 20 % | 13,3 % / 14,1 % |
| CPU, maximizada, despejado / lluvia | 20 % | 13,6 % / 19,4 % |
| CPU en Calendario | 20 % | 1,0 % |
| CPU en Hoy, con el paisaje fuera de la vista | 20 % | 7,2 % |
| Arranque hasta usar Hoy, mediana / peor de 5, con la caché caliente | 2 s | 1,56 / 1,58 s |
| Memoria | sin objetivo | 219-239 MB |
| Marcar un hábito, mediana / peor | 100 ms | 18 / 26 ms |
| Abrir Calendario / Dinero / Objetivos | 100 ms | 17 / 19 / 15 ms |
| Volver a Hoy | 100 ms | 60 ms |
| Cambiar de día en Hoy, mediana / peor | 100 ms | 27 / 38 ms |

Maximizada y con lluvia queda muy poco margen: 19,4 %, y dos medidas iguales pueden diferir en uno o dos puntos.

## Hecho en los ajustes de la fase 4

- Paisaje más barato, con el mismo tamaño, detalle y fotogramas (tabla de abajo).
- «Se te pasó» en Hoy. La migración 6 anota qué eventos vienen de Cuando pueda.
- Borrar un objetivo con pasos pide confirmación, y después aún se puede deshacer.
- Revisión de las fases 3 y 4. Fallos corregidos:

| Fallo | Qué pasaba |
|---|---|
| Vaciar cabeza recortaba | Una línea de más de 300 letras perdía el final sin avisar. Ahora lo dice y no deja guardar |
| Vaciar cabeza y Escape | Un Escape sin querer borraba todo lo escrito. Ahora sigue ahí al volver a abrir |
| Pegar pasos en un objetivo | Los de más de 200 letras se recortaban. Ahora lo dice |
| Hora de un evento | Al borrar y reescribir «Desde», cambiaba lo que duraba: de 10 a 11 pasaba a ser de 16:30 a 2:00 |
| Categoría archivada | Se proponía por el nombre y se guardaba sin verse en el formulario |
| Meses futuros en Dinero | Decían «Sobraron 750 €» |
| Fallos callados | Ordenar, recuperar o editar en la lista no decían nada si no se podía guardar |
| «Deshacer» caducado | Seguía activo tras importar o restaurar, y el de crear un objetivo, tras editarlo |

Recortes, hora, categoría, meses futuros y fallos callados tienen test. El de Escape solo se probó usándolo en Chrome, y el «Deshacer» caducado se vio leyendo el código y no tiene prueba. En la importación, las copias y las migraciones no se encontró ningún fallo.

Comprobado: 35 tests de Rust y 225 de TypeScript, el uso en Chrome y capturas a 720, 1280 y maximizada. En la app compilada: bases de las versiones 3 y 5 pasan a la 6 sin perder nada, y «Hecho» sigue tras matar el proceso.

### Dónde se iba la CPU

Maximizada y con lluvia, de un 19 %: entre 12 y 13 puntos son presentar un fotograma, aunque solo cambie un píxel (es el suelo de WebKit); unos 3, las órdenes de dibujo, casi la mitad por el reflejo; y de 3 a 5, el recolector de memoria de WebKit durante los primeros segundos o tras pulsar algo.

Ahora el paisaje se compone en memoria y se entrega de una vez, el fondo se guarda entre fotogramas y el recolector usa un solo hilo.

### Rendimiento de `ajustes-4`

Enchufado, 23 de diciembre de 2026, con un año de datos y en un escritorio virtual, con la sesión bloqueada. La app final no permite forzar la lluvia, así que casi todo se midió con su gemela `medir`: mismo código y misma optimización, más el panel.

| | Límite | Antes | Ahora |
|---|---|---|---|
| CPU, maximizada, lluvia | 15 % | 19,4 % | 13,1-13,7 % |
| CPU, maximizada, despejado | 15 % | 13,6 % | 12,8 % |
| CPU, 1280, lluvia / despejado | 20 % | 14,1 / 13,3 % | 12,3 / 11,4 % |
| CPU, maximizada, lluvia y pulsando algo cada segundo y medio | 20 % | sin medir igual | 16,2 % |
| Arranque hasta usar Hoy, mediana / peor de 5 | 2 s | 1,56 / 1,58 s | 1,48 / 1,56 s |
| Marcar, mediana / peor | 100 ms | 18 / 26 ms | 13 / 20 ms |
| Cambiar de día, mediana / peor | 100 ms | 27 / 38 ms | 23 / 40 ms |
| Abrir Calendario / Dinero / Objetivos / Hoy | 100 ms | 17 / 19 / 15 / 60 ms | 18 / 16 / 15 / 44 ms |

Con el ejecutable final exacto, de noche y despejado: 11,6 % a 1280, 9,6-9,8 % maximizada y 240 MB. Ahí la ventana la maximizó el escritorio y no la app. De esa forma la gemela, con lluvia, también gasta menos (10,6 %), así que la cifra prudente es la de la tabla.

## Diseño (fase 5)

- Rueda de líneas finas, con relleno translúcido y nombres en varios renglones. El logo sustituye al engranaje y es el icono de la app. Iconos nuevos de Hábitos, Dinero y Ajustes.
- **Cambiar de versión:** en `src/diseno.ts`, `rueda` puede ser `telarana`, `petalos` o `curva`, y `logo`, `llama`, `hoguera` o `letra`. Después, `npm run compilar`, que rehace también el icono.
- Comparativas: `capturas/opciones/ruedas.png`, `logos.png` y `menu-antes-y-despues.png`.
- Comprobado: menú con ratón y teclado, y rueda a 720, 1280 y 1920. Un test coloca de 3 a 16 nombres de hasta 80 letras sin que se pisen.

## Fase 5: paisaje vivo

### Plan

1. **Tiempo.** Un parte de Open-Meteo como mucho cada 30 minutos, pedido después de que Hoy se pueda usar. Se guarda resumido en los ajustes que ya existen: sin migración, la versión diaria sigue pudiendo abrir la base. Temperatura en el letrero; fuente y aviso de «sin actualizar», arriba a la derecha.
2. **Cielo.** Siete tiempos en una tabla. Despejado y lluvia se quedan como estaban.
3. **Vida.** Gente en el paseo según la hora y el tiempo, ventanas que cambian de noche, gaviotas de día y un pesquero más.
4. **Sorpresas.** Un archivo por sorpresa en `src/paisaje/sorpresas/`; el motor, el álbum y el panel leen la carpeta. Cuándo sale cada una lo decide una función pura con la fecha, el historial y el azar como parámetros. Primero, los Reyes Magos.
5. **Álbum y panel secreto.** Lo forzado vive solo en la memoria y aparte del reloj de la app.
6. **Rendimiento**, medido con lluvia y sorpresa a la vez, y pruebas.

### Hecho

- Tiempo de Málaga con Open-Meteo, siete cielos, temperatura media en el letrero y fuente con enlace arriba a la derecha.
- Gente (también con perro o paraguas), ventanas que cambian de noche, gaviotas y un pesquero más.
- Trece sorpresas, una por archivo, con su dibujo para el álbum. Para añadir otra basta con crear su archivo en `src/paisaje/sorpresas/`: `reyes.ts` sirve de ejemplo.
- Cuándo salen: `src/paisaje/cuando.ts`. Un test simula cuatro meses de uso.
- Álbum en el menú, con las que faltan en silueta.
- Panel secreto: tres clics seguidos en la Farola o Ctrl+Mayús+F.

### Rendimiento de la fase 5

Enchufado, 24 de diciembre de 2026, con seis meses de datos inventados, en un escritorio virtual de 1920×1080 y con la gemela `medir` del ejecutable final. Una medida de 8 segundos por caso, siempre a 12 fps.

| Caso | CPU (límite 20 %) | Hasta usar Hoy (límite 2 s) |
|---|---|---|
| 1280, despejado / lluvia | 12,6 / 12,9 % | 1,65 / 1,50 s |
| Maximizada, despejado / lluvia | 15,0 / 12,7 % | 1,51 / 1,56 s |
| Maximizada, tormenta | 14,2 % | 1,63 s |
| Maximizada, lluvia y Reyes Magos | 14,7 % | 1,52 s |
| Maximizada, lluvia y feria | 15,5 % | 1,51 s |
| Maximizada, lluvia y fuegos | 14,6 % | 1,51 s |
| Maximizada, nieve y fuegos | 15,0 % | 1,62 s |

Sin red arranca igual: 1,58 s sin ningún dato guardado y 1,48 s con el último parte.

Memoria: 242-265 MB. Las otras diez sorpresas no se han medido en la app: en Chrome, pintar un fotograma cuesta entre 0,11 y 0,14 ms con cualquiera de las trece, y las más caras son la feria y los fuegos.

## Segundos retoques: El Boquerón y el músico

Pedidos el 24 de diciembre de 2026, tras dar por buenos la ballena, el dragón y los fuegos. Aprobados el mismo día.

- **El Boquerón** mide 7 píxeles, la gente 6: sobresale la aleta. El movimiento se calcula entero al salir, con gravedad y un péndulo, en `src/paisaje/boqueron/trayecto.ts`; el dibujo está en `figura.ts`. Los enganches se buscan en el dibujo de la ciudad, así que si la ciudad cambia, no hay que tocar nada.
- **Formas:** una sorpresa puede tener `formas`. El motor sortea una y una semilla cada vez, y las conserva si cambia la luz o el tamaño de la ventana.
- **Músico:** a escala de la gente, con notas de borde claro.
- **Panel secreto:** «El Boquerón: recorrido» y «El Boquerón: vigía». Los tres clics funcionan con él encima.
- Capturas en `capturas/para-revisar-5c/`.

Medidas del 24 de diciembre, en un escritorio virtual de 1920×1080 y con la gemela `medir`. Una medida por caso, siempre a 12 fps:

| Caso | CPU |
|---|---|
| Recorrido, lluvia, maximizada | 16,0 % |
| Vigía, lluvia, maximizada | 16,0 % |
| Vigía, noche despejada, maximizada | 15,1 % |
| Recorrido, despejado, a 1280 | 14,5 % |
| Músico, maximizada | 15,7 % |

Hasta usar Hoy: 1,05-1,63 s.

### Pruebas manuales

`npm run prueba`, y Ctrl+Mayús+F para el panel secreto.

1. Pulsa «El Boquerón: recorrido» varias veces: cruza de lado a lado, cada vez por un camino distinto y a veces en el otro sentido.
2. Pulsa «El Boquerón: vigía»: trepa a la Farola, vigila, pesca y se va balanceándose.
3. Con él en la Farola, cierra el panel y haz tres clics en ella: el panel se abre.
4. Pulsa «Músico callejero»: tiene la talla de la gente y se le encuentra por las notas.

## Retoques de la fase 5

- **Sorpresas:** la ballena tiene alas con plumas que baten despacio. El dragón es una serpiente de 140 píxeles con cuernos, crin y bigotes, que avanza ondulando. El enmascarado es ahora El Boquerón y a veces acude al foco. El músico elige un sitio del paseo donde no pase ningún barco con mástil.
- **Fuegos:** el dibujo de siempre no ha cambiado, y un test con su huella lo vigila. Qué animación sale lo decide `src/fuego/cuando.ts`, con funciones puras; cómo se ve, `src/fuego/animacion.ts`. Van en un lienzo encima del fuego que solo existe mientras dura la animación.
- **Panel secreto:** apartado «Fuegos», con las veinte animaciones.
- **De paso:** el mercante del horizonte acababa cruzando por delante del paseo al cabo de un rato. Ahora pasa por detrás.
- Capturas en `capturas/para-revisar-5b/`.

### Rendimiento de los retoques

24 de diciembre de 2026, en un escritorio virtual de 1920×1080, maximizada y con la gemela `medir`. Una medida por caso.

| Caso | Resultado |
|---|---|
| CPU, despejado | 12,9 % |
| CPU, lluvia y dragón / ballena / El Boquerón | 17,6 / 17,0 / 15,1 % |
| Pico al encender el de 365 días, con lluvia | 41-59 % durante dos segundos |
| Pico con siete marcas seguidas, con lluvia | 45-68 % durante cuatro segundos y medio |
| Vuelta a lo normal (10-26 %, media de medio segundo) | medio segundo después de la última |
| Marcar hasta verlo, con animación, mediana / peor de 12 | 17 / 19 ms |
| Hasta usar Hoy | 1,03-1,59 s |

## Decisiones para revisar

Tomadas sin Germán. Todas se pueden deshacer.

| Fase | Decisión | Motivo |
|---|---|---|
| Ciudad | El letrero de Open-Meteo dice siempre la ciudad, también con Málaga | El dibujo es Málaga: sin decirlo, con otra ciudad parecería un error |
| Ciudad | Al importar en la bienvenida una copia antigua, sin ciudad, vale la que se acaba de elegir | Una copia antigua no sabe cuál era |
| Bienvenida | En «Añadir desde plantilla» no hay nada marcado de entrada | Quien quitó «Leer» en la bienvenida lo crearía sin querer |
| Datos | En Windows los datos van a la carpeta local del usuario, no a la que puede viajar por la red de una empresa | «Solo en su ordenador» |
| Instaladores | Versión 0.5.1 | La fase 6 no ha empezado |
| Instaladores | Se conserva el identificador `io.github.gecasas.lumbre` | Cambiarlo movería la carpeta de los datos de Germán |
| Instaladores | WebView2 se descarga si falta, no va dentro | Incluirlo haría el instalador 127 MB más grande, y casi todos lo tienen |
| Tour | Se da por visto al empezar, no al acabar | «Una sola vez», aunque se cierre la app a mitad |
| Tour | En el faro hacen falta los tres clics, también dentro del tour | Es el gesto que se está enseñando |
| Tour | La rueda y el año se iluminan juntos. Si no caben, se ve el final: el año entero y lo que quepa de la rueda | Un paso cada uno pasaría de ocho |
| Bienvenida | Lo archivado cuenta como existente | Se recupera con su historial, no se crea otro igual |
| Bienvenida | Tocar los días o la meta de uno sin marcar lo marca | Si se cambia es porque se quiere |
| Bienvenida | El margen no se ve en cada fila: una frase dice que se puede fallar un día, o dos en algunos | Pediste días y meta. Se cambia después, al editar el hábito |
| Bienvenida | Lo de «Solo apuntar» se cuenta aparte: «Crear 5 hábitos y 1 tarjeta» | No son hábitos: no tienen meta ni racha |
| Bienvenida | «Pasos» va de 1000 en 1000 y «Horas de pantalla», de media en media | No lo decías. El número también se puede escribir |
| Bienvenida | Los días se recorren con las flechas, también en el formulario de un hábito. Con el tabulador se entra una vez | Con la lista entera serían más de 70 paradas |
| Bienvenida | En una ventana baja se recorta el paisaje de la bienvenida | Que las tres opciones se vean sin bajar |
| Retoques 2 | El Boquerón también se engancha en la muralla de Gibralfaro y en las grúas del puerto | Son puntos reales del dibujo, y sin ellos hay tramos sin nada alto |
| Retoques 2 | Entre tejados puede caer al paseo y correr entre la gente | Hay huecos sin tejado cerca; así se compara además su tamaño |
| Retoques 2 | En una ventana tan estrecha que no se vea la Farola, vigila desde la torre más alta a la vista | Si no, no se le vería |
| Retoques 2 | Si cambias el tamaño de la ventana mientras sale, sigue por otro recorrido | El camino depende de lo que se ve. Es raro y dura poco |
| Retoques 2 | En el álbum, El Boquerón y el músico conservan su retrato grande | A 7 píxeles no se distinguiría quién es |
| Retoques | El fuego de 1 día no tiene «forma nueva»: el primer día sale la chispa que lo enciende | No hay un fuego anterior que transformar. En el panel, ese botón sale desactivado |
| Retoques | «Nuevo fuego:» se lee encima del número de días, que completa la frase | No tapa el nombre ni los botones, y no mueve nada |
| Retoques | Las animaciones salen también en la sección Hábitos al marcar hoy | Es el mismo fuego; sin ellas parecería roto |
| Retoques | En «dejar algo», la forma nueva espera a que el fuego esté a la vista. Si ese día no abres la app, no sale | Que no se pierda por estar más abajo |
| Retoques | «He caído» apaga el fuego con humo, y «Deshacer» lo enciende | Es lo mismo que desmarcar |
| Retoques | Marcar ayer desde «Ayer te quedó sin marcar» no anima el fuego de hoy | Pediste que editar días pasados no anime |
| Retoques | Tras el foco, El Boquerón acude más o menos la mitad de las veces, entre 3 y 20 minutos después, si no ha salido en los dos últimos días | «Algunas veces, un rato después» |
| Retoques | El Boquerón conserva el nombre interno del enmascarado | Quien ya lo había descubierto lo mantiene en el álbum |
| Retoques | Las animaciones van a 24 fotogramas por segundo; el resto, a 12 | Duran poco y a 12 se veían a saltos |
| 5 | El álbum es una sección más del menú, con icono propio | La especificación no decía dónde iba. Se quita borrando una línea de `secciones.ts` |
| 5 | El atajo del panel secreto es Ctrl+Mayús+F, de Farola | Con la ventana estrecha la Farola no cabe en el dibujo |
| 5 | La sorpresa del panel secreto puede salir con cualquier hora y tiempo, aunque sola no saldría | Es para verlas al momento |
| 5 | Una sorpresa se da por vista a los tres segundos, y espera si bajas por la página | No desbloquear en el álbum algo que no se ha visto |
| 5 | Entre dos sorpresas pasa al menos hora y media (un cuarto de hora si es de una fecha o un logro) | Que no canse |
| 5 | Los Reyes salen el 5 de enero desde las 17:00 y pueden repetir a las tres horas. La feria, del 14 al 22 de agosto, de noche | La feria cambia de días cada año, alrededor de esas fechas. Son aproximadas y no están contrastadas con el calendario oficial |
| 5 | Los fuegos salen de noche con una racha de 100, 101 o 102 días | Si el día 100 no abres la app de noche, no te los pierdes |
| 5 | Sin conexión, el cielo guardado vale 12 horas; después sale despejado | Una lluvia de ayer engañaría |
| 5 | La memoria de las sorpresas y el último parte van en los ajustes que ya existían | Sin cambiar la base, la versión diaria la sigue abriendo |
| 5 | Con el movimiento reducido del sistema no salen sorpresas | Lo pide la especificación: la escena se queda quieta |
| Diseño | Rueda puesta: «telaraña» | Es la más fina y la que más se parece a la que ya conocías. «Pétalos» da un color a cada hábito, pero llena más |
| Diseño | Logo puesto: «llama» | Es la que mejor se lee en pequeño, sobre claro y sobre oscuro. «Letra» casi desaparece sobre un fondo claro |
| Diseño | Los iconos de Hábitos, Dinero y Ajustes son de 24×24 al mismo tamaño que los de 12×12 | Píxeles la mitad de grandes con el mismo grosor de línea que el del Calendario |
| Versión diaria | Se instala en `~/.local/share/lumbre-app`, con la versión anterior al lado | Es solo de tu usuario, no hace falta `sudo` y se puede volver atrás |
| Versión diaria | Las ramas `fase-3`, `fase-4a`, `fase-4b` y `ajustes-4` no se han borrado | Ya están en `main`, pero borrar algo es cosa tuya |
| Ajustes 4 | «Hecho» en «Se te pasó» deja el evento en su día del calendario y lo anota como hecho. No vuelve a «Ver hechas» | No se pierden la nota ni el día, y se deshace sin más |
| Ajustes 4 | «Se te pasó» enseña solo lo último, con «y 2 cosas más» para ver el resto. Sale el día siguiente, no al pasar la hora | Que sea una línea y no agobie |
| Ajustes 4 | Al traer algo a hoy, si su hora ya pasó, queda para todo el día | Con la hora vieja desaparecería de Hoy |
| Ajustes 4 | Lo que pasó al calendario con la migración 5 solo se reconoce al actualizar desde la fase 3 | En una base que ya tenía eventos no se puede saber cuáles eran. Solo afecta a las de prueba |
| Ajustes 4 | Con lluvia, las nubes se mueven 4 veces por segundo en vez de 12 | Avanzan un píxel cada diez fotogramas: no se nota y ahorra trabajo |
| Ajustes 4 | El recolector de WebKit usa un hilo, con la variable `JSC_numberOfGCMarkers` | Repartirlo gastaba más. Es una opción interna de WebKit: si algún día desaparece, solo se pierde el ahorro |
| 2 | Al maximizar, la sección Hábitos enseña esta semana y la anterior | Aprovecha el ancho con información útil, en vez de separar más las columnas |
| 2 | En pausa, la racha también se escribe en gris | Que se lea como congelada y no como encendida |
| 4B | **Se aparta de la especificación:** en la nota de Dinero las pausas sí cuentan | El alquiler se paga igual; quitar esos días daría una nota falsa. La especificación dice «sin contar pausas» para toda la rueda |
| 4B | La nota de Dinero compara el gasto de los últimos 30 días con el límite mensual, y pide al menos 7 días de datos | Como el resto de la rueda. Con el mes en curso, los días 1 al 10 siempre saldría perfecta |
| 4B | Lo atrasado con fecha también pasa al calendario, a su día. Lo ya hecho se queda en Cuando pueda | No se pierde nada, y un aviso lo cuenta una vez |
| 4B | Al desmarcar algo hecho que tenía fecha, pasa al calendario | Es la misma regla para todo lo que tiene fecha |
| 4B | Borrar un evento o un movimiento no pide confirmación, pero se puede deshacer durante 10 segundos. Borrar una categoría o un objetivo con pasos sí la pide | Menos pasos. Una categoría afecta a muchos movimientos |
| 4B | La semana empieza a las 8, o antes si hay algo, con un botón para ver la madrugada | Que quepa sin desplazarse |
| 4B | Una pausa sin fecha de fin se pinta solo hasta hoy | No se sabe cuándo acaba |
| 4B | El límite solo se cambia desde el mes actual | Los meses pasados no cambian |
| 4B | Las categorías sugeridas se crean al usarlas | No llenar la lista de cosas sin uso |
| 4B | Un objetivo conseguido no sale en Hoy | No tiene siguiente paso |
| 4B | En otro día, «Por delante» pasa a «Este día» y Dinero enseña el mes de ese día | Coherente con el resto de Hoy |
| 4B | El mapa mental enseña todos los objetivos a la vez | Para ver uno solo ya está la lista |
| 4A | Un evento dura como mucho un día y no hay eventos de varios días | La especificación no los pide; se pueden añadir con otra migración |
| 4A | El límite de gasto vale desde un mes en adelante | Cambiarlo no altera los meses pasados, como con la meta de un hábito |
| 4A | Borrar una categoría deja sus movimientos sin categoría | Borrar una etiqueta no debe borrar dinero |
| 4A | Nota de Dinero: 100 % dentro del límite y 0 % al gastar el doble. Sin límite no hay nota | Es lo que hacía la maqueta |
| 4A | «1.234» son mil doscientos treinta y cuatro euros; «12.50», doce con cincuenta | Así se escribe en España |
| 3 | Los contadores y cantidades que ya existían pasan a ser tarjetas | Es lo que decía la especificación; en cada hábito se puede volver a la lista |
| 3 | Si se ocultan las tarjetas, sus hábitos vuelven a la lista | Una racha no debe perderse por haberla dejado de ver |
| 3 | «Dejar algo» no cuenta en el color del año | Se cumple solo: un día sin apuntar nada parecería bueno |
| 3 | En la rueda, un día libre en que se cumple compensa otro fallado, sin pasar del 100 % | Quien va al gimnasio el sábado en vez del viernes no va peor |
| 3 | En la rueda, un 1 de ánimo vale 0 y un 5, 100 % | Un 20 % para lo peor posible engañaría |
| 3 | Hacen falta 7 días válidos, y 3 de los que tocan, para dar nota | Con menos, un solo día la cambia demasiado |
| 3 | Escribir «jueves» en jueves es el de la semana siguiente; «mar» solo es martes si detrás va una hora | Para hoy ya existe «hoy», y «mar» también es el mar |
| 3 | «1/2» se entiende como 1 de febrero | Se ve la fecha antes de guardar y se puede corregir |
| 3 | Lo hecho en Cuando pueda se queda tachado ese día; después está en «Ver hechas» (las 30 últimas) | No se borra nada solo |
| 3 | El engranaje se aparta al bajar por la página | Tapaba títulos y casillas |
| 3 | Ánimo y tarjetas sueltas se pueden apuntar en pausa | En pausa solo se congelan las rachas |
| 2 | La barra de los formularios sigue siendo fija, de 9 px | Solo sale si el formulario no cabe, y ahí no quita ancho al paisaje |

## Mediciones de la fase 1

23 de diciembre de 2026, 12 fps, escena de mediodía. CPU: suma de todos los procesos, en porcentaje de un núcleo, durante 9 segundos. Chrome es el de pruebas de Playwright (v159), con ventana visible y aceleración gráfica.

| | Objetivo | Tauri | Chrome de pruebas |
|---|---|---|---|
| Arranque hasta ver Hoy | < 2 s | 0,86–0,89 s | 0,31–0,40 s |
| Arranque vaciando la caché de disco | < 2 s | 1,04–1,07 s | 0,56–0,58 s |
| Cambio de sección (mediana / peor) | < 100 ms | 21 / 31 ms | 17 / 34 ms |
| Fotogramas por segundo | unos 12 | 12 | 12 |
| CPU, 1280, despejado | < 20 % | 13,7 % | 15,9 % |
| CPU, 1280, lluvia | < 20 % | 15,3 % | 16,3 % |
| CPU, maximizada, despejado | < 20 % | 16,4 % | 15,9 % |
| CPU, maximizada, lluvia | < 20 % | 16,2 % | 17,5 % |
| Memoria | sin objetivo | unos 200 MB | unos 440 MB |

- Dos medidas iguales pueden diferir en uno o dos puntos.
- Animar un solo píxel a 12 fps en WebKit ya cuesta un 11,5 %. El coste está en presentar cada fotograma, no en el dibujo. A 8 fps, con la escena despejada, bajó al 10,2 %.
- Probado sin mejora: pintar en un worker (sube al 21 %), canvas por software, sin `requestAnimationFrame`, sin composición acelerada y limitar el refresco de WebKit.

La tabla es anterior al cambio de sentido del sol y a la fuente nueva. Tras ellos solo se repitió una medida: Tauri a 1280, despejado, 12,9 % de CPU.

## Verificado por Germán

Hizo todas las pruebas manuales de la fase 1 con resultado correcto. En concreto:

- La CPU cae casi a cero al minimizar.
- La app arranca en menos de 2 segundos tras reiniciar el equipo.
- Se ve nítida con la escala de su pantalla.

También dio por buenas las capturas y los cambios de encuadre, brillo de la luna y estrellas.

## Sin verificar

- Bienvenida: el cuadro de elegir archivo del sistema, con la app compilada. El archivo se le pasó sin abrir ese cuadro.
- Bienvenida: con alguien que no conozca la app. Es la prueba que más dice.
- Las animaciones de los fuegos con un ratón de verdad y en la pantalla de Germán: en Chrome, con ratón simulado; en la app, con clics generados por programa y en un escritorio virtual.
- El Boquerón acudiendo solo a su señal: está comprobado con un test que simula 200 noches, no esperando delante.
- La forma nueva de «dejar algo» con la app abierta a medianoche: solo en los tests.
- La fase 5 con un ratón de verdad: en Chrome se probó con ratón y teclado simulados; en la app, con eventos generados por programa.
- CPU de la fase 5 en la pantalla de Germán (1920×1200): se midió en un escritorio virtual de 1920×1080.
- Los siete cielos con tiempo real: con Open-Meteo de verdad solo se ha visto «despejado». Los demás se han forzado.
- Las sorpresas saliendo solas durante días de uso: está simulado en un test, y en Chrome con el reloj adelantado al 5 de enero.
- Abrir la web de Open-Meteo en el navegador de Germán: se comprobó que la app llama a `xdg-open` con la dirección buena, con uno falso.
- Los días exactos de la feria de cada año.
- CPU y arranque de las fases 3 y 4, también de `ajustes-4`, con la pantalla encendida: la sesión estaba bloqueada y se midieron en un escritorio virtual.
- Arrastrar y estirar con un ratón de verdad en la app: en Chrome se probó con ratón simulado; en la app, solo mover en el mes y con eventos generados por programa.
- Usar la fase 4 con la base real de Germán. No se ha abierto.
- El cuadro del sistema para elegir el archivo al importar: se ha probado todo lo que viene después, pero no abrirlo.
- Exportar a `Documentos/Lumbre`: solo lo hace la app real, y las pruebas usan otra carpeta para no acercarse a los datos de Germán.
- Arranque con la caché de disco vacía desde la fase 1: vaciarla necesita `sudo`.

- Un apagón real mientras se guarda. SQLite está configurado para aguantarlo, pero solo se ha probado a matar el proceso.
- Disco lleno o con errores de escritura.

- Ventana en otro escritorio virtual o tapada del todo por otra.
- Escalas de pantalla distintas de la que usa Germán.

## Pruebas manuales de los retoques de la fase 5

`npm run prueba -- fuegos` abre siete hábitos a un día de cada fuego nuevo, y empieza de cero cada vez.

1. Marca «Hoy hará 3 días»: el fuego se transforma y se lee «Nuevo fuego:» encima del número. Desmárcalo: se encoge y queda humo. Márcalo otra vez: se enciende, sin repetir la forma nueva.
2. Marca los demás, hasta el de 365. Cada uno es más espectacular y ninguno pasa de dos segundos.
3. Marca y desmarca muy rápido: la marca responde siempre y el fuego no da saltos.
4. En Seguimiento, sube Beber agua hasta 8: el fuego cambia al llegar a la meta, no antes.
5. Baja hasta «Bollería»: su forma nueva sale al verla, sin tocar nada, y una sola vez.
6. Cambia de día y vuelve: no se anima nada.
7. Panel secreto (Ctrl+Mayús+F), abajo, en Fuegos: elige un nivel y prueba los tres botones. Tus hábitos no cambian.
8. En el mismo panel, lanza la ballena, el dragón, El Boquerón y el músico.

## Pruebas manuales de la fase 5

`npm run prueba` la abre con datos inventados. `npm run prueba -- 5 nuevo` vuelve a los datos del principio.

1. Abre Hoy con conexión. En unos segundos sale la temperatura junto a «Hoy» y el cielo es el que hay en Málaga. Arriba a la derecha, «Open-Meteo» abre su web en el navegador.
2. Maximiza y haz tres clics seguidos en la Farola: se abre «Detrás del paisaje». Con dos no pasa nada, y el ratón no cambia al pasar por encima.
3. Pulsa «Los Reyes Magos»: tres camellos cruzan el paseo con una estrella encima. Prueba las otras doce.
4. Mueve la hora a las 22:00 y pulsa «Tormenta»: se hace de noche con rayos. El reloj, la fecha y los hábitos no cambian.
5. «Volver a la realidad»: vuelve el cielo de verdad.
6. Fuerza otra cosa, cierra la app y ábrela: todo es real otra vez.
7. Menú → Álbum: lo que has lanzado desde el panel sigue en silueta.
8. Quita el wifi y abre la app: arranca igual. Pasados 40 minutos del último parte, avisa de «Tiempo sin actualizar desde las…».
9. Déjala abierta en Hoy un rato: la mayor parte del tiempo solo hay gente, barcos y alguna gaviota. En uno o dos días debería salir sola alguna sorpresa y quedarse en el álbum.

## Pruebas manuales de la fase 2

Con la app normal: `npm run compilar` y `src-tauri/target/release/lumbre`.

1. Crea un hábito de cada tipo y márcalos. El fuego se enciende al instante.
2. Cierra la ventana y vuelve a abrir: todo sigue igual.
3. Ajustes → Exportar en JSON. Dice la ruta y el archivo está en `Documentos/Lumbre`.
4. Borra un hábito de prueba y después Ajustes → Importar un JSON, elige ese archivo y «Sustituir todo». El hábito vuelve con su racha.
5. Crea una pausa sin fecha de fin. Los fuegos se quedan quietos y grises. «Terminar pausa» los devuelve.
6. Pulsa «He caído» en algo que estés dejando y luego «Deshacer»: vuelve la racha de antes.
7. Abre la app dos veces: la segunda avisa y no deja escribir.
8. Acerca el ratón al borde derecho: sale la barra. Tira de ella.

## Pruebas manuales de la fase 3

Germán dio por buena la fase. `npm run prueba -- 3` la abre con datos inventados.

1. Al abrir, tus contadores y cantidades están en Seguimiento, con la misma racha, y ya no salen en la lista.
2. Marca ánimo y energía, escribe una nota y cambia de día sin pulsar Intro. Al volver, todo sigue ahí.
3. Seguimiento → Añadir → «Solo apuntar»: crea «Café». Pulsa − para apuntar un cero, luego +, y «Quitar» para dejarlo sin apuntar.
4. Organizar: mueve una tarjeta con las flechas. Con el lápiz, archívala y recupérala.
5. Edita «Beber agua» desde el lápiz y elige «Lista de hábitos»: pasa arriba, con su racha.
6. Vaciar cabeza: pega tres líneas, una con «jue 16:30». Antes de guardar se ve la fecha entendida.
7. Rueda: quita un eje con la × y vuelve a ponerlo. Si llevas menos de una semana, dice que hay pocos datos.
8. Año: pulsa un día y se abre arriba. Pulsa el nombre de un mes para ampliarlo.
9. Ajustes → Qué se ve en Hoy: oculta la rueda y comprueba que desaparece.
10. Exporta, borra una tarjeta e importa el archivo: vuelve con sus apuntes.

## Pruebas manuales de la fase 4

Germán dio por buena la fase. `npm run prueba` la abre con datos inventados. `npm run prueba -- 4 nuevo` vuelve a los datos del principio.

1. Calendario → arrastra un evento a otro día. Cambia de día, conserva la hora y sale «Deshacer». Ctrl+Z lo devuelve.
2. Pasa a Semana. Tira del borde de abajo de un evento: se alarga de cuarto en cuarto de hora. Pulsa Escape a medias: no cambia.
3. En Semana, arrastra por un hueco vacío: se abre el formulario con esas horas. Al pulsar un hueco no sale el texto rápido.
4. Pulsa + y escribe «Dentista jue 16:30». Debajo se lee lo que ha entendido. Intro lo guarda.
5. En Hoy, escribe en Cuando pueda «Pan mañana 9h». Aparece en Por delante, y no en la lista.
6. En Hoy, Dinero → +. Apunta un gasto de 12,50. El balance baja y el gasto sale en la sección Dinero.
7. Dinero → Cambiar el límite: pon uno menor que lo gastado. Dice cuánto te has pasado.
8. Rueda → Cómo se calcula. La cifra de gasto y el límite cuadran con lo que ves.
9. En Hoy, marca el siguiente paso de un objetivo. Sale el que va después y la escalera sube.
10. Objetivos → Mapa mental: marca un paso y pulsa un objetivo para editarlo.
11. Cierra la app y ábrela con `npm run prueba`: todo sigue.
12. Arriba de Hoy, en «Se te pasó»: pulsa «Hecho». Sale lo siguiente que quedó atrás, y «Deshacer» lo devuelve.
13. En la misma línea, Cambiar día → Mañana. Desaparece de ahí y está en Por delante.
14. Objetivos → edita uno con pasos → Borrar. Pregunta antes, y dice cuántos pasos tiene.
15. Vaciar cabeza: escribe algo y pulsa Escape. Al volver a abrirlo, sigue ahí. «Cancelar» sí lo borra.

Antes de usarla con tus datos, exporta desde Ajustes. Al abrirla, actualiza la base (con copia previa) y las versiones anteriores ya no podrán abrirla.

## Decisiones

| Decisión | Motivo |
|---|---|
| Seguir con Tauri si cumple los objetivos, aunque Chrome vaya algo mejor | Una web sola no garantiza el llavero, las copias en disco ni la conservación de los datos |
| Medir con el Chrome de pruebas de Playwright, con ventana visible | Google Chrome no está instalado, y no hace falta: con el tope del 20 % Tauri cumple |
| Sin temperatura hasta la fase 5 ni flechas de día hasta la 2 | No enseñar datos falsos ni botones que no hacen nada |
| La luna cruza de la puesta al amanecer, con su fase real | La real a menudo no está en el cielo de noche |
| El sol y la luna van de izquierda a derecha | Preferencia de Germán, aunque mirando al norte sería al revés |
| La ciudad se dibuja con índices de color y se colorea según la luz | Un solo dibujo sirve para todas las horas y la paleta es común |
| Cifras propias para la hora | Se distinguen mejor que las de las fuentes de píxel y escalan por enteros |
| Jersey 15 en los títulos, en lugar de Pixelify Sans | En la anterior, la H parecía una W y la C, una O |
| Tope de CPU del 20 %, y no del 10 % | En WebKit, animar un solo píxel a 12 fps ya cuesta un 11,5 %. Chrome gasta casi lo mismo. Por eso se sigue con Tauri |
| El halo y el reflejo de la luna dependen de su parte iluminada | Con halo fijo, la luna nueva parecía un eclipse |
| TypeScript 6.0 y no 7 | `typescript-eslint` 8.77 todavía no admite la 7 |
| El panel de desarrollo no entra en el paquete final | Solo existe en desarrollo y en la compilación `medir` |
| La app se ejecuta a través de XWayland (`GDK_BACKEND=x11`) | En Wayland, GTK 3 no sabe si la ventana está minimizada y el paisaje seguía pintando |
| El sol sale por un collado junto a la catedral, distinto según el ancho, y se pone junto a la Farola o el espigón | Que se vea en ambos momentos y que el letrero no tape su reflejo |
| El cielo se repinta una vez por segundo y la lluvia son dos capas que se desplazan | Menos trabajo por fotograma sin cambio visible. La lluvia bajó de un 20 % a un 16 % de CPU |
| El SQL está solo en Rust, con `rusqlite`, y no con `tauri-plugin-sql` | El complemento llevaría el SQL a la interfaz |
| Diario clásico de SQLite, no WAL | Todo queda en un solo archivo: copiar `lumbre.db` a mano nunca deja fuera lo último |
| Las migraciones desactivan las claves foráneas y las comprueban al final | Con ellas activas, rehacer la tabla `habito` borraría todo el historial en cascada |
| La copia diaria sale al abrir o antes del primer cambio del día | No hace falta un temporizador, y siempre guarda el estado previo |
| La interfaz pide las escrituras de una en una | Dos toques rápidos podrían guardarse al revés |
| Lo hecho el día en que se archiva sí cuenta | Archivar por la noche no debe quitar el día ya cumplido |
| El aviso «Hoy toca» sale también en días que tocan, pero nunca con margen 0 | Con margen 0 saldría a diario y dejaría de avisar |
| «No lo hice» va en su tabla y no como un registro a 0 | En `registro`, una fila significa que algo se hizo |
| Cada fuego es una tira ya ampliada que se desplaza | Un lienzo por fuego pasaba del 20 % de CPU, y WebKit difumina las capas ampliadas |
| Barra de desplazamiento propia y superpuesta | La de WebKitGTK se desvanece a 60 fps y triplicaba la CPU unos 3 segundos |
| `npm run compilar:medir` es una compilación aparte | Mide en producción con hora y tiempo forzados, sin meter el panel en la app final |
