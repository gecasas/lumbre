# Trofeos

Cada evento del paisaje tiene un trofeo. La clasificación se cambia en `src/trofeos/rareza.ts`, pasando un nombre de una lista a otra; esta tabla explica el porqué. Un test comprueba que las dos digan lo mismo.

| Trofeo | Cuántos |
|---|---|
| Bronce | 19 |
| Plata | 16 |
| Oro | 9 |
| Diamante | 7 |
| Rubí | 4 |
| Total | 55 |

## Ver los avisos

En el panel secreto (Ctrl+Mayús+F), «Probar logros» enseña el aviso de cada categoría o los cinco seguidos. El ejemplo de cada una es el primero de su lista en `rareza.ts`. En la lista de eventos, el trofeo pequeño enseña el aviso de ese evento. Son muestras, en memoria (`src/trofeos/probar.ts`): no se guarda nada y el aviso de verdad sigue pendiente.

## Cómo se ha medido

`node scripts/simular-paisaje.mjs 30 4` vive 240 años delante del paisaje: 60 personas inventadas, cuatro años cada una, con el tiempo que hizo de verdad en Málaga, hora a hora, de 2022 a 2025 (Open-Meteo). La hora del sol, la estación y las fechas son las de la app, y el reparto es el mismo código que decide qué sale.

- **A ratos:** se asoma tres o cuatro veces al día, de 8 a 25 minutos.
- **Puesto:** tiene Hoy abierto cinco horas al día.
- Los dos faltan un día de cada siete.

«Días» es lo que tarda en verlo la mitad de la gente. «Al año» son las veces que sale delante de cada uno. Manda cuántas veces sale al año; lo de temporada se ve seguro al llegar su época, así que no sube tanto como sus días dicen. A igual dificultad, sube lo más espectacular. Lo que se gana no se simula: va por lo que cuesta.

## Clasificación

| Evento | Título | Trofeo | Días, a ratos | Días, puesto | Al año | Motivo |
|---|---|---|---|---|---|---|
| `pescador` | El pescador del muelle | Bronce | 0 | 0 | 681 y 2196 | Lo más frecuente del paisaje: el primer día. |
| `pescador.pez` | Un pez de verdad | Bronce | 0 | 0 | 247 y 859 | Casi la mitad de las veces pica uno. |
| `pescador.bota` | Una bota vieja | Bronce | 2 | 0 | 123 y 429 | Una de cada cinco veces: dos días mirando a ratos. |
| `autobus` | El autobús | Bronce | 0 | 0 | 389 y 1775 | Todos los días, varias veces. |
| `gato` | Gato por los tejados | Bronce | 0 | 0 | 290 y 1571 | Todos los días que no llueve. |
| `cangrejo` | Un cangrejo en la orilla | Bronce | 0 | 0 | 319 y 1653 | Todos los días, si la ventana llega hasta la playa. |
| `ciclistas` | Ciclistas por el paseo | Bronce | 0 | 0 | 258 y 1493 | Todos los días. |
| `peces` | Peces que saltan | Bronce | 0 | 0 | 429 y 1836 | Todos los días, a cualquier hora. |
| `globo-perdido` | Un globo que se escapa | Bronce | 1 | 0 | 193 y 1115 | Casi todos los días, con luz. |
| `corredores` | Gente que sale a correr | Bronce | 1 | 0 | 283 y 1573 | Todos los días. |
| `jabega` | Una jábega entrenando | Bronce | 1 | 0 | 186 y 1111 | Casi todos los días, con luz. |
| `musico` | Músico callejero | Bronce | 1 | 0 | 211 y 1109 | Casi todos los días, de once a once. |
| `avion` | Un avión | Bronce | 1 | 0 | 290 y 1569 | Todos los días de buen tiempo. |
| `perro` | Un perro con su pelota | Bronce | 1 | 0 | 193 y 1116 | Casi todos los días, con luz. |
| `gaviotas` | Gaviotas de pesca | Bronce | 1 | 0 | 190 y 1112 | Casi todos los días, con luz. |
| `ropa` | Alguien tiende la ropa | Bronce | 2 | 0 | 127 y 813 | De día y sin nubes negras, que en Málaga es lo normal. |
| `cometa` | Una cometa | Bronce | 2 | 0 | 133 y 809 | De día y con el cielo claro. |
| `murcielagos` | Murciélagos del campanario | Bronce | 5 | 0 | 65 y 345 | Todas las noches menos en invierno: hay que asomarse tarde. |
| `globos` | Globos por un paso más | Bronce | – | – | – | Basta con completar un paso de un objetivo. |
| `helicoptero` | El helicóptero de las noticias | Plata | 2 | 1 | 91 y 124 | Unas dos veces por semana, solo o con otros. |
| `delfines` | Delfines en la bahía | Plata | 2 | 2 | 61 y 81 | Alrededor de una vez por semana. |
| `crucero` | Un crucero entra en el puerto | Plata | 3 | 2 | 61 y 81 | Alrededor de una vez por semana. |
| `globo-aerostatico` | Un globo aerostático | Plata | 4 | 2 | 53 y 74 | Alrededor de una vez por semana, de día. |
| `persecucion` | La persecución | Plata | 3 | 3 | 54 y 77 | Alrededor de una vez por semana. |
| `carrera` | Una carrera por el paseo | Plata | 5 | 3 | 51 y 66 | Alrededor de una vez por semana. |
| `moto-agua` | Una moto de agua | Plata | 23 | 2 | 104 y 575 | Medio año no sale; en primavera y verano, a menudo. |
| `paraguas` | Un paraguas a la fuga | Plata | 23 | 11 | 30 y 97 | Necesita lluvia o tormenta, y en Málaga llueve un 4 % de las horas. |
| `charcos` | Saltar en los charcos | Plata | 24 | 14 | 20 y 68 | Necesita lluvia y luz del día. |
| `barrendero` | El barrendero y las hojas | Plata | 79 | 39 | 74 y 315 | Solo en otoño: hay que esperar la estación. |
| `castanas` | Cola para las castañas | Plata | 80 | 39 | 77 y 243 | Solo en otoño, y nunca de noche cerrada. |
| `castillo-arena` | Un castillo de arena | Plata | 116 | 87 | 86 y 350 | Solo en verano, de día. |
| `zambullida` | Al agua desde el muelle | Plata | 116 | 87 | 73 y 318 | Solo en verano, de día. |
| `muneco-nieve` | Un muñeco de nieve | Plata | 93 | 108 | 75 y 333 | Solo en invierno, de día y sin lluvia. |
| `mariposas` | Mariposas | Plata | 122 | 153 | 93 y 356 | Solo en primavera, de día. |
| `villancicos` | Un coro de villancicos | Plata | 114 | 104 | 22 y 117 | Cuarenta días al año, por la tarde. |
| `tiburon` | El pescador y el tiburón | Oro | 3 | 2 | 52 y 73 | Una vez por semana, como la plata, pero mucho más espectacular: sube. |
| `calamar` | El calamar gigante | Oro | 5 | 4 | 39 y 58 | El menos frecuente de los semanales y el más espectacular: sube. |
| `enmascarado` | El Boquerón | Oro | 3 | 3 | 72 y 93 | Frecuente, pero es el héroe de la ciudad y tiene dos maneras de aparecer: sube. |
| `biznaga` | La Biznaga | Oro | 3 | 2 | 58 y 77 | Alrededor de una vez por semana, y es la heroína: sube. |
| `foco` | La señal del boquerón | Oro | 15 | 8 | 17 y 31 | Unas dos veces al mes: solo de noche y con buen tiempo. |
| `senal-biznaga` | La señal de la flor | Oro | 11 | 8 | 17 y 31 | Unas dos veces al mes: solo de noche y con buen tiempo. |
| `estrellas-fugaces` | Estrellas fugaces | Oro | 24 | 14 | 11 y 20 | Menos de una vez al mes: de noche y despejado. |
| `pescador.dorado` | El pez dorado | Oro | 7 | 3 | 24 y 87 | Una de cada 24 veces que sale el pescador. |
| `objetivo` | La fiesta del objetivo cumplido | Oro | – | – | – | Hay que terminar un objetivo entero: semanas o meses. |
| `ballena` | La ballena voladora | Diamante | 16 | 16 | 8,0 y 8,1 | Ocho veces al año, y de lo más espectacular. |
| `fenix` | El ave fénix | Diamante | 23 | 15 | 7,9 y 8,1 | Ocho veces al año, y de lo más espectacular. |
| `dragon` | El dragón de las nubes | Diamante | 16 | 23 | 8,1 y 8,1 | Ocho veces al año. Reunir sus colores lleva años. |
| `pelea` | El Boquerón contra Don Chapapote | Diamante | 31 | 32 | 7,9 y 8,0 | Ocho veces al año, y es la historia más larga. |
| `feria` | La feria de agosto | Diamante | 209 | 194 | 3,4 y 7,6 | Solo nueve noches de agosto. |
| `verdiales` | Una panda de verdiales | Diamante | 241 | 136 | 1,2 y 1,6 | Un solo día al año, el 28 de diciembre, pero se sabe cuándo. |
| `reyes` | Los Reyes Magos | Diamante | 227 | 163 | 0,9 y 1,7 | Una sola tarde al año, la del 5 de enero, pero se sabe cuándo. |
| `barco-fantasma` | El barco fantasma | Rubí | 143 | 86 | 1,6 y 1,8 | Menos de dos veces al año, de noche y sin avisar. |
| `ovni` | Un ovni despistado | Rubí | 170 | 99 | 1,6 y 1,9 | Menos de dos veces al año, de noche y sin avisar. |
| `san-juan` | La noche de San Juan | Rubí | 615 | 257 | 0,3 y 0,8 | Lo más difícil de todo: unas dos horas de una única noche al año. Mirando a ratos, en un año lo ve uno de cada tres. |
| `fuegos` | Fuegos por 100 días de racha | Rubí | – | – | – | Cien días seguidos de racha, y además verlos esa noche o las dos siguientes. |

## Casi imposible de ver

Ningún evento entero lo es, pero sí algunos colores del dragón, que dependen del tiempo que haga en Málaga:

- **Con nieve y con viento:** cero horas en cuatro años. «Viento» exige 39 km/h de media, y el máximo fue de 37.
- **Con niebla:** 32 horas en cuatro años. Nadie lo ha visto en la simulación.
- **Con tormenta:** 106 horas en cuatro años. Lo ve menos de una persona de cada diez en cuatro años.

La playa y el final del muelle quedan fuera del dibujo con la ventana muy estrecha. Entonces el cangrejo, el castillo de arena, el tiburón, el calamar y San Juan salen, pero no se ven, y no cuentan.
