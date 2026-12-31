//! Los textos de Rust que llegan a la pantalla, en los dos idiomas. Un error guarda qué ha pasado, no cómo se dice: se
//! escribe al enseñarlo, así que uno guardado cambia de idioma con la app.

mod en;
mod es;

use serde::{Deserialize, Serialize, Serializer};
use std::{
    fmt,
    sync::atomic::{AtomicBool, Ordering},
};

#[derive(Debug, Clone, PartialEq)]
pub enum Texto {
    /// Lo que dicen SQLite o el sistema, tal cual.
    Tal(String),
    BaseDeDatos(String),
    Archivo(String),

    ArchivoCortado,
    NoEsBase,
    NoEsDeLumbre,
    BaseSinVersion,
    BaseMasNueva {
        suya: usize,
        maxima: usize,
    },
    FilasSueltas(String),
    SinAbrir,
    YaAbierta,
    FaltaConCopias,
    FalloCopiaPrevia(Box<Texto>),
    HayCopiaPrevia(Box<Texto>),
    BaseFunciona,
    MalEstado,
    FalloAlCopiar,
    CopiaNoExiste,
    CopiaNoSirve(Box<Texto>),
    OtraLumbreAbierta,
    EnLaOtraLumbre(Box<Texto>),

    NoEsJson {
        linea: usize,
        columna: usize,
    },
    NoEsExportacion,
    ExportacionSinVersion,
    ExportacionMasNueva {
        suya: usize,
        maxima: usize,
    },
    ExportacionSinTablas,
    TablaDesconocida(String),
    FaltaTabla(String),
    EnFila {
        tabla: String,
        fila: usize,
        motivo: Box<Texto>,
    },
    HabitoSinInicio(String),
    NoSeExporta {
        tabla: String,
        campo: String,
    },
    NoEsObjeto,
    CampoDesconocido(String),
    FaltaCampo(String),
    NoEsEntero(String),
    NoEsTextoNiNumero(String),

    EventoNoExiste,
    YaNoEstaEnLaLista,
    VacacionesNoExisten,
    MovimientoNoExiste,
    CategoriaRepetida(String),
    CategoriaNoExiste,
    TarjetaNoExiste,
    AlgunaTarjetaNoExiste,
    ListaNoExiste,
    AlgunaListaNoExiste,
    CampoNoExiste,
    ElementoNoExiste,
    AlgunElementoNoExiste,
    HabitoNoExiste,
    InicioTarde,
    PausaNoExiste,
    ObjetivoNoExiste,
    AlgunObjetivoNoExiste,
    PasoNoExiste,
    AlgunPasoNoExiste,
    CalendarioNoEsta,

    NoRecuerdoCarpeta,
    CarpetaSinAnotar,
    CarpetaNoSeAbre,
    NoEsCarpeta,
    CarpetaDeLumbre,
    CarpetaConLetrasRaras,
    CarpetaNoEsta,
    CopiaNoEsta,
    NoPuedoEscribir(String),
    LoEscritoNoCoincide,
    CopiaNoSeAbre {
        nombre: String,
        motivo: Box<Texto>,
    },
    CarpetaDeLaOtraLumbre,
    /// Lo que se lee en `lumbre-copias.txt`.
    AvisoEnLaCarpeta,

    EligeSegunda,
    Elegir,
    Cancelar,
    VentanaNoSeAbre,
    NavegadorNoSeAbre,
    ExploradorNoSeAbre,
    /// Solo hace falta en la versión de la tienda, que no lo puede traer dentro.
    #[cfg_attr(not(all(windows, feature = "tienda")), allow(dead_code))]
    FaltaWebView,
    SoloEnlacesWeb,
    NombreDeLista,

    SinLlavero,
    GoogleSinRed,
    GoogleNoLoConoce,
    GoogleRaro,
    NoEsElEnlace,
    CalendarioRepetido(String),
    EnlaceSinBorrar,
    FalloConGoogle,
}

#[derive(Debug, Clone, Copy, PartialEq, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Idioma {
    Es,
    En,
}

impl Texto {
    pub fn en(&self, idioma: Idioma) -> String {
        match idioma {
            Idioma::Es => es::decir(self),
            Idioma::En => en::decir(self),
        }
    }
}

/// El de la app. Lo pone la interfaz antes de leer los datos: si están dañados, aquí no se sabría.
static EN_INGLES: AtomicBool = AtomicBool::new(false);

/// En el hilo de la ventana y sin esperar a nadie: lo que se pida después ya sale en ese idioma.
#[tauri::command]
pub fn hablar(idioma: Idioma) {
    EN_INGLES.store(idioma == Idioma::En, Ordering::Relaxed);
}

impl fmt::Display for Texto {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        let ingles = EN_INGLES.load(Ordering::Relaxed);
        f.write_str(&self.en(if ingles { Idioma::En } else { Idioma::Es }))
    }
}
impl Serialize for Texto {
    fn serialize<S: Serializer>(&self, s: S) -> Result<S::Ok, S::Error> {
        s.collect_str(self)
    }
}

#[cfg(test)]
mod pruebas {
    use super::{Idioma::*, Texto::*};

    /// Lo guardado no lleva idioma: se elige al decirlo, también lo que va dentro.
    #[test]
    fn un_error_se_dice_en_los_dos_idiomas() {
        let motivo = EnFila {
            tabla: "habito".into(),
            fila: 3,
            motivo: Box::new(FaltaCampo("nombre".into())),
        };
        let error = CopiaNoSirve(Box::new(motivo));
        assert_eq!(
            error.en(Es),
            "Esa copia no sirve. «habito», fila 3: falta «nombre»"
        );
        assert_eq!(
            error.en(En),
            "That backup can’t be used. “habito”, row 3: “nombre” is missing"
        );
    }
}
