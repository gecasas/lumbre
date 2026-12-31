//! Lo que la interfaz puede pedir. Es la otra mitad de `src/datos/tauri.ts`.

use super::{
    base::{fallo, Problema, Res},
    calendario::{self, Evento, Vacaciones},
    dinero::{self, Categoria, Dinero, Limite, Movimiento},
    google::{self, Calendario, Oculto},
    habitos::{self, CambioPausas, Cambios, Habito, Nuevo, Pausa},
    hoy::{self, Animo, DatosTarjeta, EnTarjetas, Hoy, Pendiente},
    listas::{self, Elemento, Lista},
    mudanza,
    objetivos::{self, Objetivo},
    permiso::{self, Permiso},
    segunda::{self, Segunda},
    Almacen, Copia,
};
use crate::google::{Google, PorReconectar};
use crate::textos::Texto::{self, *};
use serde::{Deserialize, Serialize};
use std::{
    env,
    path::{Path, PathBuf},
    sync::{mpsc, Arc, Mutex, MutexGuard},
};
use tauri::{App, AppHandle, Emitter, Manager, State};

pub type Compartido<'a> = State<'a, Mutex<Almacen>>;

/// La de la Microsoft Store.
pub const TIENDA: bool = cfg!(feature = "tienda");
/// La carpeta de la descargada de la web. No sale de la configuración: la de la tienda tiene otro identificador.
const LA_DE_LA_WEB: &str = "io.github.gecasas.lumbre";

/// Lo real, el desarrollo y la medición no comparten carpeta.
const VARIANTE: &str = if cfg!(feature = "medir") {
    ".medicion"
} else if cfg!(debug_assertions) {
    ".desarrollo"
} else if cfg!(all(feature = "tienda", not(windows))) {
    // La de la tienda solo existe en Windows: en Linux se compila para probarla.
    ".prueba"
} else {
    ""
};

/// Con `LUMBRE_DATOS` se usa otra carpeta: así se prueba la app final sin acercarse a los datos de verdad.
fn elegir_carpeta(datos: &Path, identificador: &str, forzada: Option<PathBuf>) -> PathBuf {
    forzada.unwrap_or_else(|| datos.join(format!("{identificador}{VARIANTE}")))
}

pub fn preparar(app: &App) -> tauri::Result<()> {
    let forzada = env::var_os("LUMBRE_DATOS").map(PathBuf::from);
    // La local: en Windows, la otra puede viajar a los demás ordenadores de una empresa. En Linux son la misma.
    let datos = app.path().local_data_dir()?;
    let carpeta = if TIENDA {
        // Windows borra lo que un paquete guarda en AppData al desinstalarlo. Aquí, no.
        elegir_carpeta(&app.path().home_dir()?, "Lumbre", forzada)
    } else {
        elegir_carpeta(&datos, &app.config().identifier, forzada)
    };
    let vieja = match es_la_real() {
        true => Some(datos.join(LA_DE_LA_WEB)),
        false => env::var_os("LUMBRE_VIEJA").map(PathBuf::from),
    };
    let vieja = vieja.filter(|_| TIENDA);
    let mut almacen = Almacen::abrir(&carpeta, vieja, &version(app.handle()), TIENDA);
    let falta_permiso = almacen.falta_permiso();
    let (timbre, llamadas) = mpsc::channel();
    // Otra ventana no puede llevar las copias a la vez que la que manda.
    if almacen.cerrojo.is_some() || falta_permiso {
        almacen.timbre = Some(timbre);
    }
    app.manage(Mutex::new(almacen));
    app.manage(Google::nuevo(
        &carpeta,
        es_la_real(),
        TIENDA,
        env::var("LUMBRE_GOOGLE").ok(),
    ));
    let segunda = Arc::new(Segunda::abrir(&carpeta, TIENDA));
    app.manage(segunda.clone());
    let aviso = app.handle().clone();
    std::thread::spawn(move || {
        // El primer aviso llega al aceptar.
        if falta_permiso && llamadas.recv().is_err() {
            return;
        }
        segunda::vigilar(&segunda, &llamadas, || {
            let _ = aviso.emit("copias", ());
        })
    });
    Ok(())
}

fn version(app: &AppHandle) -> String {
    app.package_info().version.to_string()
}

/// La app de diario con sus datos de siempre. Con otra carpeta es una prueba.
fn es_la_real() -> bool {
    VARIANTE.is_empty() && env::var_os("LUMBRE_DATOS").is_none()
}

pub fn tomar(almacen: &Mutex<Almacen>) -> Res<MutexGuard<'_, Almacen>> {
    almacen.lock().or_else(|_| fallo(MalEstado))
}

/// Todo lo que se enseña, de una vez.
#[derive(Serialize)]
pub struct Contenido {
    habitos: Vec<Habito>,
    pausas: Vec<Pausa>,
    #[serde(flatten)]
    hoy: Hoy,
    eventos: Vec<Evento>,
    vacaciones: Vec<Vacaciones>,
    #[serde(flatten)]
    dinero: Dinero,
    objetivos: Vec<Objetivo>,
    listas: Vec<Lista>,
    elementos: Vec<Elemento>,
    /// Los de Google. Sus eventos no están en la base: se piden aparte.
    calendarios: Vec<Calendario>,
    ocultos: Vec<Oculto>,
}

#[derive(Serialize)]
#[serde(
    tag = "clase",
    rename_all = "snake_case",
    rename_all_fields = "camelCase"
)]
pub enum Apertura {
    Lista {
        #[serde(flatten)]
        contenido: Box<Contenido>,
        aviso_copia: Option<Texto>,
    },
    /// Solo en la de la tienda, antes de guardar nada.
    SinPermiso {
        /// Al aceptar se copiarán los datos de la de la web.
        trae: bool,
    },
    Problema {
        #[serde(flatten)]
        problema: Problema,
        copias: Vec<Copia>,
    },
}

// `async` las saca del hilo de la ventana: el disco no puede frenar el paisaje.

#[tauri::command(async)]
pub fn cargar(almacen: Compartido) -> Res<Apertura> {
    let almacen = tomar(&almacen)?;
    if almacen.falta_permiso() {
        return Ok(Apertura::SinPermiso {
            trae: almacen.hay_que_traer(),
        });
    }
    Ok(match &almacen.conexion {
        Ok(base) => {
            let (habitos, pausas) = habitos::leer(base)?;
            Apertura::Lista {
                contenido: Box::new(Contenido {
                    habitos,
                    pausas,
                    hoy: hoy::leer(base)?,
                    eventos: calendario::leer(base)?,
                    vacaciones: calendario::leer_vacaciones(base)?,
                    dinero: dinero::leer(base)?,
                    objetivos: objetivos::leer(base)?,
                    listas: listas::leer(base)?,
                    elementos: listas::leer_elementos(base)?,
                    calendarios: google::leer(base)?,
                    ocultos: google::leer_ocultos(base)?,
                }),
                aviso_copia: almacen.aviso_copia.clone(),
            }
        }
        Err(problema) => Apertura::Problema {
            problema: problema.clone(),
            copias: almacen.listar_copias().unwrap_or_default(),
        },
    })
}

/// Lo que solo cuenta la versión de la tienda.
#[derive(Serialize)]
pub struct Tienda {
    /// Dónde están los datos.
    ruta: String,
    permiso: Option<Permiso>,
    mudanza: Option<Mudada>,
}

/// Lo que hay que decir una vez, después de traer los datos de la otra.
#[derive(Serialize)]
pub struct Mudada {
    segunda: Option<String>,
    /// Los nombres de los que no tienen aquí su enlace.
    calendarios: Vec<String>,
}

#[tauri::command]
pub async fn de_la_tienda(app: AppHandle) -> Res<Option<Tienda>> {
    if !TIENDA {
        return Ok(None);
    }
    aparte(app, |app, _| {
        let almacen = app.state::<Mutex<Almacen>>();
        let carpeta = tomar(&almacen)?.carpeta.clone();
        let mudanza = match mudanza::nota(&carpeta) {
            Some(nota) => Some(Mudada {
                segunda: nota.segunda,
                calendarios: app.state::<Google>().sin_enlace(&almacen)?,
            }),
            None => None,
        };
        Ok(Some(Tienda {
            ruta: carpeta.display().to_string(),
            permiso: permiso::leer(&carpeta),
            mudanza,
        }))
    })
    .await
}

#[tauri::command(async)]
pub fn mudanza_vista(almacen: Compartido) -> Res<()> {
    mudanza::nota_vista(&tomar(&almacen)?.carpeta)
}

/// Deja que Lumbre guarde datos en este ordenador, y los abre.
#[tauri::command(async)]
pub fn aceptar(app: AppHandle, almacen: Compartido) -> Res<()> {
    tomar(&almacen)?.aceptar(&version(&app))
}

/// Quien no acepta. No queda nada que guardar ni que soltar.
#[tauri::command]
pub fn salir(app: AppHandle) {
    app.exit(0);
}

/// Después de cerrar la otra Lumbre.
#[tauri::command(async)]
pub fn reintentar(app: AppHandle, almacen: Compartido) -> Res<()> {
    tomar(&almacen)?.reintentar(&version(&app));
    Ok(())
}

/// La carpeta de los datos, en el explorador de archivos.
#[tauri::command(async)]
pub fn abrir_carpeta(almacen: Compartido) -> Res<()> {
    let carpeta = tomar(&almacen)?.carpeta.clone();
    crate::en_el_explorador(&carpeta)
}

#[tauri::command(async)]
pub fn crear_habito(almacen: Compartido, nuevo: Nuevo) -> Res<i64> {
    tomar(&almacen)?.escribir(|tx| habitos::crear(tx, &nuevo))
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Varios {
    pub habitos: Vec<Nuevo>,
    pub tarjetas: Vec<DatosTarjeta>,
}

/// Lo de la plantilla: entra todo o nada, también la respuesta a la bienvenida.
pub fn guardar_varios(
    almacen: &mut Almacen,
    varios: &Varios,
    ajuste: Option<&(String, String)>,
) -> Res<()> {
    almacen.escribir(|tx| {
        for nuevo in &varios.habitos {
            habitos::crear(tx, nuevo)?;
        }
        for datos in &varios.tarjetas {
            hoy::crear_tarjeta(tx, datos)?;
        }
        match ajuste {
            Some((clave, valor)) => hoy::ajustar(tx, clave, Some(valor)),
            None => Ok(()),
        }
    })
}

#[tauri::command(async)]
pub fn crear_varios(
    almacen: Compartido,
    varios: Varios,
    ajuste: Option<(String, String)>,
) -> Res<()> {
    guardar_varios(&mut *tomar(&almacen)?, &varios, ajuste.as_ref())
}

#[tauri::command(async)]
pub fn editar_habito(almacen: Compartido, id: i64, cambios: Cambios) -> Res<()> {
    tomar(&almacen)?.escribir(|tx| habitos::editar(tx, id, &cambios))
}

#[tauri::command(async)]
pub fn borrar_habito(almacen: Compartido, id: i64) -> Res<()> {
    tomar(&almacen)?.escribir(|tx| habitos::borrar(tx, id))
}

#[tauri::command(async)]
pub fn marcar(almacen: Compartido, id: i64, fecha: String, valor: i64) -> Res<()> {
    tomar(&almacen)?.escribir(|tx| habitos::marcar(tx, id, &fecha, valor))
}

#[tauri::command(async)]
pub fn no_hecho(almacen: Compartido, id: i64, fecha: String) -> Res<()> {
    tomar(&almacen)?.escribir(|tx| habitos::no_hecho(tx, id, &fecha))
}

#[tauri::command(async)]
pub fn cambiar_pausas(almacen: Compartido, cambio: CambioPausas) -> Res<()> {
    tomar(&almacen)?.escribir(|tx| habitos::cambiar_pausas(tx, &cambio))
}

#[tauri::command(async)]
pub fn crear_tarjeta(almacen: Compartido, datos: DatosTarjeta) -> Res<i64> {
    tomar(&almacen)?.escribir(|tx| hoy::crear_tarjeta(tx, &datos))
}

#[tauri::command(async)]
pub fn editar_tarjeta(almacen: Compartido, id: i64, datos: DatosTarjeta) -> Res<()> {
    tomar(&almacen)?.escribir(|tx| hoy::editar_tarjeta(tx, id, &datos))
}

#[tauri::command(async)]
pub fn borrar_tarjeta(almacen: Compartido, id: i64) -> Res<()> {
    tomar(&almacen)?.escribir(|tx| hoy::borrar_tarjeta(tx, id))
}

#[tauri::command(async)]
pub fn apuntar(almacen: Compartido, id: i64, fecha: String, valor: Option<i64>) -> Res<()> {
    tomar(&almacen)?.escribir(|tx| hoy::apuntar(tx, id, &fecha, valor))
}

#[tauri::command(async)]
pub fn ordenar_tarjetas(almacen: Compartido, orden: Vec<EnTarjetas>) -> Res<()> {
    tomar(&almacen)?.escribir(|tx| hoy::ordenar_tarjetas(tx, &orden))
}

#[tauri::command(async)]
pub fn guardar_animo(almacen: Compartido, animo: Animo) -> Res<()> {
    tomar(&almacen)?.escribir(|tx| hoy::guardar_animo(tx, &animo))
}

#[tauri::command(async)]
pub fn guardar_pendientes(
    almacen: Compartido,
    lista: Vec<Pendiente>,
    eventos: Vec<Evento>,
) -> Res<()> {
    tomar(&almacen)?.escribir(|tx| {
        hoy::guardar_pendientes(tx, &lista)?;
        eventos
            .iter()
            .try_for_each(|e| calendario::guardar(tx, e).map(|_| ()))
    })
}

#[tauri::command(async)]
pub fn borrar_pendiente(almacen: Compartido, id: i64) -> Res<()> {
    tomar(&almacen)?.escribir(|tx| hoy::borrar_pendiente(tx, id))
}

#[tauri::command(async)]
pub fn ajustar(almacen: Compartido, clave: String, valor: Option<String>) -> Res<()> {
    tomar(&almacen)?.escribir(|tx| hoy::ajustar(tx, &clave, valor.as_deref()))
}

#[tauri::command(async)]
pub fn guardar_evento(almacen: Compartido, evento: Evento) -> Res<i64> {
    tomar(&almacen)?.escribir(|tx| calendario::guardar(tx, &evento))
}

#[tauri::command(async)]
pub fn borrar_evento(almacen: Compartido, id: i64) -> Res<()> {
    tomar(&almacen)?.escribir(|tx| calendario::borrar(tx, id))
}

#[tauri::command(async)]
pub fn guardar_vacaciones(almacen: Compartido, vacaciones: Vacaciones) -> Res<i64> {
    tomar(&almacen)?.escribir(|tx| calendario::guardar_vacaciones(tx, &vacaciones))
}

#[tauri::command(async)]
pub fn borrar_vacaciones(almacen: Compartido, id: i64) -> Res<()> {
    tomar(&almacen)?.escribir(|tx| calendario::borrar_vacaciones(tx, id))
}

#[tauri::command(async)]
pub fn pasar_a_calendario(almacen: Compartido, pendiente: i64, evento: Evento) -> Res<i64> {
    tomar(&almacen)?.escribir(|tx| calendario::desde_pendiente(tx, pendiente, &evento))
}

#[tauri::command(async)]
pub fn volver_a_pendiente(almacen: Compartido, evento: i64, pendiente: Pendiente) -> Res<()> {
    tomar(&almacen)?.escribir(|tx| calendario::volver_a_pendiente(tx, evento, pendiente))
}

#[tauri::command(async)]
pub fn guardar_movimiento(almacen: Compartido, movimiento: Movimiento) -> Res<i64> {
    tomar(&almacen)?.escribir(|tx| dinero::guardar_movimiento(tx, &movimiento))
}

#[tauri::command(async)]
pub fn borrar_movimiento(almacen: Compartido, id: i64) -> Res<()> {
    tomar(&almacen)?.escribir(|tx| dinero::borrar_movimiento(tx, id))
}

#[tauri::command(async)]
pub fn guardar_categoria(almacen: Compartido, categoria: Categoria) -> Res<i64> {
    tomar(&almacen)?.escribir(|tx| dinero::guardar_categoria(tx, &categoria))
}

#[tauri::command(async)]
pub fn borrar_categoria(almacen: Compartido, id: i64) -> Res<()> {
    tomar(&almacen)?.escribir(|tx| dinero::borrar_categoria(tx, id))
}

#[tauri::command(async)]
pub fn poner_limite(almacen: Compartido, limite: Limite) -> Res<()> {
    tomar(&almacen)?.escribir(|tx| dinero::poner_limite(tx, &limite))
}

#[tauri::command(async)]
pub fn guardar_objetivo(almacen: Compartido, objetivo: Objetivo) -> Res<i64> {
    tomar(&almacen)?.escribir(|tx| objetivos::guardar(tx, &objetivo))
}

#[tauri::command(async)]
pub fn borrar_objetivo(almacen: Compartido, id: i64) -> Res<()> {
    tomar(&almacen)?.escribir(|tx| objetivos::borrar(tx, id))
}

#[tauri::command(async)]
pub fn ordenar_objetivos(almacen: Compartido, orden: Vec<i64>) -> Res<()> {
    tomar(&almacen)?.escribir(|tx| objetivos::ordenar(tx, &orden))
}

#[tauri::command(async)]
pub fn marcar_paso(almacen: Compartido, id: i64, hecho: Option<String>) -> Res<()> {
    tomar(&almacen)?.escribir(|tx| objetivos::marcar_paso(tx, id, hecho.as_deref()))
}

#[tauri::command(async)]
pub fn guardar_lista(almacen: Compartido, lista: Lista) -> Res<i64> {
    tomar(&almacen)?.escribir(|tx| listas::guardar(tx, &lista))
}

#[tauri::command(async)]
pub fn borrar_lista(almacen: Compartido, id: i64) -> Res<()> {
    tomar(&almacen)?.escribir(|tx| listas::borrar(tx, id))
}

#[tauri::command(async)]
pub fn ordenar_listas(almacen: Compartido, orden: Vec<i64>) -> Res<()> {
    tomar(&almacen)?.escribir(|tx| listas::ordenar(tx, &orden))
}

#[tauri::command(async)]
pub fn duplicar_lista(
    almacen: Compartido,
    id: i64,
    nombre: String,
    creada: String,
    con_elementos: bool,
) -> Res<i64> {
    tomar(&almacen)?.escribir(|tx| listas::duplicar(tx, id, &nombre, &creada, con_elementos))
}

#[tauri::command(async)]
pub fn guardar_elementos(almacen: Compartido, elementos: Vec<Elemento>) -> Res<Vec<i64>> {
    tomar(&almacen)?.escribir(|tx| listas::guardar_elementos(tx, &elementos))
}

#[tauri::command(async)]
pub fn borrar_elementos(almacen: Compartido, ids: Vec<i64>) -> Res<()> {
    tomar(&almacen)?.escribir(|tx| listas::borrar_elementos(tx, &ids))
}

#[tauri::command(async)]
pub fn ordenar_elementos(almacen: Compartido, orden: Vec<i64>) -> Res<()> {
    tomar(&almacen)?.escribir(|tx| listas::ordenar_elementos(tx, &orden))
}

#[tauri::command(async)]
pub fn reponer(almacen: Compartido, lista: Option<Lista>, elementos: Vec<Elemento>) -> Res<()> {
    tomar(&almacen)?.escribir(|tx| listas::reponer(tx, lista.as_ref(), &elementos))
}

/// En un hilo aparte: la segunda carpeta puede ser un USB lento o una de red.
async fn aparte<T: Send + 'static>(
    app: AppHandle,
    hacer: impl FnOnce(&AppHandle, &Segunda) -> Res<T> + Send + 'static,
) -> Res<T> {
    tauri::async_runtime::spawn_blocking(move || {
        let segunda = app.state::<Arc<Segunda>>().inner().clone();
        hacer(&app, &segunda)
    })
    .await
    .unwrap_or_else(|_| fallo(FalloAlCopiar))
}

#[derive(Serialize)]
pub struct EstadoCopias {
    ruta: String,
    ultima: Option<String>,
    cuantas: usize,
    segunda: segunda::Estado,
}

fn estado(app: &AppHandle, segunda: &Segunda) -> Res<EstadoCopias> {
    let almacen = app.state::<Mutex<Almacen>>();
    let almacen = tomar(&almacen)?;
    let copias = almacen.listar_copias()?;
    Ok(EstadoCopias {
        ruta: almacen.copias().display().to_string(),
        ultima: copias.first().map(|c| c.fecha.clone()),
        cuantas: copias.len(),
        segunda: segunda.estado(),
    })
}

#[tauri::command]
pub async fn estado_copias(app: AppHandle) -> Res<EstadoCopias> {
    aparte(app, estado).await
}

/// En las dos carpetas. Si la segunda no puede, lo dice su estado: la principal ya está hecha.
#[tauri::command]
pub async fn copiar_ahora(app: AppHandle) -> Res<EstadoCopias> {
    aparte(app, |app, segunda| {
        tomar(&app.state::<Mutex<Almacen>>())?.copia_a_mano()?;
        segunda.poner_al_dia();
        estado(app, segunda)
    })
    .await
}

/// Abre la ventana del sistema y dice qué carpeta se ha elegido, si vale. Todavía no cambia nada.
#[tauri::command]
pub async fn elegir_segunda(app: AppHandle) -> Res<Option<String>> {
    aparte(app, |app, segunda| match crate::carpeta::elegir(app)? {
        Some(ruta) => segunda.revisar(&ruta).map(Some),
        None => Ok(None),
    })
    .await
}

/// Sin ruta, deja de usarse.
#[tauri::command]
pub async fn usar_segunda(app: AppHandle, ruta: Option<String>) -> Res<EstadoCopias> {
    aparte(app, |app, segunda| {
        match ruta {
            Some(ruta) => {
                segunda.usar(Path::new(&ruta))?;
                segunda.poner_al_dia();
            }
            None => segunda.dejar()?,
        }
        estado(app, segunda)
    })
    .await
}

#[tauri::command(async)]
pub fn listar_copias(almacen: Compartido) -> Res<Vec<Copia>> {
    tomar(&almacen)?.listar_copias()
}

#[tauri::command]
pub async fn listar_segunda(app: AppHandle) -> Res<Vec<Copia>> {
    aparte(app, |_, segunda| segunda.listar()).await
}

/// Los de Google que desaparezcan con el cambio no dejan su enlace en el llavero.
async fn sustituir(
    app: AppHandle,
    cambio: impl FnOnce(&mut Almacen, &Segunda) -> Res<()> + Send + 'static,
) -> Res<()> {
    aparte(app, |app, segunda| {
        app.state::<Google>()
            .tras_sustituir(&app.state::<Mutex<Almacen>>(), |a| cambio(a, segunda))
    })
    .await
}

/// De dónde saldrían los datos nuevos.
#[derive(Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Origen {
    Copia { nombre: String, segunda: bool },
    Archivo(String),
}

/// Los calendarios de Google que habría que volver a conectar después. Falla si esos datos no sirven. No cambia nada.
#[tauri::command]
pub async fn por_reconectar(app: AppHandle, origen: Origen) -> Res<PorReconectar> {
    aparte(app, |app, otra| {
        let almacen = app.state::<Mutex<Almacen>>();
        let nueva = match origen {
            Origen::Copia {
                nombre,
                segunda: true,
            } => {
                let bytes = otra.leer(&nombre)?;
                tomar(&almacen)?.leer_bytes(&bytes)?
            }
            Origen::Copia { nombre, .. } => tomar(&almacen)?.leer_copia(&nombre)?,
            Origen::Archivo(texto) => tomar(&almacen)?.leer_archivo(&texto)?,
        };
        app.state::<Google>().por_reconectar(&almacen, &nueva)
    })
    .await
}

#[tauri::command]
pub async fn restaurar_copia(app: AppHandle, nombre: String, segunda: bool) -> Res<()> {
    sustituir(app, move |almacen, otra| match segunda {
        true => almacen.restaurar_bytes(&otra.leer(&nombre)?),
        false => almacen.restaurar(&nombre),
    })
    .await
}

#[tauri::command]
pub async fn importar(app: AppHandle, texto: String) -> Res<()> {
    sustituir(app, move |almacen, _| almacen.importar(&texto)).await
}

#[tauri::command]
pub async fn empezar_de_cero(app: AppHandle) -> Res<()> {
    sustituir(app, |almacen, _| almacen.empezar_de_cero()).await
}

/// Solo la app real, con sus datos de siempre, escribe en Documentos.
fn carpeta_para_exportar(app: &tauri::AppHandle, almacen: &Almacen) -> PathBuf {
    match app.path().document_dir() {
        Ok(documentos) if es_la_real() => documentos.join("Lumbre"),
        _ => almacen.carpeta.join("exportaciones"),
    }
}

/// Devuelve la ruta del archivo.
#[tauri::command(async)]
pub fn exportar(app: tauri::AppHandle, almacen: Compartido) -> Res<String> {
    let almacen = tomar(&almacen)?;
    let carpeta = carpeta_para_exportar(&app, &almacen);
    Ok(almacen.exportar(&carpeta)?.display().to_string())
}

/// Devuelve la ruta del archivo.
#[tauri::command(async)]
pub fn exportar_csv(
    app: tauri::AppHandle,
    almacen: Compartido,
    lista: String,
    texto: String,
) -> Res<String> {
    let almacen = tomar(&almacen)?;
    let carpeta = carpeta_para_exportar(&app, &almacen);
    Ok(almacen
        .exportar_csv(&carpeta, &lista, &texto)?
        .display()
        .to_string())
}

#[cfg(test)]
mod pruebas {
    use super::*;

    #[test]
    fn los_datos_de_verdad_van_aparte() {
        let en = |forzada| elegir_carpeta(Path::new("/d"), "app", forzada);
        // Los tests se compilan como desarrollo, o como medición con esa opción: nunca como la real.
        assert_ne!(en(None), Path::new("/d/app"));
        assert_eq!(en(Some("/otra".into())), Path::new("/otra"));
    }
}
