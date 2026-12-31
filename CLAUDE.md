# Lumbre

- Empieza TODAS las respuestas con «Germán,». Es el canario: indica que sigues leyendo este archivo.
- Al empezar una sesión, lee `docs/PROGRESO.md` y la parte de `docs/ESPECIFICACION.md` que toque.
- Si `docs/maqueta.html` y la especificación se contradicen, manda la especificación. La maqueta es referencia de funciones, no de aspecto.

## Prioridades, por orden
1. No perder datos. 2. Fluidez. 3. Interfaz limpia. 4. Facilidad para ampliar.

## Forma de trabajar
- Paso a paso: una fase cada vez. No empieces la siguiente sin el visto bueno de Germán.
- Antes de un cambio grande, di en una o dos frases qué vas a hacer. En lo pequeño y reversible, decide y cuéntalo al final.
- Pregunta antes de borrar datos, añadir una dependencia, cambiar la arquitectura o desviarte de la especificación.
- Si algo que se pide es mala idea o hay una opción mejor, dilo claramente.
- No inventes: si no lo has comprobado, dilo. «Hecho» significa ejecutado y verificado.
- Actualiza `docs/PROGRESO.md` al cerrar cada paso.
- Al cerrar una fase: qué está hecho, qué no, qué no se ha podido verificar y pruebas manuales con el resultado esperado. Después, para y espera.

## Comandos
- `npm run app`: arranca la app en Tauri, en desarrollo.
- `npm run dev`: solo la web, en http://localhost:1420.
- `npx vitest run src/ruta/archivo.test.ts`: tests de un archivo.
- `npm run check`: tipos, lint, tests y Rust. El único que vale para dar algo por bueno.
- `npm run cortes`: textos que se cortan o se pisan al abrir cada pantalla y al pulsarlo todo (menús, diálogos, avisos, plegables), en los dos idiomas, los cuatro estilos y tres anchos. Tarda minuto y medio y necesita Chromium.
- `npm run compilar`: binario de producción en `src-tauri/target/release/lumbre`.
- `npm run compilar:medir`: igual, con el panel y anotando fps y arranque. `LUMBRE_ESCENA='minutos=780&tiempo=lluvia'` fija la escena.
- `npm run instalar`: solo desde `main` y con una fase aprobada. Compila y sustituye la app de diario de Germán, que usa sus datos reales. No la abras.
- `npm run licencias`: rehace el archivo con las licencias de terceros. Hay que pasarlo al cambiar una dependencia.
- `npm run prueba -- google`: app de prueba con calendarios inventados y un servidor local que hace de Google.
- Todo lo pesado (tests, compilaciones, la app de prueba) va con `scripts/limites.sh`, que pone tope de memoria y procesos y no deja hacer dos cosas a la vez. Las órdenes de `npm` ya lo llevan; a lo demás, pónselo delante. Nunca lances el ejecutable de los tests en un bucle.
- Durante el trabajo, ejecuta solo los tests afectados. `npm run check` completo antes de cada commit, sin repetirlo si nada ha cambiado (el hook pre-commit lo pasa).

## Rendimiento
- Respuesta visible en menos de 100 ms. Arranque en frío hasta usar Hoy en menos de 2 s.
- Paisaje a unos 12 fps con un máximo del 20 % de un núcleo, sumando todos los procesos, en todas las fases. El dragón y el fénix lo rozan, y los avisos de trofeo lo pasan unos segundos: Germán lo acepta. Parado si la ventana no se ve.
- Prohibido `backdrop-filter`, `filter: blur` y sombras animadas. Solo se animan `transform` y `opacity`.

## Aspecto
- El paisaje y los fuegos son siempre pixel art. La interfaz tiene cuatro estilos: Píxel (predeterminado) y tres modernos sin píxeles, Limpio, Editorial y Táctil. Lo nuevo se diseña y se mira en los cuatro.
- En todos: colores planos. Sin degradados, cristal, brillos, morados de serie, emojis ni tarjetas redondeadas idénticas.
- Píxel: bordes nítidos e iconos de píxel propios. Jersey 15, a 30, 45 o 60 px, solo en títulos; números grandes con `Cifras`; texto normal en Atkinson Hyperlegible. Los modernos tienen sus fuentes e iconos.
- La rueda de hábitos es de líneas finas y suaves en todos. Su versión y la del logo se eligen en `src/diseno.ts`. `npm run build` rehace el icono de la app.
- Colores (`data-colores`) y estilo (`data-estilo`) son ajustes separados, siempre mediante variables. `src/tema/contraste.test.ts` mira las 36 combinaciones: las pantallas y diálogos nuevos se añaden a `src/desarrollo/pantallas.tsx`.
- Las animaciones no retrasan la acción, salvo mantener pulsado (`src/componentes/mantener.ts`). Inventario en `docs/ANIMACIONES.md`.
- Reordenar es siempre `src/componentes/useReordenar.ts`; el peso de cada estilo está en `src/estilos/ordenar.css`. Mientras se arrastra no se marca la lista ni la página: recalcular miles de estilos da tirones.
- Todo texto que se vea va en `src/idioma/es.ts` y `en.ts` (los de Rust, en `src-tauri/src/textos/`), con los términos de `docs/GLOSARIO.md`. Se lee al pintar, nunca en una constante.
- Recursos externos: anotarlos en `CREDITOS.md`, solo con licencias que permitan redistribuir.

## Reglas que no se ven en el código
- Otros programas se lanzan solo con `procesos::orden` (`src-tauri/src/procesos.rs`), que no deja que Lumbre se lance a sí misma.
- Las reglas de negocio son funciones puras: ni React ni base de datos, y la fecha actual entra como parámetro.
- Las páginas de fuera se abren con `useAbrirFuera`, que avisa y deja copiar el enlace. Que `xdg-open` devuelva 0 no significa que se haya abierto.
- Cada evento nuevo del paisaje necesita rareza (`src/trofeos/rareza.ts`), textos, miniatura, cuándo se reconoce y su fila en `docs/TROFEOS.md`. Un test falla si falta algo.
- Al álbum solo llega lo visto de forma natural. Nada del panel secreto guarda nada: ni lanzar, ni simular, ni «Probar logros» (`src/trofeos/probar.ts`).
- Las pruebas sin pantalla usan su propio `XDG_RUNTIME_DIR`. Con el de Germán rompen su sesión.
- El enlace de un calendario de Google es una contraseña: solo en el llavero. Nunca en la base, copias, exportación, registros, errores ni repo. Los eventos descargados van en `google/`, fuera de la base, y se tratan siempre como texto.
- Ninguna prueba usa el llavero de Germán ni sus calendarios: llavero de mentira en los tests y uno aparte en la app compilada.
- Todo lo que sustituye los datos pasa por `tras_sustituir` y, si pregunta antes, avisa con `por_reconectar` (`src-tauri/src/google/mod.rs`).
- En la segunda carpeta de copias solo se escribe si tiene su marca, `lumbre-copias.txt`, y solo se borra lo que puso Lumbre.
- La interfaz nunca usa SQL directo. Fechas `AAAA-MM-DD` en hora local. Dinero en céntimos enteros.
- Nunca subas claves, bases de datos, copias de seguridad ni correos personales.

## Git
- Commits pequeños, en español, que expliquen el porqué. Push al cerrar cada paso.
