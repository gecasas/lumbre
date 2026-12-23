# Progreso

**Fase actual:** 1, cimientos y prueba de fluidez. Terminada salvo el objetivo de CPU, que no se cumple. A la espera de las pruebas de Germán y de las decisiones pendientes.

## Hecho

- Base del proyecto: Tauri 2, React, TypeScript estricto y Vite, con `npm run check` y hook pre-commit.
- Menú lateral con engranaje y seis secciones, probado en Tauri y en Chrome con teclado y ratón.
- Motor del paisaje a 12 fps, con la escena como módulo intercambiable. Se detiene con la ventana minimizada.
- Sol, luna y fase lunar calculados en local, con tests.
- Málaga detallada: Alcazaba, Gibralfaro, catedral, Farola, puerto, espigón, paseo y tres barcos. Alba, día, atardecer, crepúsculo, noche con focos y lluvia.
- Panel de desarrollo: hora, fecha y lluvia.
- Medición en producción.

## Mediciones de la fase 1

23 de diciembre de 2026, 12 fps, escena de mediodía. CPU: suma de todos los procesos, en porcentaje de un núcleo, durante 9 segundos. Chrome es el de pruebas de Playwright (v159), con ventana visible y aceleración gráfica.

| | Objetivo | Tauri | Chrome de pruebas |
|---|---|---|---|
| Arranque hasta ver Hoy | < 2 s | 0,86–0,89 s | 0,31–0,40 s |
| Arranque vaciando la caché de disco | < 2 s | 1,04–1,07 s | 0,56–0,58 s |
| Cambio de sección (mediana / peor) | < 100 ms | 21 / 31 ms | 17 / 34 ms |
| Fotogramas por segundo | unos 12 | 12 | 12 |
| CPU, 1280, despejado | < 10 % | **13,7 %** | **15,9 %** |
| CPU, 1280, lluvia | < 10 % | **15,3 %** | **16,3 %** |
| CPU, maximizada, despejado | < 10 % | **16,4 %** | **15,9 %** |
| CPU, maximizada, lluvia | < 10 % | **16,2 %** | **17,5 %** |
| Memoria | sin objetivo | unos 200 MB | unos 440 MB |

- Dos medidas iguales pueden diferir en uno o dos puntos.
- Animar un solo píxel a 12 fps en WebKit ya cuesta un 11,5 %. El coste está en presentar cada fotograma, no en el dibujo. A 8 fps, con la escena despejada, bajó al 10,2 %.
- Probado sin mejora: pintar en un worker (sube al 21 %), canvas por software, sin `requestAnimationFrame`, sin composición acelerada y limitar el refresco de WebKit.

## Pendiente de decidir

- **Objetivo de CPU:** relajarlo, bajar los fps o medir con Google Chrome instalado.
- **Fuente de títulos:** Pixelify Sans no se lee bien. Se propone Jersey 15. Mientras, los títulos van en Atkinson Hyperlegible.

## Sin verificar

- Arranque en frío tras reiniciar el equipo. Lo medido vacía la caché de disco, pero no es lo mismo.
- Ventana en otro escritorio virtual o tapada del todo por otra.
- Pantallas con escala fraccionaria (125 %, 150 %).

## Decisiones

| Decisión | Motivo |
|---|---|
| Seguir con Tauri si cumple los objetivos, aunque Chrome vaya algo mejor | Una web sola no garantiza el llavero, las copias en disco ni la conservación de los datos |
| Medir con el Chrome de pruebas de Playwright, con ventana visible | Google Chrome no está instalado; solo se instalará si Tauri no cumple |
| Sin temperatura hasta la fase 5 ni flechas de día hasta la 2 | No enseñar datos falsos ni botones que no hacen nada |
| La luna cruza de la puesta al amanecer, con su fase real | La real a menudo no está en el cielo de noche |
| El sol va de derecha a izquierda | La vista es desde el mar, mirando al norte: el este queda a la derecha |
| La ciudad se dibuja con índices de color y se colorea según la luz | Un solo dibujo sirve para todas las horas y la paleta es común |
| Cifras propias para la hora | En Pixelify Sans el 2 y el 5 casi no se distinguen |
| TypeScript 6.0 y no 7 | `typescript-eslint` 8.77 todavía no admite la 7 |
| El panel de desarrollo no entra en el paquete final | Solo existe en desarrollo y en la compilación `medir` |
| La app se ejecuta a través de XWayland (`GDK_BACKEND=x11`) | En Wayland, GTK 3 no sabe si la ventana está minimizada y el paisaje seguía pintando |
| El sol se pone en un collado junto a la catedral, distinto según el ancho | Que se vea, y también su reflejo, sin que lo tapen la torre ni el letrero |
| El cielo se repinta una vez por segundo y la lluvia son dos capas que se desplazan | Menos trabajo por fotograma sin cambio visible. La lluvia bajó de un 20 % a un 16 % de CPU |
| `npm run compilar:medir` es una compilación aparte | Mide en producción con hora y tiempo forzados, sin meter el panel en la app final |
