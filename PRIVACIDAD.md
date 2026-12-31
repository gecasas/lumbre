# Política de privacidad de Lumbre

*[Read in English](PRIVACY.md). Última actualización: 31 de diciembre de 2026.*

Lumbre es un planificador personal para tu ordenador, publicado por gecasas. **Tus datos se quedan en tu ordenador. No los recibimos, ni tenemos un servidor al que pudieran llegar.** No hay cuentas, telemetría, anuncios ni seguimiento, y no se vende ni se comparte nada.

## Qué guarda Lumbre

Solo lo que tú escribes o eliges:

- Tus hábitos y lo que marcas cada día, tus rachas y tus pausas. Alguno puede ser de salud, como dormir o dejar de fumar.
- Tu ánimo, tu energía y tus notas.
- Tu calendario, tus objetivos y tus listas, y tu cumpleaños si lo pones.
- Los ingresos y gastos que apuntas. Lumbre no se conecta a ningún banco ni pide números de cuenta o de tarjeta.
- El nombre de la ciudad que eliges y dónde está, más o menos. Lumbre no usa la ubicación del ordenador.
- Tus ajustes y el álbum del paisaje.

Se guarda para enseñártelo y hacer las cuentas. No se usa nunca para otra cosa.

## Tu permiso

La versión de la Microsoft Store te lo pide antes de guardar nada: después de elegir el idioma, y antes de copiar los datos de la versión de nuestra web si la tenías. Dice que Lumbre guarda lo que apuntes sobre tus hábitos, tu ánimo, tu sueño y tu dinero, solo en este ordenador, y que nadie más lo recibe. Si no aceptas, se cierra sin guardar nada y te lo vuelve a preguntar la próxima vez.

Al aceptar, se anotan la fecha y la versión del texto en `consentimiento.json`, en la carpeta de tus datos. Puedes volver a leerlo en Ajustes > Tus datos. Para retirarlo, borra tus datos como se explica en «Cómo borrarlo todo»; si después vuelves a usar Lumbre, te lo preguntará otra vez.

## Dónde se guarda

| Versión | Carpeta |
|---|---|
| Microsoft Store | `C:\Users\<tú>\Lumbre` |
| Windows, desde nuestra web | `%LOCALAPPDATA%\io.github.gecasas.lumbre` |
| Linux | `~/.local/share/io.github.gecasas.lumbre` |

Se hace una copia cada día, en el mismo sitio, y también en una segunda carpeta si la eliges. Si esa carpeta se sincroniza con internet, las copias irán adonde las lleve ese servicio. Lo que exportas va a `Documentos\Lumbre`.

**Los datos, las copias y las exportaciones van sin cifrar.** Los protege tu usuario del ordenador: quien pueda abrir tus archivos podrá leerlos. Si te preocupa, activa el cifrado del disco.

La dirección secreta de un calendario de Google funciona como una contraseña, así que se guarda en el Administrador de credenciales de Windows o en el llavero de Linux, y nunca en la base, las copias ni las exportaciones.

Si tenías la versión de nuestra web, la de la Microsoft Store copia sus datos cuando aceptas que los guarde. Lo hace dentro de tu ordenador y no cambia los originales.

## Qué sale de tu ordenador

| Adónde | Cuándo | Qué envía |
|---|---|---|
| [Open-Meteo](https://open-meteo.com/en/terms) | Para enseñar el tiempo | Las coordenadas de la ciudad, con dos decimales |
| Open-Meteo | Al buscar una ciudad | Lo que escribes |
| [Google](https://policies.google.com/privacy) | Solo si conectas un calendario | La dirección secreta de ese calendario, para descargarlo. Lumbre no cambia nunca nada en Google |

Como en cualquier conexión, esos servicios ven tu dirección IP. Los enlaces se abren en tu navegador, y solo al pulsarlos. Si Windows no tiene WebView2, un componente de Microsoft, hay que descargarlo de Microsoft.

Microsoft, como dueña de la tienda, puede recoger datos de instalaciones y fallos según [su propia política](https://privacy.microsoft.com/privacystatement). Nosotros podemos ver esas cifras en total, nunca con lo que escribes en Lumbre.

## Qué puedes hacer

- **Ver tus datos y llevártelos:** Ajustes > Tus datos > Exportar en JSON.
- **Cambiarlos o borrarlos:** todo lo que escribes se puede editar y borrar en Lumbre. Las copias de antes lo conservan hasta que se renuevan o las borras.
- **Cortar las conexiones:** quita tus calendarios de Google en Ajustes. El tiempo necesita internet; sin él, Lumbre funciona igual.

## Cómo borrarlo todo

También es la forma de retirar tu permiso.

**Desinstalar la versión de la Microsoft Store no borra tus datos**, para que no los pierdas sin querer. Para borrarlos:

1. En Lumbre, abre Ajustes y quita tus calendarios de Google. Eso borra sus direcciones del Administrador de credenciales; desinstalar, no. Si ya la has desinstalado, busca en el Administrador de credenciales las entradas con «Lumbre» en el nombre y quítalas.
2. Desinstala Lumbre.
3. Borra la carpeta `C:\Users\<tú>\Lumbre`.
4. Si las usabas, borra la segunda carpeta de copias y `Documentos\Lumbre`.

La versión de nuestra web pregunta al desinstalarla si quieres borrar los datos. En Linux, borra tú su carpeta.

## Menores

Lumbre es apta para todas las edades y no recoge nada de nadie, tampoco de menores.

## Cambios y preguntas

Si esta política cambia, la nueva estará aquí con su fecha, y [su historial](https://github.com/gecasas/lumbre/commits/main/PRIVACIDAD.md) es público. Para preguntar, [abre una incidencia](https://github.com/gecasas/lumbre/issues). Es pública: no pongas datos personales.
