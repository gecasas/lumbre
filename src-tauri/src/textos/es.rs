//! Lo que dice Rust, en español. La otra mitad es `en.rs`: con un mensaje de menos en cualquiera, no compila.

use super::Texto;

pub fn decir(texto: &Texto) -> String {
    use Texto::*;
    match texto {
        Tal(t) => t.clone(),
        BaseDeDatos(e) => format!("Base de datos: {e}"),
        Archivo(e) => format!("Archivo: {e}"),

        ArchivoCortado => "El archivo está vacío o cortado.".into(),
        NoEsBase => "El archivo no es una base de datos.".into(),
        NoEsDeLumbre => "La base de datos no es de Lumbre.".into(),
        BaseSinVersion => "La base de datos no tiene versión.".into(),
        BaseMasNueva { suya, maxima } => {
            format!("Es de la versión {suya} y esta app solo conoce hasta la {maxima}.")
        }
        FilasSueltas(tabla) => format!("Hay filas de «{tabla}» sueltas, que no son de nadie."),
        SinAbrir => "Sin abrir.".into(),
        YaAbierta => "Lumbre ya está abierta en otra ventana.".into(),
        FaltaConCopias => "No está la base de datos, pero sí sus copias.".into(),
        FalloCopiaPrevia(motivo) => {
            format!("Ha fallado la copia de antes de actualizar. {}", decir(motivo))
        }
        HayCopiaPrevia(motivo) => format!("Hay una copia de como estaban. {}", decir(motivo)),
        BaseFunciona => "La base de datos funciona: no hay nada que reemplazar.".into(),
        MalEstado => "La app se ha quedado en mal estado. Ciérrala y ábrela.".into(),
        FalloAlCopiar => "Algo ha fallado al hacer la copia.".into(),
        OtraLumbreAbierta => "Mientras está abierta, sus datos pueden cambiar a mitad de la copia.".into(),
        EnLaOtraLumbre(motivo) => format!("En la Lumbre de la web: {}", decir(motivo)),
        CopiaNoExiste => "Esa copia no existe.".into(),
        CopiaNoSirve(motivo) => format!("Esa copia no sirve. {}", decir(motivo)),

        NoEsJson { linea, columna } => {
            format!("No es un JSON válido (línea {linea}, columna {columna}).")
        }
        NoEsExportacion => "El archivo no es una exportación de Lumbre.".into(),
        ExportacionSinVersion => "La exportación no dice de qué versión es.".into(),
        ExportacionMasNueva { suya, maxima } => format!(
            "La exportación es de la versión {suya} y esta app solo conoce hasta la {maxima}."
        ),
        ExportacionSinTablas => "La exportación no tiene tablas.".into(),
        TablaDesconocida(tabla) => {
            format!("La exportación tiene una tabla desconocida: «{tabla}».")
        }
        FaltaTabla(tabla) => format!("Falta la tabla «{tabla}»."),
        EnFila { tabla, fila, motivo } => format!("«{tabla}», fila {fila}: {}", decir(motivo)),
        HabitoSinInicio(nombre) => format!("El hábito «{nombre}» no tiene fecha de inicio."),
        NoSeExporta { tabla, campo } => format!("«{tabla}.{campo}» no se puede exportar."),
        NoEsObjeto => "no es un objeto".into(),
        CampoDesconocido(campo) => format!("campo desconocido «{campo}»"),
        FaltaCampo(campo) => format!("falta «{campo}»"),
        NoEsEntero(campo) => format!("«{campo}» no es un número entero"),
        NoEsTextoNiNumero(campo) => format!("«{campo}» no es un texto ni un número"),

        EventoNoExiste => "Ese evento ya no existe.".into(),
        YaNoEstaEnLaLista => "Eso ya no está en la lista.".into(),
        VacacionesNoExisten => "Esas vacaciones ya no existen.".into(),
        MovimientoNoExiste => "Ese movimiento ya no existe.".into(),
        CategoriaRepetida(nombre) => format!("Ya hay una categoría «{nombre}»."),
        CategoriaNoExiste => "Esa categoría ya no existe.".into(),
        TarjetaNoExiste => "Esa tarjeta ya no existe.".into(),
        AlgunaTarjetaNoExiste => "Alguna de esas tarjetas ya no existe.".into(),
        ListaNoExiste => "Esa lista ya no existe.".into(),
        AlgunaListaNoExiste => "Alguna de esas listas ya no existe.".into(),
        CampoNoExiste => "Uno de los campos ya no existe.".into(),
        ElementoNoExiste => "Ese elemento ya no existe.".into(),
        AlgunElementoNoExiste => "Alguno de esos elementos ya no existe.".into(),
        HabitoNoExiste => "Ese hábito ya no existe.".into(),
        InicioTarde => "El inicio tiene que ser anterior al primer cambio del hábito.".into(),
        PausaNoExiste => "Esa pausa ya no existe.".into(),
        ObjetivoNoExiste => "Ese objetivo ya no existe.".into(),
        AlgunObjetivoNoExiste => "Alguno de esos objetivos ya no existe.".into(),
        PasoNoExiste => "Ese paso ya no existe.".into(),
        AlgunPasoNoExiste => "Uno de los pasos ya no existe.".into(),
        CalendarioNoEsta => "Ese calendario ya no está.".into(),

        NoRecuerdoCarpeta => "No recuerdo qué carpeta elegiste. Vuelve a elegirla.".into(),
        CarpetaSinAnotar => "No se ha podido anotar la carpeta.".into(),
        CarpetaNoSeAbre => "Esa carpeta no se puede abrir.".into(),
        NoEsCarpeta => "Eso no es una carpeta.".into(),
        CarpetaDeLumbre => "Ahí ya están los datos o las copias de Lumbre. Elige otra, mejor en otro disco: si las dos están juntas, se pierden juntas.".into(),
        CarpetaConLetrasRaras => "El nombre de esa carpeta tiene letras que no se pueden guardar. Elige otra.".into(),
        CarpetaNoEsta => "La carpeta no está.".into(),
        CopiaNoEsta => "Esa copia no está. Comprueba que la segunda carpeta está conectada.".into(),
        NoPuedoEscribir(e) => format!("No puedo escribir en esa carpeta. {e}"),
        LoEscritoNoCoincide => "Lo escrito no coincide con la copia. Puede que ese disco esté mal.".into(),
        CopiaNoSeAbre { nombre, motivo } => {
            format!("La copia {nombre} no se puede abrir. {}", decir(motivo))
        }
        CarpetaDeLaOtraLumbre => "Esa carpeta es de otra versión de Lumbre. Elige otra: si comparten sitio, cada una podría borrar las copias de la otra.".into(),
        AvisoEnLaCarpeta => "Lumbre guarda en esta carpeta una segunda copia de tus datos, sin cifrar.\nNo borres este archivo: así sabe que es la suya.".into(),

        EligeSegunda => "Elige la segunda carpeta para las copias".into(),
        Elegir => "Elegir".into(),
        Cancelar => "Cancelar".into(),
        VentanaNoSeAbre => "No he podido abrir la ventana para elegir la carpeta.".into(),
        ExploradorNoSeAbre => "No he podido abrir la carpeta. Puedes copiar la ruta y abrirla tú.".into(),
        FaltaWebView => "Lumbre necesita Microsoft Edge WebView2 Runtime y no está en este ordenador. Pulsa Aceptar para ir a la página de Microsoft, instálalo y vuelve a abrir Lumbre.".into(),
        NavegadorNoSeAbre => "No se ha podido abrir el navegador.".into(),
        SoloEnlacesWeb => "Solo se abren enlaces que empiezan por http o https.".into(),
        // El nombre del archivo de una lista que no tiene ni letras ni números.
        NombreDeLista => "lista".into(),

        SinLlavero => "No he podido usar el llavero del sistema, así que no he guardado el enlace en ningún sitio. Comprueba que el llavero está activado y abierto (en KDE, KWallet), cierra Lumbre y vuelve a intentarlo.".into(),
        GoogleSinRed => "No he podido hablar con Google. Mira si tienes internet y vuelve a intentarlo. No se ha guardado nada.".into(),
        GoogleNoLoConoce => "Google dice que ese enlace no existe. Puede que esté cortado o que se haya restablecido: vuelve a copiarlo entero.".into(),
        GoogleRaro => "Google ha contestado algo que no es un calendario. Espera un momento y vuelve a intentarlo. No se ha guardado nada.".into(),
        NoEsElEnlace => "Ese no es el enlace secreto de Google Calendar.".into(),
        CalendarioRepetido(nombre) => format!("Ese calendario ya lo tienes: es «{nombre}»."),
        EnlaceSinBorrar => "No he podido borrar el enlace del llavero, así que no he quitado nada. Abre el llavero y vuelve a intentarlo.".into(),
        FalloConGoogle => "Algo ha fallado al hablar con Google.".into(),
    }
}
