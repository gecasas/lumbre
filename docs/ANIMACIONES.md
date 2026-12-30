# Inventario de animaciones

Todo lo que se puede pulsar en la app y cómo responde. Los valores están en `src/estilos/movimiento.css` (lo común y Píxel) y, para lo propio de cada estilo, en `src/estilos/estilo-<id>.css`.

## Reglas

- Solo se animan `transform` y `opacity`. Ningún gesto pasa de 750 ms, salvo los avisos de trofeo, y la acción se guarda en el mismo clic: ninguna espera a su animación, salvo mantener pulsado (abajo). Aparte va la señal del escalón siguiente, que al aparecer se repite dos o tres veces y se para.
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
| Estrellas de la nota | Crecen a saltos, una detrás de otra | Giran y encajan con un muelle | Caen como un sello | Caen en su hueco y encajan |
| «Elige por mí» | Una tragaperras a saltos | Los nombres corren y el dibujo gira | Los nombres pasan como un titular | El dibujo da una vuelta de campana |
| Interruptores | Casilla | Corredera | Casilla con trazo | Corredera con cuerpo |

## Avisos de trofeo

Están en `src/estilos/trofeos.css`. Duran 5 segundos a la vista, y nada espera por ellos. El brillo es una franja plana y lenta que cruza por detrás del texto: nunca parpadea. Sin sonido.

| | Entrada | Mientras está | Salida |
|---|---|---|---|
| Bronce | Entra de lado, 0,4 s | Un brillo | Se va por donde vino |
| Plata | Cae de arriba y se asienta | Un brillo más ancho | Coge impulso y sube |
| Oro | La copa salta y el panel se despliega desde ella | Dos brillos y tres chispas | El panel se recoge en la copa |
| Diamante | La piedra gira mientras el panel se talla | Dos brillos y cinco destellos, de uno en uno | Gira y se cierra |
| Rubí | Cae solo, aterriza, y de él sale una línea que se abre | Rayos que giran despacio, pavesas y dos brillos, en los primeros cuatro segundos | El panel se cierra en una línea y el trofeo asciende |

Se mueven con el reloj del paisaje, a 12 fps (`alRitmo.ts`): sueltos, triplicaban la CPU. En los modernos, la entrada y la salida van fluidas, y Germán acepta lo que gastan.

Para verlos cuando se quiera: «Probar logros», en el panel secreto. Usa el mismo componente que los de verdad. «Parar» hace que el que está a la vista se vaya con su salida.

Píxel va a saltos; Limpio apenas se desplaza y rebota un poco; Editorial se imprime y se retira, sin rebote; Táctil encaja con un muelle. Con «reducir movimiento» aparece y desaparece sin moverse.

## Mantener pulsado

La excepción: «He caído» y completar un paso esperan a que se llene la barra. Los tiempos y las reglas están en `src/componentes/mantener.ts`; el aspecto, en `src/estilos/mantener.css`.

| | Píxel | Limpio | Editorial | Táctil |
|---|---|---|---|---|
| Al apretar | Baja a muescas y al final tiembla | Se encoge como un muelle | Se apoya, como una pluma | La tecla baja hasta el fondo |
| La barra | A bloques | Fina y redonda | Una pincelada de tinta | Una pieza que corre por su carril |
| Al completar un paso | Golpe seco y chispas | Salta con suavidad | Un sello | Salta y encaja |

- El paso que completa el objetivo pega más fuerte. La barra lleva el color del objetivo.
- «He caído» es serio: barra gris, ni tiembla ni bota. Cae a plomo, se queda un momento y vuelve despacio.
- Al soltar antes, la barra se vacía en 280 ms desde donde iba.
- Con «reducir movimiento» solo se ve la barra: es información, no adorno.

## Lo que se pulsa

| Dónde | Qué | Al pasar | Al pulsar | Al cambiar |
|---|---|---|---|---|
| Toda la app | Botones con texto y de icono | Se levantan; el icono se mueve según lo que hace: + gira, ← se va a la izquierda, el lápiz se inclina | Se hunden y el icono encoge | |
| Toda la app | Elegir uno (`Opciones`, días, colores) | Se levanta | Se hunde | El elegido da un golpe |
| Toda la app | Interruptores y casillas de formulario | Se levanta | Se hunde | El visto entra y sale |
| Toda la app | Cantidades (− y +) | El icono se mueve | Se hunde | El número entra desde abajo al subir y desde arriba al bajar |
| Toda la app | Diálogos, avisos, plegables | | | Entran, y al cerrar se despide una copia |
| Hoy, Hábitos | Casilla de un hábito diario | Crece | Encoge | Se rellena, se dibuja el visto y saltan chispas. Al desmarcar se vacía y niega |
| Hoy, Hábitos | «He caído» (mantener) y «Deshacer» | Se levanta | Se hunde; con «He caído», se llena la barra | La cruz cae de arriba y la casilla tiembla. Al deshacer, se vuelve a rellenar |
| Hoy, Hábitos | Contadores | | | El nivel sube o baja; al llegar a la meta, como los demás |
| Hoy | Caras del ánimo | Crece | Encoge | Mal niega cabizbaja, Bajo suspira y se hunde, Normal ladea la cabeza y parpadea, Bien asiente, Genial salta y abre la boca |
| Hoy | Batería | Crece | Encoge | Se llena o se vacía carga a carga desde lo que había. Baja: tiembla y se apaga un instante. Alta: bota |
| Hoy, Objetivos | Pasos (mantener) | Crece la casilla | Se hunde y se llena la barra | Golpe, casilla y tachado. Desmarcar es un clic |
| Hoy | «Cuando pueda» | Crece la casilla | Encoge | Casilla y tachado renglón a renglón, del derecho y del revés |
| Hoy | Año y mes | Contorno | Encoge | |
| Hoy | Flechas del día | La flecha se mueve a su lado | Encoge | |
| Objetivos | Escalones | | | El color sube desde el suelo, la flecha salta al siguiente, el farol o el hito crece al alcanzarlo, y al completar luce la meta. Deshacer lo recorre al revés |
| Objetivos | Mapa mental | Se levanta | Se hunde; en los pasos, se llena la barra | Casilla y tachado, como en la lista |
| Calendario | Eventos, «y 2 más» | Se desplazan | Vuelven | |
| Calendario | Días | Sale el + | El número encoge | |
| Calendario | Eventos de Google | Como los demás | Como los demás | No se arrastran: al intentarlo, el cursor lo niega y sale una pista |
| Calendario | «+3» de una hora llena | Se aclara | Encoge | |
| Calendario, Ajustes | Actualizar Google | La flecha gira un poco | El icono encoge | En el calendario, da vueltas mientras actualiza, 11 segundos como mucho. En Píxel, a saltos |
| Dinero | Barras de los meses, movimientos | Contorno o fondo | Encoge | |
| Listas | Una lista de la portada | El cartucho sale de la balda, el nombre se corre, se pone en cursiva o sube la tecla | Se hunde | La lista entra desde abajo; al volver, la portada entra desde arriba |
| Listas | Añadir, deshacer un borrado | | | Lo nuevo cae en su sitio |
| Listas | Borrar | | | Se despide una copia |
| Listas | Estado | Crece | Encoge | La casilla de los hábitos |
| Listas | Nota | Las estrellas crecen y enseñan la nota que se pondría | Encogen | Se encienden una detrás de otra desde la que había, y se apagan al revés |
| Listas | Favorito | Crece | Encoge | Late al marcarlo y suspira al quitarlo |
| Listas | Compacta y fichas | Se levanta | Se hunde | Entran una detrás de otra. Al buscar o filtrar, no: haría esperar |
| Listas, Objetivos y Hoy | Cambiar el orden | Se aclara el asa | Se levanta y va pegado al puntero | Los demás se apartan y se ve el hueco. Al soltar cae en él. Píxel: a saltos y golpe seco. Limpio: se desliza. Editorial: se ladea como un recorte. Táctil: pieza gorda que rebota |
| Listas | «Elige por mí» | El dado gira | Se hunde | Pasan nombres durante 0,6 s y cae el elegido, que ya estaba decidido. Los botones sirven desde el principio |
| Listas | Resumen | | | Las barras suben |
| Listas | Mapa y enlace | La chincheta salta, la flecha se va | Se hunde | Aviso con «Copiar enlace» |
| Panel izquierdo | Botón del logo | Crece | Encoge | El panel entra y sus opciones, una detrás de otra |
| Panel izquierdo | Hoy | Los rayos se abren y el sol late | Encoge | Se va encendido, con su gesto |
| | Calendario | Pasa la hoja | | |
| | Hábitos | La llama se agita | | |
| | Dinero | La moneda gira | | |
| | Objetivos | La bandera ondea | | |
| | Listas | Sale la carta de atrás | | |
| | Álbum | Sale el sol del cuadro | | |
| | Ajustes | Los tres mandos se corren | | |
| Panel izquierdo | Paso de una sección a otra | | | La nueva entra desde el lado hacia el que se ha ido: abajo si está más abajo en el menú, arriba si está más arriba |
| Ajustes | Miniaturas de color y estilo | Se levanta | Se hunde | |
| Calendario | Franja de vacaciones | Se aclara; sale su nombre | | |
| Calendario | Día con fecha especial | Sale su nombre en un globo | | |
| Álbum | Eventos conseguidos | La miniatura se levanta | Se hunde | Se abre su ficha |
| Álbum | Eventos por descubrir | No se pulsan | | |
| Álbum | Cabecera completa | | | Al entrar, el trofeo baja a su placa |

La rueda de hábitos, las gráficas y los campos de texto no tienen gesto propio: no son botones, o moverse mientras se escribe estorba.
