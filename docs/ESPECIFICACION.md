# Lumbre: especificación

Planificador personal diario para un solo usuario y un solo portátil (Kubuntu). Interfaz en español y en inglés. Nombre provisional: Lumbre.

`docs/maqueta.html` es la referencia de **funciones y flujos**, no de aspecto. Si la maqueta y este documento se contradicen, manda este documento.

## 1. Prioridades, por orden

1. Los datos no se pierden nunca.
2. Fluidez: todo responde al instante.
3. Interfaz limpia y con personalidad propia.
4. Fácil de ampliar: añadir, editar o quitar tarjetas y secciones sin tocar el resto.

### Objetivos de rendimiento (en el portátil, versión de producción)

- Marcar un hábito o cambiar de sección: respuesta visible en menos de 100 ms.
- Arranque en frío hasta poder usar Hoy: menos de 2 s.
- Paisaje a unos 12 fps, con un máximo del 20 % de un núcleo sumando todos los procesos de la app. Es un tope para todas las fases, también con lluvia, gente y sorpresas. Con la ventana oculta o minimizada, se detiene.
- Prohibido: `backdrop-filter`, `filter: blur`, sombras animadas y animar propiedades que recalculen el diseño. Solo `transform` y `opacity`.

## 2. Tecnología

- Tauri 2, React, TypeScript estricto, Vite y SQLite.
- Todo gratis, local y sin cuentas. Sin telemetría.
- El llavero se usa con `keyring` (licencia MIT o Apache 2.0) y los calendarios se leen con `ical.js` (licencia MPL 2.0, sin modificar: si algún día se cambia, hay que publicar esos cambios).
- Funciona sin conexión. Solo usan la red el tiempo y Google Calendar.
- Las reglas (rachas, puntuaciones, días) son funciones puras, sin React ni base de datos, con la fecha actual como parámetro.
- La interfaz accede a los datos a través de una interfaz propia, nunca con SQL directo. Así se puede cambiar Tauri por la misma web instalada desde Chrome si hiciera falta.
- **Criterio para elegir:** si Tauri cumple los objetivos de rendimiento, se sigue con Tauri aunque Chrome vaya algo mejor, porque una web sola no garantiza el llavero, las copias en disco ni la conservación de los datos. Si no los cumple, se repite la medición con Google Chrome instalado antes de decidir.
- Fechas como `AAAA-MM-DD` en hora local. Dinero en céntimos enteros.
- Instaladores: un `.exe` para Windows 10 y 11 de 64 bits, en español y en inglés, y sin administrador, y un `.deb` para Ubuntu 22.04, Debian 12 y posteriores. Se compilan y se prueban en GitHub, en privado. Actualizar es instalar encima: conserva los datos y los accesos directos, no ofrece borrar nada y cierra Lumbre si está abierta (en Windows, tras preguntar).
- **Microsoft Store:** un paquete MSIX de 64 bits, en español y en inglés, que firma Microsoft. Es la misma app compilada con `--features tienda`; el `.exe` y el `.deb` no cambian.
- Migraciones numeradas. Copia de seguridad automática diaria, conservando las últimas 14, también en una segunda carpeta si se elige, y copia previa a cada migración y a cada versión nueva de la app. Exportar e importar en JSON.

### Datos

- La racha no se guarda. Las cantidades van en centésimas enteras (7,5 h = 750).
- El color de un hábito es un nombre de la paleta («coral»), nunca un código, para que cada estilo lo reinterprete.
- Claves foráneas activadas en cada conexión, borrado en cascada y restricciones que rechazan tipos, márgenes, días y fechas inválidos.
- El uso real, el desarrollo y la medición tienen carpetas distintas. Los tests usan carpetas temporales.
- **La versión de la Microsoft Store** guarda los datos en `C:\Users\<usuario>\Lumbre`, y no en AppData: lo que un paquete guarda ahí, Windows lo borra al desinstalar. Así sobreviven a desinstalar, restablecer y reinstalar. Ajustes dice dónde están, abre la carpeta y explica que desinstalar no los borra y cómo borrarlos.
- **Permiso,** solo en la versión de la Microsoft Store, porque su norma 10.5.5 lo exige para datos de salud y de dinero. Va después del idioma y antes de guardar nada o de copiar lo de la versión de la web.
  - Dice qué guarda Lumbre, que se queda en este ordenador y que nadie más lo recibe, con la política de privacidad enlazada. «Aceptar» no viene elegido: el foco está en el título.
  - Hasta aceptar no se crea ni la carpeta de los datos. «Salir sin guardar nada» cierra Lumbre, y la próxima vez se vuelve a preguntar, también el idioma.
  - Se anotan la fecha y la versión del texto en `consentimiento.json`, fuera de la base: restaurar e importar no lo cambian. Si cambia lo que dice el texto, sube su versión y se pregunta otra vez, sin tocar los datos.
  - En Ajustes > Tus datos se vuelve a leer. Se retira borrando los datos.
- **Paso desde la versión de la web** (0.5.1 o posterior), con el permiso dado y solo si la carpeta nueva no tiene datos: los que ya haya nunca se pisan.
  - La otra carpeta solo se lee. Si la otra Lumbre está abierta, se pide cerrarla; mientras se copia, no puede abrirse.
  - Se copia la base con su diario de SQLite a una carpeta de paso, `mudanza-de-lumbre`, y también las copias de seguridad. Todo se compara byte a byte, la copia se abre y se comprueba, y la base se coloca la última. Si algo falla o se corta, la siguiente vez se empieza otra vez y, mientras, se pueden restaurar las copias de la otra.
  - No se traen la segunda carpeta, los enlaces de Google ni lo descargado.
  - Al acabar, un aviso, una sola vez: los datos ya están aquí, usa solo esta y desinstala la otra. Dice qué segunda carpeta había y qué calendarios hay que volver a conectar.
  - Desinstalar la otra, aunque se le pida borrar sus datos, no toca la carpeta nueva.
- Una copia solo cuenta, y solo desplaza a la más antigua, si se ha comprobado que está sana.
- Los datos están en una carpeta del usuario que los demás usuarios normales no pueden leer. Desinstalar no los borra sin preguntar.
- La app solo se conecta a dos sitios. A Open-Meteo le envía el nombre de la ciudad que se busca o sus coordenadas con dos decimales. A Google, solo si se conecta un calendario, y solo para descargarlo. Ajustes lo explica.
- Los enlaces, el mapa de las listas y la página de Open-Meteo se abren en el navegador predeterminado, solo al pulsarlos y solo si son http o https. Siempre sale un aviso con «Copiar enlace», también cuando parece que ha ido bien: el sistema puede decir que sí sin que se abra nada.
- El mapa es Google Maps y busca el nombre del sitio y su ubicación.
- Restaurar e importar sustituyen todo y antes guardan una copia de lo que había. Si después hay calendarios de Google que volver a conectar, se dice cuáles antes de confirmar.
- **Segunda carpeta de copias:** opcional, para un USB, otro disco o una carpeta sincronizada. Recibe todas las copias, y también las de «Copiar ahora».
  - Cada copia se escribe con otro nombre, se vuelve a leer, se compara y se abre; solo entonces recibe el suyo. Nunca pisa un archivo distinto.
  - Si no está, la copia principal se hace igual, sale un aviso una vez por sesión y se pone al día sola cuando vuelve.
  - Lleva un archivo, `lumbre-copias.txt`, que la identifica. Sin él no se escribe: podría ser el sitio vacío donde se monta un USB.
  - Conserva 14 diarias y 14 hechas a mano, como la principal, y solo borra lo que Lumbre ha puesto ahí. Las de antes de un cambio grande no se borran solas en ninguna de las dos.
  - Las dos versiones no comparten carpeta. Si en la de la tienda se elige la que usa la otra, se guarda dentro, en `Lumbre Store`; las copias de la otra se ven y se restauran, pero no se tocan.
  - No puede ser la carpeta de los datos ni estar dentro. Al elegirla se avisa de que las copias van sin cifrar.
  - Se restaura desde cualquiera de las dos, también cuando la base de datos no se puede abrir.
- El JSON lleva número de versión. Se valida entero antes de tocar nada y entra en una única transacción: completo o nada.
- Si la base de datos falta habiendo copias, está dañada o es de una versión más nueva que la app, no se modifica ni se crea otra vacía encima: se avisa y se ofrece restaurar una copia. El archivo problemático se aparta, no se borra. También se puede importar un JSON o empezar de cero, con confirmación.
- Si al estrenar una versión falla la copia previa o la migración, la base queda como estaba y se dice, sin invitar a empezar de cero.
- Solo una ventana de la app puede usar los datos a la vez.

## 3. Navegación

- Menú desplegable a la izquierda, cerrado por defecto. Se abre con el logo de Lumbre, que es también el icono de la app. Al pasar el ratón pone «Menú».
- Contiene Hoy, Calendario, Hábitos, Dinero, Objetivos, Listas, Álbum (los eventos del paisaje y sus trofeos) y Ajustes.
- El botón se aparta al bajar por la página y vuelve al subir. Su fondo es distinto del de la app, y destaca con cualquier color.
- Se cierra con Escape, al pulsar fuera y al elegir. Uso completo con teclado.

### La primera vez

- Lo primero es elegir «Español» o «English», con el del sistema ya marcado. Lo demás sigue en ese idioma. Solo se pregunta una vez.
- La bienvenida sale solo si no hay nada guardado y nunca se ha respondido. Los ajustes que la app anota sola no cuentan. Es una pantalla, sin menú, con el paisaje arriba, una frase y tres opciones: «Usar una plantilla» (la destacada), «Empezar de cero» y «Ya tengo una copia», que importa un JSON.
- La plantilla es una lista con casillas. Los días y la meta de cada hábito se cambian ahí mismo. Lo marcado se crea en una sola transacción, todo o nada, desde hoy y con colores distintos mientras queden.
- Debajo de las opciones están la ciudad, con «Cambiar», y el cumpleaños, que es opcional.
- Al terminar, elija lo que elija, empieza el tour.
- En Hábitos, «Añadir desde plantilla» abre la misma lista sin lo que ya exista, archivado incluido, y sin nada marcado. Los nombres se comparan sin mayúsculas, tildes ni espacios de más.
- Los textos son genéricos y sin nada personal.

### Idiomas

- Español e inglés británico. Se elige la primera vez y se cambia en Ajustes, al instante y sin reiniciar. Quien actualiza sigue en español, sin que se le pregunte.
- Se traduce todo lo que dice la app, también los errores, los lectores de pantalla y la entrada del menú de aplicaciones. No se traduce lo que escribe el usuario, y lo creado desde una plantilla se queda en el idioma en que se creó.
- Cambian con el idioma las fechas, los plurales, los decimales, el orden alfabético, las búsquedas, el texto rápido y el CSV. No cambian la semana (en lunes), las 24 h, los °C ni los euros. Al escribir números valen la coma y el punto.
- El idioma es un ajuste más: va en la base, en las copias y en el JSON. Si una copia no lo trae, se queda el que esté puesto. En la base nunca hay textos traducidos que hagan de identificador.
- Los textos están en `src/idioma/es.ts` y `en.ts`, y los de Rust en `src-tauri/src/textos/`: si falta uno, no compila. Los términos, en `docs/GLOSARIO.md`.

### Tour

- Ilumina cada zona de Hoy, oscurece el resto y la explica al lado en una o dos frases, sin tapar lo iluminado. Baja solo hasta cada una. Ocho pasos como mucho: cabecera, hábitos, ánimo, seguimiento, Cuando pueda, rueda y año, menú y el secreto del faro.
- «Atrás», «Siguiente» y «Saltar», con el progreso («2 de 8»). También con las flechas; Escape lo cierra.
- Cuenta también lo que no se descubre solo: mantener pulsado, el estilo y los colores, y las fechas especiales.
- Lo oculto se salta y no cuenta en el progreso. De lo vacío se dice qué habrá, salvo la rueda y el año, que sin hábitos no están.
- En el último paso, tres clics en la Farola abren el panel y el tour acaba. Si no cabe en la ventana, dice el atajo.
- Sale solo una vez, tras la bienvenida, también si se salta. Quien ya tenía datos no lo ve. En Ajustes, «Ver el tour otra vez».
- No crea ni cambia ningún dato. Si el sistema pide reducir movimiento, no se desliza ni se anima.

## 4. Hoy

Todo lo importante y lo que se toca a diario está aquí. De arriba abajo:

1. **Cabecera con paisaje** (sección 9): fecha, hora, marca clara de «Hoy», flechas para cambiar de día y, bajo la hora, el tiempo: icono, temperatura y nombre.
2. **Hábitos** de ese día con su fuego, y lo que se está dejando.
3. **Ánimo y energía**, en una tarjeta más grande que el resto: escala de 5, gráfica de 14 días y una línea de nota.
4. **Tarjetas de seguimiento**: agua, sueño, lectura y las que se creen.
5. **Por delante**: próximos eventos con cuenta atrás.
6. **Dinero**: balance del mes, gráfica de ingresos y gastos, y botón +.
7. **Cuando pueda**: cosas sin fecha ni prisa, con «Vaciar cabeza» (una cosa por línea; si lleva día, va al calendario).
8. **Objetivos**: progreso y siguiente paso de cada uno.
9. **Rueda de hábitos**.
10. **Año**: un cuadrado por día, abajo del todo.

En «Cuando pueda», al marcar algo la casilla se dibuja y una línea tacha el texto poco a poco, renglón a renglón; al desmarcar, al revés.

Encima de los hábitos sale una línea discreta, «Se te pasó», si algo que venía de Cuando pueda se pasó de fecha sin hacer. Tiene «Hecho», «Cambiar día» y «Quitar». Los eventos normales no salen ahí.

Cada bloque se puede ocultar desde Ajustes. Los días pasados se editan enteros. En los futuros se pueden planificar eventos, pero no marcar hábitos ni registros.

- Si la app sigue abierta a medianoche, pasa sola al día nuevo, salvo que se esté viendo otro día o haya un formulario a medias. Al cerrar el formulario, pasa.
- En un día pasado, el fuego enseña la racha que había ese día.
- Si ayer quedó sin marcar algún hábito que tocaba, arriba de los hábitos sale una franja discreta, «Ayer te quedó sin marcar», con «Hecho» y «No lo hice» para cada uno. En contadores y cantidades se pone el valor.
  - Si por ese día sin marcar la racha se perdería, durante hoy el fuego se ve apagado, con el número anterior y «pendiente de ayer». Al pulsar «No lo hice», o al acabar hoy, se muestra perdida.
  - «No lo hice» se recuerda al cerrar la app.
  - Es solo presentación: el cálculo de la racha no cambia. No sale por días en pausa ni en «dejar algo».
  - Un valor por debajo de la meta también es una respuesta: ese día ya no se pregunta.
- Un contador o una cantidad se ve en la lista de hábitos o como tarjeta con gráfica de 14 días, nunca en los dos sitios. Se elige en el hábito y, de entrada, es una tarjeta. Si se oculta el bloque de tarjetas, vuelven a la lista.
- También hay tarjetas sueltas, sin meta ni racha. En ellas, apuntar un cero no es lo mismo que no apuntar nada.

## 5. Hábitos y rachas

Tipos: sí/no, contador, cantidad y «dejar algo». Se crean, editan, archivan (conservan historial) y borran (con confirmación).

Cada hábito tiene nombre, color, meta y unidad si procede, **días que tocan**, **margen de descanso** de 0 a 2 días y si aparece en la rueda. Los contadores y cantidades tienen además un **paso** para los botones + y −.

- El tipo no se cambia después de crear el hábito.
- La fecha de inicio puede ser anterior a hoy. Al crearlo así se ofrece «Ya llevaba esta racha», que marca como cumplidos los días que tocaban desde esa fecha hasta ayer, con un resumen antes de confirmar. En «dejar algo» no hace falta.

### Reglas de la racha

- La racha se calcula siempre desde el historial. No se guarda como contador.
- Cumplir suma 1, sea o no un día que toca.
- Tras cumplir el último día que tocaba, los días que no tocan no cuentan ni se muestran.
- Fallar un día que toca abre una cuenta de días seguidos sin cumplir. Desde ese momento también cuentan los días que no tocan, hasta que se cumpla.
- La racha se pierde cuando esa cuenta supera el margen.
- Un día que no toca aparece en Hoy solo si fallarlo haría perder la racha, con el aviso «Hoy toca o pierdes la racha».
- Un día que no toca siempre se puede marcar desde la sección Hábitos, aunque el hábito no salga en Hoy.
- El día actual sin marcar no es un fallo hasta que termina.
- Marcar tarde un día pasado recalcula la racha.
- Cambiar los días, el margen o la meta solo afecta de ese día en adelante: la configuración lleva fecha de inicio.
- Archivar congela la racha, que sigue al recuperar el hábito.
- «Dejar algo» suma cada día sin recaída, incluido hoy. Una recaída la pone a cero. No tiene margen. Apuntarla con «He caído», o en la tabla de Hábitos, se mantiene pulsado (apartado 10); deshacerla es un clic.

### Casos que deben tener test

Hábito de lunes a viernes, margen 2:

| Caso | Resultado |
|---|---|
| Viernes hecho, fin de semana sin ir, lunes hecho | Sigue. El fin de semana no aparece |
| Lunes y martes fallados, miércoles hecho | Sigue |
| Lunes, martes y miércoles fallados | Se pierde al acabar el miércoles |
| Viernes fallado, sábado sin ir | Sigue. El domingo aparece con el aviso |
| Viernes fallado, sábado y domingo sin ir | Se pierde al acabar el domingo |
| Viernes fallado, sábado hecho | Sigue. El domingo no aparece |

Hábito diario, margen 0: fallar un día la pierde. Añadir también casos de pausa, cambio de año, cambio de hora y cambio de configuración a mitad de racha.

### Pausas

- Vacaciones, viaje, enfermedad u otro motivo, por rango de fechas y sin límite. También hacia atrás.
- Puede quedar abierta, sin fecha de fin. Mientras dure una pausa, Hoy muestra un aviso con un botón para terminarla. El día en que se termina ya cuenta.
- Las pausas que se solapan cuentan como una sola.
- En pausa se puede marcar y desmarcar, y apuntar contadores y cantidades, también en días pasados. Hacerlo no quita la pausa.
- Lo hecho en pausa es un día hecho: suma a la racha, enciende el fuego y pone a cero la cuenta de fallos. Da igual si se marcó antes o después de poner la pausa.
- Lo que no se hace no rompe la racha, no es un fallo y no gasta margen. Un contador que no llega a la meta se guarda, pero cuenta como no hecho.
- En Hoy, los hábitos en pausa salen algo más apagados y con la etiqueta «En pausa». Se pulsan igual.
- En el contador del día, en el color del año y del mes y en la rueda, un hábito en pausa solo entra si se ha hecho. Un día en pausa sin nada hecho se ve en el color de las pausas.
- «Dejar algo» se congela: en pausa no suma, no se pierde y no se apuntan recaídas.
- Se ven en otro color en el calendario.

### Fuego

Pixel art, con niveles a los 1, 3, 7, 14, 30, 100 y 365 días. Cada nivel es mayor, más detallado y de otro color. Si hoy toca y falta por marcar, se ve apagado. En pausa y sin hacer se queda quieto y en azul grisáceo; hecho, arde como cualquier día.

Animaciones, en la lista de hábitos y en las tarjetas, con los colores de cada nivel:

| Nivel | Encender |
|---|---|
| 1 día | Una chispa prende la llama |
| 3 días | Varias chispas y un fogonazo |
| 7 días | La llama sube de golpe y se asienta |
| 14 días | Estallido de brasas |
| 30 días | Remolino de fuego que se cierra sobre la hoguera |
| 100 días | Un fénix verde sale, abre las alas y se deshace en brasas |
| 365 días | Un fénix azul da una vuelta alrededor del pebetero y se funde con el fuego |

- **Encender:** al marcar hoy, o al llegar a la meta en contadores y cantidades. **Apagar:** al desmarcar, la llama se encoge y queda humo.
- **Forma nueva:** el día en que la racha llega a otro nivel, el fuego anterior se transforma en el nuevo, con «Nuevo fuego: 7 días». Sustituye a la de encender. Una vez por nivel y racha. En «dejar algo» sale la primera vez que se ve ese día.
- La marca se guarda y se ve al instante. Duran de medio segundo a dos. No mueven el contenido ni bloquean clics, y la última sustituye a la anterior sin saltos.
- No salen al abrir la app, al cambiar de día, al empezar o terminar una pausa ni al editar días pasados, salvo la forma nueva de «dejar algo». Con el movimiento reducido, el cambio es directo.

## 6. Calendario

- Para eventos, exámenes, entregas y citas. No para la rutina diaria.
- Vistas de mes y semana. Crear con + o en un hueco vacío, arrastrar para mover, estirar para cambiar la duración y pulsar para editar.
- El campo de texto rápido («Dentista jue 16:30») solo aparece al pulsar +.

### Google Calendar

- Solo lectura y opcional: sin conectar nada, solo se nombra en Ajustes. No cuenta para hábitos, rachas, la rueda ni el color del mes.
- Cada calendario se conecta con su «dirección secreta en formato iCal», sin iniciar sesión. Solo vale `https://calendar.google.com/calendar/ical/…/private-…/basic.ics`; si se pega otra, se explica cuál es la buena. De cada uno se elige nombre, color y si se ve.
- **El enlace es una contraseña:** vive solo en el llavero del sistema. No está en la base, las copias, la exportación, los registros ni los mensajes de error, y no se vuelve a enseñar. Sin llavero no se guarda en ningún otro sitio. Al restaurar en otro ordenador hay que pegarlo otra vez. La versión de la tienda tiene sus propias entradas: quitar un calendario en una no deja sin enlace a la otra.
- **Al restaurar o importar** se borra el enlace de los calendarios que no están en esos datos, y los que se quitaron después de hacer la copia vuelven sin él. Volver a la copia previa no los recupera. Los que siguen conservan el suyo.
- Quitar un calendario borra su enlace, lo descargado y lo oculto.
- Se actualiza al abrir, cada 15 minutos con la ventana a la vista y con «Actualizar ahora», siempre aparte. Sin conexión se ve lo último descargado y de cuándo es. Lo descargado no entra en copias ni en la exportación.
- Un fallo de conexión se dice al pie del calendario y en Ajustes. Un enlace que ya no vale, también en Hoy, con un botón para poner otro.
- Los eventos llevan el color de su calendario y una G. Salen en el mes, la semana, Hoy y «Por delante», donde de cada serie solo sale lo próximo. Los de varios días salen en cada uno.
- No se arrastran, editan ni marcan: al intentarlo, sale una pista. Al pulsarlos se ve el detalle, con un botón que abre ese día en Google. «Ocultar en Lumbre» quita un día o la serie, y se recuperan en Ajustes.
- Con muchos a la vez, la semana enseña dos por hora y junta el resto en un «+N», que abre la lista del día.
- Todo lo que viene en un evento se trata como texto.

### Fechas especiales

- Cumpleaños, vacaciones y fiestas tienen su propio dibujo en el calendario y en el mes de hábitos de Hoy. En la semana, los nombres se leen enteros, aunque ocupen más renglones. El nombre sale también al pasar por encima y al abrir el día. Son solo visuales: no tocan hábitos, pausas ni rachas.
- **Cumpleaños:** solo día y mes, opcional. Se ofrece en la bienvenida y, a quien ya usaba la app, se pregunta una sola vez al abrirla; cerrar sin contestar cuenta como respuesta. Se cambia o se borra en Ajustes. El 29 de febrero se marca el 28 los años que no lo tienen.
- **Vacaciones:** periodos con nombre, primer y último día, en su propia tabla. Se ven como una franja continua, que se pulsa para editarla. Si dos se pisan, cada día enseña la que empezó antes.
- **Fiestas:** Año Nuevo, Reyes, Semana Santa (de Ramos a Resurrección), Día del Trabajo, San Juan, Asunción, Fiesta Nacional, Todos los Santos, Constitución, Inmaculada, Nochebuena, Navidad y Nochevieja. En Andalucía, el 28 de febrero. En Málaga, el 19 de agosto, el 8 de septiembre y la feria. Dependen de la ciudad elegida y se pueden ocultar.
- Se calculan sin internet y cada una va en su fecha propia: no se dice si un día es laborable ni a cuál se traslada.
- La feria va de sábado a sábado con el 19 de agosto dentro. La fecha la fija el Ayuntamiento cada año: fuera de los años comprobados se dice que es aproximada.
- El dibujo convive con el color de los hábitos, la marca de recaída, hoy y el día elegido. Si coinciden varias fechas, se dibuja el cumpleaños; si no lo hay, la fiesta de un día antes que la de una semana. Las demás se leen en el detalle.

## 7. Dinero

Ingresos y gastos con concepto, categoría y fecha. Balance del mes, evolución de 6 meses, reparto por categorías y límite mensual de gasto.

## 8. Objetivos, rueda y año

- **Objetivos:** divididos en pasos que se marcan manteniendo pulsado (apartado 10) y se desmarcan con un clic. Vista de lista y de mapa mental. Borrar uno con pasos pide confirmación.
  - Cada objetivo se dibuja como una escalera, con más detalle cuanto más largo: hasta 3 pasos, sencilla; de 4 a 7, con un descansillo y su adorno; desde 8, un recorrido por tramos de cuatro, con un hito en cada descansillo y una meta mayor. Por encima de 24 pasos se agrupan.
  - Se distingue lo hecho, el siguiente y lo que falta, y el dibujo gana detalle según se avanza. Cada estilo tiene el suyo.
- **Rueda:** qué hábitos y estadísticas van mejor y peor en los últimos 30 días, sin contar pausas, salvo los hábitos que se hayan hecho en ellas. Incluye ánimo y dinero, y cada eje se puede quitar. No hay familia, amigos ni pareja.
  - La nota de un hábito es lo cumplido entre los días que tocaban, sin días anteriores a su inicio. Un día en pausa entra solo si se hizo. Un contador a medias suma su parte.
  - Sin una semana de datos no se da nota. Con menos de 3 ejes se ven barras.
- **Año:** al pulsar un día se abre ese día. Ampliable, con vista mensual. El color dice qué parte se cumplió de lo que tocaba. «Dejar algo» no cuenta, salvo que ese día no hubiera otra cosa.
  - En el mes, una marca con forma propia señala los días en que se recayó en algo que se está dejando. Al pasar por encima se lee en qué, y también al abrir ese día. Es independiente del color: un día con todo hecho puede llevarla.
  - Un hábito diario sin hacer nunca la pone. Se calcula del historial, sin guardarlo.

### Listas

Para guardar lo que se quiera recordar: películas, sitios, libros, regalos. Apuntar algo cuesta un nombre e Intro.

- **Una lista** tiene nombre, icono y color, y sale de una plantilla: Películas, Series, Libros, Videojuegos, Sitios para comer, Lugares y viajes, Ideas de regalo o En blanco. Se puede ordenar, archivar, duplicar y borrar con «Deshacer».
- **Cambiar el orden,** aquí y en toda la app: se coge el elemento y va pegado al puntero desde el punto por el que se cogió, los demás se apartan y dejan ver el hueco, y al soltar cae en él. Escape lo devuelve a su sitio. Junto al borde, la página se desplaza sola. Con teclado, las flechas en el asa: arriba y abajo cambian de fila.
- **Campos,** a elegir en cada lista: estado, nota, fecha en que lo hice, favorito, comentario, ubicación, precio, enlace y etiquetas. Además, hasta 20 propios: texto, número, fecha, sí o no, u opciones. El día en que se apunta se guarda siempre solo.
- **Quitar un campo de la lista solo lo esconde:** lo escrito vuelve al ponerlo. Lo único que borra es quitar un campo propio, y si tiene algo escrito se avisa y se ofrece ocultarlo. El tipo de un campo propio no se cambia una vez creado.
- **Nota:** cinco estrellas con medias, o de 0 a 10 con un decimal. Por dentro es la misma, de 0 a 100: cambiar de una a otra no pierde nada.
- **Estado:** pendiente, a medias (opcional) y hecho, con los nombres que quiera cada lista. Al pasar algo a hecho se apunta la fecha de hoy si no tenía. Al añadirlo ya hecho no se inventa ninguna.
- **Añadir:** los repetidos se avisan y no se impiden. Al pegar varias líneas se enseña antes qué va a entrar, con los repetidos sin marcar.
- **Ver:** compacta o en fichas. Se busca en una lista o en todas, sin mirar tildes. Se ordena por lo último apuntado, fecha, nota, nombre u orden propio, y se filtra por estado, etiqueta, nota y favoritos.
- **Mover** a otra lista conserva todo, también lo que la otra no enseña.
- **Resumen:** total, nota media, mejores, por mes, dinero y etiquetas. Solo lo que tenga sentido con los campos de la lista.
- **«Elige por mí»** saca uno al azar de los pendientes y no repite el anterior.
- **En el calendario:** una línea discreta al abrir un día que no es hoy y otra en «Todo el día» de la semana. No toca hábitos, rachas ni el color del mes.
- **CSV:** una lista, con sus campos visibles. Con la app en español, separado por punto y coma y con coma decimal; en inglés, por comas y con punto. Así se abre tal cual en una hoja de cálculo de ese idioma.
- Sin fotos en esta versión.

## 9. Paisaje

Málaga en pixel art, como franja superior de Hoy: Alcazaba, catedral con su única torre, Farola, puerto y mar. Debe sentirse viva y detallada, nunca un fondo vacío. Más adelante, un segundo escenario de campo fantástico: la escena se diseña como módulo intercambiable.

- **Dibujo:** canvas 2D a baja resolución, escalado por un factor entero y sin suavizado. Capas estáticas dibujadas una vez y guardadas. Paleta limitada y común.
- **Cielo:** sol y luna avanzan según el amanecer y la puesta reales. Los dos cruzan de izquierda a derecha, por preferencia y no por geografía. La luna va de la puesta al amanecer, para que siempre se vea de noche, con su fase real y como se ve desde la ciudad elegida: en el norte, la creciente iluminada por la derecha y la menguante, por la izquierda; en el sur, al revés. El letrero de la fecha no tapa el reflejo del sol. Colores de noche, alba, día, atardecer y crepúsculo, con cambios por escalones o tramado, no con degradados suaves.
- **Tiempo:** despejado, nuboso, cubierto, viento, niebla, lluvia, tormenta y nieve, con el tiempo real de la ciudad elegida. En el letrero, un icono de píxel, con versión de día y de noche, y su nombre. Sin datos no se enseña ninguno.
- **Temperatura:** media de las horas de día y, tras la puesta, media de la noche.
  - Su aspecto dice si hace frío o calor para esa ciudad, en cinco tramos con paso suave: mucho frío (celeste, con escarcha y copos), fresco (azulado), templado (neutro), calor (anaranjado) y mucho calor (rojizo, con ondas y una gota de sudor). Va siempre sobre su propio fondo oscuro, para que se lea con cualquier color y cielo.
  - Málaga: hasta 8, 15, 24 y 32 °C. Se ajustan en `src/tiempo/tramos.ts`.
  - En otra ciudad salen del histórico de Open-Meteo, que se pide una vez por ciudad y se guarda. Si no se puede, valen los de Málaga.
- **Datos:** Open-Meteo, sin clave. Consulta cada 30 minutos como mucho, guardando la última respuesta. Sin conexión, el sol se calcula en local y se indica que el tiempo no está actualizado. Hay que citar Open-Meteo con enlace.
- **Ciudad:** Málaga si no se elige otra. Se cambia en la bienvenida y en Ajustes, buscándola por su nombre en Open-Meteo, con región y país. Se busca en los dos idiomas, así que «Londres» y «London» la encuentran siempre; cada sitio sale una vez y con su nombre en el idioma de la app. Sin GPS ni detección automática, y sin preguntar nada a quien ya usaba la app.
  - De ella son el tiempo, la temperatura, el amanecer, la puesta y la luna. El dibujo es siempre Málaga, y la fecha y la hora, las del ordenador.
  - Se guardan el nombre y las coordenadas con dos decimales, en un ajuste: entra en las copias y en el JSON.
  - Al cambiarla se tira el tiempo de la anterior, también si llega tarde. Sin conexión se mantiene la actual y se explica.
  - Hay que citar también a GeoNames, de donde salen los nombres.
- **Modo de prueba:** en desarrollo, un panel permite forzar hora, tiempo y evento.

### Estaciones

- El paisaje sigue la estación de la fecha, con un cambio repartido en unas dos semanas: cada árbol, flor o puesto cambia un día distinto.
- **Otoño:** hojas ocres que caen y se acumulan, puestos de castañas y luz dorada.
- **Invierno:** puestos de chocolate, gente abrigada, árboles sin hojas, luces de Navidad en sus fechas y algo de nieve decorativa en tejados y suelo. Con lluvia o tormenta esa nieve se derrite, y vuelve poco a poco al parar. Si nieva de verdad, hay más.
- **Primavera:** jacarandas, balcones con flores, pétalos y más pájaros.
- **Verano:** sombrillas y bañistas en la playa, chiringuito, heladería, atardeceres más intensos y feria en agosto.
- Palmeras, cipreses, naranjos y pinos no pierden la hoja.
- Estación, tiempo y hora van juntos: sin bañistas con tormenta ni puestos abiertos de madrugada.

### Vida y sorpresas

Además de lo que hay siempre (gente, ventanas, barcos), un planificador reparte los eventos en tres niveles. Todas las frecuencias están en `src/paisaje/frecuencias.ts`.

| Nivel | Cómo es | Ejemplos |
|---|---|---|
| Cotidiano | Pequeño y discreto, cada pocos minutos | Gaviotas, peces, aviones, pescador, ciclistas, gato, ropa tendida, músico |
| Raro | Llamativo, unos pocos al día como mucho | El Boquerón, La Biznaga, señales, carrera, persecución, helicóptero, delfines, el tiburón y el calamar del pescador |
| Muy raro | Días o semanas | Fénix, El Boquerón contra su villano, ovni, dragón, ballena con alas, barco fantasma |
| Fechas y logros | Cuando toca | Reyes Magos, feria de agosto, San Juan, verdiales, 100 días de racha, objetivos |

- Hay un descanso mínimo entre eventos, un solo evento grande a la vez y no se repiten los recientes. Cada uno dice con qué hora, tiempo y estación puede salir. Casi siempre hay calma.
- **Pescador:** lo normal es un pez, una bota o nada. De menos a más raro: un pez dorado, un tiburón que casi lo tira y un calamar gigante. Los dos últimos cuentan como evento grande.
- **La Biznaga:** heroína propia, que vuela. Tiene su señal, en otra zona, y sale también junto a El Boquerón.
- **Dragón:** su color depende del tiempo.
- **Objetivos:** al completar un escalón sale algo pequeño, y al cumplir el objetivo entero, algo grande. En el momento, fuera del reparto, y no se repite por desmarcar y volver a marcar. Si el paisaje no está a la vista, espera.
- Sin destellos rápidos: siempre por debajo de 3 por segundo.

- Algunas veces, un rato después de verse el foco, aparece El Boquerón, en cualquiera de sus dos formas. Nunca los dos a la vez.
- El Boquerón y el músico tienen la escala de la gente del paseo. Al músico se le encuentra por las notas; a El Boquerón, por la capa en forma de cola de pez, el azul y plata y el sedal.
- El Boquerón aparece de dos formas, al azar:
  - **Recorrido:** entra por un lado y cruza la ciudad hasta salir por el otro, balanceándose. A ratos corre por un tejado, salta o se para.
  - **Vigía:** asoma en lo alto de la Farola, mira a los lados, se agacha, se sienta a pescar y al rato se va balanceándose.
  - Se mueve con peso: acelera al bajar, frena al subir y se suelta arriba. El sedal sale de la caña y se engancha en un punto real del dibujo. No repite recorrido ni pausas.
- Nunca más de un evento grande a la vez. Cada uno tarda en repetirse y se recuerda cuándo salió.
- Añadir una sorpresa es añadir un archivo, sin tocar el motor.
- Todos los personajes y símbolos son originales. Nada que se reconozca como Spider-Man, Batman u otra marca.
- Si el sistema pide reducir movimiento, la escena queda quieta.

### Trofeos y álbum (camino a la 1.0, parte 2)

- Cada evento tiene un trofeo: bronce, plata, oro, diamante o rubí. Son una pirámide, y se clasifican por lo que cuesta verlos de verdad, medido con una simulación. A igual dificultad, el más espectacular sube. La tabla con los motivos está en `docs/TROFEOS.md` y la clasificación, en `src/trofeos/rareza.ts`. No cambia la frecuencia con la que salen.
- Cada captura del pescador es una ficha. El dragón es una sola, que colecciona sus ocho colores.
- **Solo cuenta lo que se ha visto:** la ventana y el paisaje a la vista, nada tapándolo y bastante del dibujo en pantalla durante algo más de un segundo, desde que se reconoce. Si no, queda para la próxima.
- **Aviso:** la primera vez que se ve algo sale un panel arriba a la derecha con su trofeo, su título y su categoría. Dura 5 segundos. De uno en uno. Con el ratón encima espera, y al pulsarlo abre la ficha. No toma el foco, no tapa nada que se pueda pulsar y espera si hay un formulario abierto. En rachas y objetivos sale al acabar la celebración. Si la app se cierra antes, sale al volver.
- Lo ya visto antes de haber trofeos conserva fechas y veces, y no avisa.
- **Lo forzado no cuenta:** ni lo que se lanza desde el panel secreto ni nada de lo que pase mientras se simula hora, tiempo, época o temperatura.
- **Álbum:** por trofeo, con el progreso de cada categoría y el total, y filtros. Lo conseguido enseña miniatura, título, primera vez y veces, y se abre en grande con un texto. Lo que falta, silueta y una pista que no lo desvela. Una categoría completa cambia su cabecera para siempre.
- Las miniaturas se dibujan a un número entero de píxeles de la pantalla y siempre caben en su hueco.

### Panel secreto (fase 5)

- Está también en la app final. Se abre con tres clics seguidos en la Farola o con Ctrl+Mayús+F. No aparece en el menú. La única pista es el último paso del tour.
- Una sorpresa nueva aparece sola en el panel. Al cerrar la app también se restaura todo.
- Lanza cualquier evento, agrupados por trofeo en secciones plegables y con buscador, y simula estación, tiempo, hora y temperatura. «Volver a la realidad» lo restaura todo.
- **Probar logros:** un botón por categoría, otro que enseña las cinco seguidas y, en cada evento de la lista, uno pequeño con su trofeo que enseña su aviso sin lanzar el evento. El aviso es el mismo que el de verdad. Es una muestra: no entra en el álbum, no suma veces y no gasta el aviso real. Salen de uno en uno, por delante de los de verdad que haya pendientes, y también mientras se simula. «Parar» quita la que esté saliendo y vacía las demás, sin perder ninguno real. Al pulsar una se abre su ficha; si aún no se ha conseguido, solo el álbum.
- Lanzar un evento no enseña su aviso.
- Tiene un botón para cada forma de las que salen de varias maneras: cada captura del pescador, cada color del dragón.
- Enseña encender, apagar y forma nueva de cada nivel en un fuego de prueba.
- Es solo visual: no toca fechas, hábitos, contadores de sorpresas ni álbum. La hora forzada es la del dibujo, nunca la de la app.

## 10. Aspecto

- El paisaje y los fuegos son siempre pixel art. La interfaz lo es en el estilo Píxel, el predeterminado: colores planos, bordes nítidos, iconos de píxel propios. Los otros tres estilos son modernos, sin píxeles en la interfaz.
- La rueda de hábitos es la excepción: líneas finas y suaves, relleno plano translúcido y letra normal, sin degradados, brillos ni sombras. Los nombres largos se parten en renglones, nunca se cortan.
- Lo que tiene varias versiones hechas (rueda y logo) se elige en `src/diseno.ts`.
- En Píxel, la fuente de píxel va solo en títulos y números grandes, y el texto normal en una fuente legible. Los demás estilos tienen la suya. Todas incluidas en la app, con licencia libre.
- Nada de aspecto genérico de IA: sin degradados, cristal, brillos, morados de serie ni todo en tarjetas redondeadas idénticas. Tampoco emojis como iconos.
- **Colores** y **estilo** son dos ajustes separados, y cualquiera combina con cualquiera. Se eligen en Ajustes con miniaturas, cambian al instante y se guardan. Ni el paisaje ni los fuegos cambian con ellos.
- **Colores**, solo la paleta: Brasa (el de siempre), Vino dulce, Biznaga, Carbón y Fósforo, oscuros; Cal, Azulejo, Albero y Gazpacho, claros. Un test comprueba el contraste de todas las combinaciones de color y estilo en todos los estados: 4,5:1 en textos y 3:1 en iconos y en los bordes que hacen falta para reconocer un control.
- **Estilos:** cambian la tipografía, la composición, los espacios, la forma de los controles, los iconos y la manera de moverse. En blanco y negro se distinguen de un vistazo.
  - **Píxel**, el de siempre.
  - **Limpio:** letra sans, una columna con mucho aire, líneas finas y movimiento elástico.
  - **Editorial:** titulares grandes con el contenido al lado, casi sin cajas, y marcas como trazos de tinta.
  - **Táctil:** controles con cuerpo, teclas que se hunden y piezas que encajan.
  - Quien tuviera un estilo retirado pasa a Píxel.
- **Microanimaciones:** todo lo que cambia algo o abre un panel responde al pasar por encima, al pulsar, al abrir y al cerrar, con las duraciones y el carácter de cada estilo (inventario en `docs/ANIMACIONES.md`). Nunca retrasan la acción ni bloquean clics, y se apagan con el movimiento reducido. La única excepción es mantener pulsado.
- **Mantener pulsado:** apuntar una recaída (2 s), completar un paso de un objetivo (1 s) y el paso que completa el objetivo (2 s) cuestan más que un clic, a propósito. Los tiempos están juntos en `src/componentes/mantener.ts`.
  - Una barra se llena sobre el botón, que se hunde. Se registra una sola vez, justo al llenarse, aunque se siga pulsando; los globos y la fiesta salen en ese momento.
  - Soltar antes, salir del botón, Escape, desplazar la página o que la ventana pierda el foco lo cancelan: la barra se vacía, no se guarda nada y la siguiente vez empieza de cero.
  - Un clic corto solo enseña «Mantén pulsado». Con Espacio o Intro funciona igual.
  - Con el movimiento reducido se sigue viendo la barra, sin nada más.
  - Los hábitos diarios, «Cuando pueda» y todo lo que deshace siguen con un clic.
- Todo recurso externo se anota en `CREDITOS.md` con autor, enlace y licencia. Solo licencias que permitan redistribuir.
- Contraste suficiente, foco visible y zonas de clic cómodas.

## 11. Fases

Cada fase termina con la app funcionando, comprobada y con una lista de pruebas para el usuario. No se empieza la siguiente sin su visto bueno.

1. **Cimientos y prueba de fluidez.** Proyecto, repositorio, menú lateral y una primera Málaga con cielo, sol, luna y lluvia. Medir el rendimiento en Tauri y en Chrome y decidir con datos.
2. **Datos, hábitos y rachas.** Base de datos, copias de seguridad, todos los tipos de hábito, pausas, fuego y navegación entre días.
3. **Resto de Hoy.** Ánimo, tarjetas, Cuando pueda, rueda y año.
4. **Calendario, Dinero y Objetivos.**
5. **Paisaje vivo.** Tiempo real, gente, sorpresas y álbum.
6. **Estilos y pulido**, en dos partes:
   - **6A.** Interfaz, colores y estilos, estaciones, paisaje vivo, fechas especiales y mantener pulsado. Cerrada.
   - **6B.** Es ahora la parte 3 del camino a la 1.0.
7. **Camino a la 1.0,** en cinco partes: Listas; trofeos y álbum por rareza; Google Calendar en solo lectura, una segunda carpeta para las copias automáticas, por si falla el disco, y retoques; instaladores 1.0 y README. Antes de la última se añadió la versión en inglés.

## 12. Fuera de alcance por ahora

IA dentro de la app, versión móvil, sincronización entre equipos, cuentas de usuario y escritura en Google Calendar.
