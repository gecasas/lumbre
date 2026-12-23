# Progreso

**Fase actual:** 3, resto de Hoy, terminada en la rama `fase-3` y a la espera del visto bueno de Germán. La parte A de la fase 4 (datos y reglas, sin interfaz) está en `fase-4a`, creada desde `fase-3`.

**Fase 1:** cerrada con el visto bueno de Germán el 23 de diciembre de 2026.
**Fase 2:** cerrada el 23 de diciembre de 2026 (etiqueta `fase-2`). Germán dio por bueno el diseño y pidió los cambios de abajo. Falta que haga sus pruebas manuales.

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

## Hecho en la fase 3 (rama `fase-3`, sin fusionar)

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

## Hecho en la fase 4, parte A (rama `fase-4a`, sin fusionar)

Solo datos y reglas: la app se ve igual que en la fase 3.

- Migración 4: `evento`, `categoria`, `movimiento`, `limite`, `objetivo` y `paso`. Entran en las copias y en exportar e importar. Los JSON de las versiones 1 a 3 se importan.
- Calendario: semanas de un mes, próximos eventos, mover, estirar, reparto de los que coinciden, texto rápido y validación.
- Dinero: cantidades escritas a mano sin perder céntimos, balance, 6 meses, reparto por categorías, límite y nota para la rueda.
- Objetivos: progreso, siguiente paso, orden y validación.

Comprobado: 34 tests de Rust y 201 de TypeScript. En la app compilada, una base de la versión 3 con un año de datos pasa a la 4 sin perder nada, deja copia previa y se abre en 1,5 s.

Falta para la parte B: la interfaz, que lo de Cuando pueda con fecha pase al calendario, conectar el eje de Dinero y los bloques Por delante, Dinero y Objetivos de Hoy.

## Decisiones para revisar

Tomadas sin Germán. Todas se pueden deshacer.

| Fase | Decisión | Motivo |
|---|---|---|
| 2 | Al maximizar, la sección Hábitos enseña esta semana y la anterior | Aprovecha el ancho con información útil, en vez de separar más las columnas |
| 2 | En pausa, la racha también se escribe en gris | Que se lea como congelada y no como encendida |
| 4A | Lo de Cuando pueda con fecha no se mueve solo al calendario | Sin interfaz de Calendario dejaría de verse. El paso está hecho y probado, a falta de usarlo |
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

- CPU y arranque de la fase 3 con la pantalla encendida: la sesión estaba bloqueada y se midieron en un escritorio virtual.
- El cuadro del sistema para elegir el archivo al importar: se ha probado todo lo que viene después, pero no abrirlo.
- Exportar a `Documentos/Lumbre`: solo lo hace la app real, y las pruebas usan otra carpeta para no acercarse a los datos de Germán.
- Arranque con la caché de disco vacía desde la fase 1: vaciarla necesita `sudo`.

- Un apagón real mientras se guarda. SQLite está configurado para aguantarlo, pero solo se ha probado a matar el proceso.
- Disco lleno o con errores de escritura.

- Ventana en otro escritorio virtual o tapada del todo por otra.
- Escalas de pantalla distintas de la que usa Germán.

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

Desde la rama `fase-3`: `git switch fase-3`, `npm run compilar` y `src-tauri/target/release/lumbre`. Guarda antes una copia con Ajustes → Exportar: esta versión actualiza la base de datos y la de `main` ya no podría abrirla.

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
