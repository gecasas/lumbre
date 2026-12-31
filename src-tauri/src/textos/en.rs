//! What Rust says, in British English. Terms are in `docs/GLOSARIO.md`.

use super::Texto;

pub fn decir(texto: &Texto) -> String {
    use Texto::*;
    match texto {
        Tal(t) => t.clone(),
        BaseDeDatos(e) => format!("Database: {e}"),
        Archivo(e) => format!("File: {e}"),

        ArchivoCortado => "The file is empty or cut short.".into(),
        NoEsBase => "The file isn’t a database.".into(),
        NoEsDeLumbre => "The database isn’t one of Lumbre’s.".into(),
        BaseSinVersion => "The database has no version.".into(),
        BaseMasNueva { suya, maxima } => {
            format!("It’s version {suya}, and this app only knows up to {maxima}.")
        }
        FilasSueltas(tabla) => format!("There are stray rows in “{tabla}” that don’t belong to anything."),
        SinAbrir => "Not opened.".into(),
        YaAbierta => "Lumbre is already open in another window.".into(),
        FaltaConCopias => "The database is missing, but its backups are there.".into(),
        FalloCopiaPrevia(motivo) => {
            format!("The backup made before updating has failed. {}", decir(motivo))
        }
        HayCopiaPrevia(motivo) => format!("There’s a backup of how things were. {}", decir(motivo)),
        BaseFunciona => "The database works: there’s nothing to replace.".into(),
        MalEstado => "The app has got itself into a bad state. Close it and open it again.".into(),
        FalloAlCopiar => "Something went wrong while backing up.".into(),
        OtraLumbreAbierta => "While it’s open, its data could change halfway through the copy.".into(),
        EnLaOtraLumbre(motivo) => format!("In the Lumbre from the website: {}", decir(motivo)),
        CopiaNoExiste => "That backup doesn’t exist.".into(),
        CopiaNoSirve(motivo) => format!("That backup can’t be used. {}", decir(motivo)),

        NoEsJson { linea, columna } => {
            format!("It isn’t valid JSON (line {linea}, column {columna}).")
        }
        NoEsExportacion => "The file isn’t a Lumbre export.".into(),
        ExportacionSinVersion => "The export doesn’t say which version it is.".into(),
        ExportacionMasNueva { suya, maxima } => format!(
            "The export is version {suya}, and this app only knows up to {maxima}."
        ),
        ExportacionSinTablas => "The export has no tables.".into(),
        TablaDesconocida(tabla) => {
            format!("The export has an unknown table: “{tabla}”.")
        }
        FaltaTabla(tabla) => format!("The table “{tabla}” is missing."),
        EnFila { tabla, fila, motivo } => format!("“{tabla}”, row {fila}: {}", decir(motivo)),
        HabitoSinInicio(nombre) => format!("The habit “{nombre}” has no start date."),
        NoSeExporta { tabla, campo } => format!("“{tabla}.{campo}” can’t be exported."),
        NoEsObjeto => "it isn’t an object".into(),
        CampoDesconocido(campo) => format!("unknown field “{campo}”"),
        FaltaCampo(campo) => format!("“{campo}” is missing"),
        NoEsEntero(campo) => format!("“{campo}” isn’t a whole number"),
        NoEsTextoNiNumero(campo) => format!("“{campo}” is neither text nor a number"),

        EventoNoExiste => "That event no longer exists.".into(),
        YaNoEstaEnLaLista => "That’s no longer on the list.".into(),
        VacacionesNoExisten => "That holiday no longer exists.".into(),
        MovimientoNoExiste => "That transaction no longer exists.".into(),
        CategoriaRepetida(nombre) => format!("There’s already a category called “{nombre}”."),
        CategoriaNoExiste => "That category no longer exists.".into(),
        TarjetaNoExiste => "That card no longer exists.".into(),
        AlgunaTarjetaNoExiste => "One of those cards no longer exists.".into(),
        ListaNoExiste => "That list no longer exists.".into(),
        AlgunaListaNoExiste => "One of those lists no longer exists.".into(),
        CampoNoExiste => "One of the fields no longer exists.".into(),
        ElementoNoExiste => "That item no longer exists.".into(),
        AlgunElementoNoExiste => "One of those items no longer exists.".into(),
        HabitoNoExiste => "That habit no longer exists.".into(),
        InicioTarde => "The start has to be before the habit’s first change.".into(),
        PausaNoExiste => "That pause no longer exists.".into(),
        ObjetivoNoExiste => "That goal no longer exists.".into(),
        AlgunObjetivoNoExiste => "One of those goals no longer exists.".into(),
        PasoNoExiste => "That step no longer exists.".into(),
        AlgunPasoNoExiste => "One of the steps no longer exists.".into(),
        CalendarioNoEsta => "That calendar is no longer here.".into(),

        NoRecuerdoCarpeta => "I can’t remember which folder you chose. Choose it again.".into(),
        CarpetaSinAnotar => "The folder couldn’t be saved.".into(),
        CarpetaNoSeAbre => "That folder can’t be opened.".into(),
        NoEsCarpeta => "That isn’t a folder.".into(),
        CarpetaDeLumbre => "Lumbre’s data or backups are already there. Choose another folder, ideally on a different disk: if both are kept together, they’re lost together.".into(),
        CarpetaConLetrasRaras => "That folder’s name has characters that can’t be saved. Choose another one.".into(),
        CarpetaNoEsta => "The folder isn’t there.".into(),
        CopiaNoEsta => "That backup isn’t there. Check that the second folder is connected.".into(),
        NoPuedoEscribir(e) => format!("I can’t write to that folder. {e}"),
        LoEscritoNoCoincide => "What was written doesn’t match the backup. That disk may be faulty.".into(),
        CopiaNoSeAbre { nombre, motivo } => {
            format!("The backup {nombre} can’t be opened. {}", decir(motivo))
        }
        CarpetaDeLaOtraLumbre => "That folder belongs to another version of Lumbre. Choose another one: if they share a place, each could delete the other’s backups.".into(),
        AvisoEnLaCarpeta => "Lumbre keeps a second copy of your data in this folder, unencrypted.\nDon’t delete this file: it’s how Lumbre knows the folder is its own.".into(),

        EligeSegunda => "Choose the second folder for your backups".into(),
        Elegir => "Choose".into(),
        Cancelar => "Cancel".into(),
        VentanaNoSeAbre => "I couldn’t open the window for choosing the folder.".into(),
        ExploradorNoSeAbre => "I couldn’t open the folder. You can copy the path and open it yourself.".into(),
        FaltaWebView => "Lumbre needs Microsoft Edge WebView2 Runtime, and it isn’t on this computer. Click OK to open Microsoft’s page, install it and open Lumbre again.".into(),
        NavegadorNoSeAbre => "The browser couldn’t be opened.".into(),
        SoloEnlacesWeb => "Only links that start with http or https can be opened.".into(),
        // The file name of a list with no letters or numbers in it.
        NombreDeLista => "list".into(),

        SinLlavero => "I couldn’t use the system keyring, so I haven’t saved the link anywhere. Check that the keyring is turned on and unlocked (in KDE, KWallet), close Lumbre and try again.".into(),
        GoogleSinRed => "I couldn’t reach Google. Check your internet connection and try again. Nothing has been saved.".into(),
        GoogleNoLoConoce => "Google says that link doesn’t exist. It may be cut short, or it may have been reset: copy the whole link again.".into(),
        GoogleRaro => "Google replied with something that isn’t a calendar. Wait a moment and try again. Nothing has been saved.".into(),
        NoEsElEnlace => "That isn’t the secret link from Google Calendar.".into(),
        CalendarioRepetido(nombre) => format!("You already have that calendar: it’s “{nombre}”."),
        EnlaceSinBorrar => "I couldn’t delete the link from the keyring, so I haven’t removed anything. Unlock the keyring and try again.".into(),
        FalloConGoogle => "Something went wrong while talking to Google.".into(),
    }
}
