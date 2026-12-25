# Inventario de animaciones

Todo lo que se puede pulsar en la app y cómo responde. Los valores están en `src/estilos/movimiento.css` (lo común y Píxel) y, para lo propio de cada estilo, en `src/estilos/estilo-<id>.css`.

## Reglas

- Solo se animan `transform` y `opacity`. Ningún gesto pasa de 750 ms, y la acción se guarda en el mismo clic: ninguna espera a su animación. Aparte va la señal del escalón siguiente, que al aparecer se repite dos o tres veces y se para.
- Lo que se marca y se desmarca (casillas, escalones, interruptores, tachado) son transiciones: con clics rápidos, dan la vuelta desde donde vayan.
- Los gestos (caras, pila, iconos) son animaciones que vuelven a empezar con cada clic. `useCambio` hace que salgan al pulsar y no al abrir la pantalla.
- Con «reducir movimiento» en el sistema, se apagan todas en una sola regla, y queda el estado final.

## Cómo se mueve cada estilo

La tabla de más abajo describe Píxel. Los demás responden en los mismos sitios, con su propia manera:

| | Píxel | Limpio | Editorial | Táctil |
|---|---|---|---|---|
| Carácter | A saltos, con chispas | Suave y elástico | Trazos de pluma, sin rebote | Teclas que bajan y piezas que encajan |
| Casilla | Se rellena y saltan chispas | Crece desde el centro y suelta una onda | Se traza el visto, que se sale del cuadro | La pieza cae en su hueco y encaja |
| «He caído» | La cruz cae y la casilla tiembla | La casilla baja y la cruz se abre | Un tachón de tinta | La cruz entra de golpe |
| Caras | Cada ánimo, su gesto | Los mismos gestos, con curva elástica | Se redibuja el aro y la boca hace el gesto | La tecla se queda hundida y la cara hace el gesto |
| Batería | Carga a carga | Una sola, que se estira; baja, respira; alta, hace la ola | Raya a raya; baja, se ladea; alta, crece | Las piezas caen dentro; baja, la pieza baila; alta, encajan en cadena |
| Escalones | El color sube desde el suelo | La línea se enciende y los puntos crecen | Cada peldaño se traza de izquierda a derecha | Cada bloque cae en su sitio |
| Panel izquierdo | Entran por pasos | Entran con curva elástica | Entran como un índice | Salen como teclas |
| Interruptores | Casilla | Corredera | Casilla con trazo | Corredera con cuerpo |

## Lo que se pulsa

| Dónde | Qué | Al pasar | Al pulsar | Al cambiar |
|---|---|---|---|---|
| Toda la app | Botones con texto y de icono | Se levantan; el icono se mueve según lo que hace: + gira, ← se va a la izquierda, el lápiz se inclina | Se hunden y el icono encoge | |
| Toda la app | Elegir uno (`Opciones`, días, colores) | Se levanta | Se hunde | El elegido da un golpe |
| Toda la app | Interruptores y casillas de formulario | Se levanta | Se hunde | El visto entra y sale |
| Toda la app | Cantidades (− y +) | El icono se mueve | Se hunde | El número entra desde abajo al subir y desde arriba al bajar |
| Toda la app | Diálogos, avisos, plegables | | | Entran, y al cerrar se despide una copia |
| Hoy, Hábitos | Casilla de un hábito diario | Crece | Encoge | Se rellena, se dibuja el visto y saltan chispas. Al desmarcar se vacía y niega |
| Hoy, Hábitos | «He caído» y «Deshacer» | Se levanta | Se hunde | La cruz cae de arriba y la casilla tiembla. Al deshacer, se vuelve a rellenar |
| Hoy, Hábitos | Contadores | | | El nivel sube o baja; al llegar a la meta, como los demás |
| Hoy | Caras del ánimo | Crece | Encoge | Mal niega cabizbaja, Bajo suspira y se hunde, Normal ladea la cabeza y parpadea, Bien asiente, Genial salta y abre la boca |
| Hoy | Batería | Crece | Encoge | Se llena o se vacía carga a carga desde lo que había. Baja: tiembla y se apaga un instante. Alta: bota |
| Hoy | «Cuando pueda», pasos | Crece la casilla | Encoge | Casilla y tachado renglón a renglón, del derecho y del revés |
| Hoy | Año y mes | Contorno | Encoge | |
| Hoy | Flechas del día | La flecha se mueve a su lado | Encoge | |
| Objetivos | Escalones | | | El color sube desde el suelo, la flecha salta al siguiente, el farol o el hito crece al alcanzarlo, y al completar luce la meta. Deshacer lo recorre al revés |
| Objetivos | Mapa mental | Se levanta | Se hunde | Casilla y tachado, como en la lista |
| Calendario | Eventos, «y 2 más» | Se desplazan | Vuelven | |
| Calendario | Días | Sale el + | El número encoge | |
| Dinero | Barras de los meses, movimientos | Contorno o fondo | Encoge | |
| Panel izquierdo | Botón del logo | Crece | Encoge | El panel entra y sus opciones, una detrás de otra |
| Panel izquierdo | Hoy | Los rayos se abren y el sol late | Encoge | Se va encendido, con su gesto |
| | Calendario | Pasa la hoja | | |
| | Hábitos | La llama se agita | | |
| | Dinero | La moneda gira | | |
| | Objetivos | La bandera ondea | | |
| | Álbum | Sale el sol del cuadro | | |
| | Ajustes | Los tres mandos se corren | | |
| Panel izquierdo | Paso de una sección a otra | | | La nueva entra desde el lado hacia el que se ha ido: abajo si está más abajo en el menú, arriba si está más arriba |
| Ajustes | Miniaturas de color y estilo | Se levanta | Se hunde | |
| Calendario | Franja de vacaciones | Se aclara; sale su nombre | | |
| Calendario | Día con fecha especial | Sale su nombre en un globo | | |
| Álbum | Paisajes | No se pulsan | | |

La rueda de hábitos, las gráficas y los campos de texto no tienen gesto propio: no son botones, o moverse mientras se escribe estorba.
