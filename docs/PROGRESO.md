# Progreso

**Fase actual:** 2, datos, hábitos y rachas. Parte A (reglas y datos) con el visto bueno de Germán. La parte B (interfaz) funciona y espera que Germán vea el diseño.

**Fase 1:** cerrada con el visto bueno de Germán el 23 de diciembre de 2026.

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

## Fase 2, parte B, en curso

- Hoy: hábitos, flechas de día, franja «Ayer te quedó sin marcar», pausa activa y fuegos de siete niveles.
- Sección Hábitos: semana, crear, editar, archivar, recuperar y borrar. Pausas por rango o sin fecha de fin.
- Ajustes: exportar, importar y restaurar copias. Pantalla propia si la base está mal; «empezar de cero» pide confirmación.
- Migración 2: tabla `no_hecho`, para recordar «No lo hice».
- Ejemplos para capturas con `?ejemplo=normal|riesgo|ayer|pausa|fuegos|vacio`. Viven en memoria y no entran en el paquete final.

Comprobado: 24 interacciones en Chrome, con medianoche simulada. En la app compilada, crear los cuatro tipos y marcar, matarla y reabrirla sin perder nada; marcar se ve en 16 ms.

Medidas provisionales, con batería y en ahorro de energía: CPU del 18 % a 1280, 19-20 % maximizada con lluvia y 22 % con 14 fuegos a la vez, maximizada y con lluvia. Listo en unos 1,5 s. Unos 220 MB.

Falta para cerrar, tras el visto bueno del diseño: la medición formal, medianoche en la app compilada y las pruebas manuales de Germán, incluidos el selector de archivo y exportar a `Documentos/Lumbre`.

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

- Un apagón real mientras se guarda. SQLite está configurado para aguantarlo, pero solo se ha probado a matar el proceso.
- Disco lleno o con errores de escritura.

- Ventana en otro escritorio virtual o tapada del todo por otra.
- Escalas de pantalla distintas de la que usa Germán.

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
| Barra de desplazamiento propia y siempre visible | La de WebKitGTK se desvanece a 60 fps y triplicaba la CPU unos 3 segundos. Fija, el cabecero no cambia de ancho |
| `npm run compilar:medir` es una compilación aparte | Mide en producción con hora y tiempo forzados, sin meter el panel en la app final |
