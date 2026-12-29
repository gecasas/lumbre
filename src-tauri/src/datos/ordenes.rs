//! Lo que la interfaz puede pedir. Es la otra mitad de `src/datos/tauri.ts`.

use super::{
    base::{fallo, Problema, Res},
    calendario::{self, Evento, Vacaciones},
    dinero::{self, Categoria, Dinero, Limite, Movimiento},
    habitos::{self, CambioPausas, Cambios, Habito, Nuevo, Pausa},
    hoy::{self, Animo, DatosTarjeta, EnTarjetas, Hoy, Pendiente},
    listas::{self, Elemento, Lista},
    objetivos::{self, Objetivo},
    Almacen, Copia,
};
use serde::{Deserialize, Serialize};
use std::{
    env,
    path::{Path, PathBuf},
    sync::{Mutex, MutexGuard},
};
use tauri::{App, Manager, State};

type Compartido<'a> = State<'a, Mutex<Almacen>>;

/// Lo real, el desarrollo y la medición no comparten carpeta.
const VARIANTE: &str = if cfg!(feature = "medir") {
    ".medicion"
} else if cfg!(debug_assertions) {
    ".desarrollo"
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
    let carpeta = elegir_carpeta(
        &app.path().local_data_dir()?,
        &app.config().identifier,
        forzada,
    );
    app.manage(Mutex::new(Almacen::abrir(
        &carpeta,
        &app.package_info().version.to_string(),
    )));
    Ok(())
}

fn tomar<'a>(almacen: &'a Compartido) -> Res<MutexGuard<'a, Almacen>> {
    almacen
        .lock()
        .or_else(|_| fallo("La app se ha quedado en mal estado. Ciérrala y ábrela."))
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
        aviso_copia: Option<String>,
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

#[tauri::command(async)]
pub fn listar_copias(almacen: Compartido) -> Res<Vec<Copia>> {
    tomar(&almacen)?.listar_copias()
}

#[tauri::command(async)]
pub fn restaurar_copia(almacen: Compartido, nombre: String) -> Res<()> {
    tomar(&almacen)?.restaurar(&nombre)
}

#[tauri::command(async)]
pub fn importar(almacen: Compartido, texto: String) -> Res<()> {
    tomar(&almacen)?.importar(&texto)
}

#[tauri::command(async)]
pub fn empezar_de_cero(almacen: Compartido) -> Res<()> {
    tomar(&almacen)?.empezar_de_cero()
}

/// Solo la app real, con sus datos de siempre, escribe en Documentos.
fn carpeta_para_exportar(app: &tauri::AppHandle, almacen: &Almacen) -> PathBuf {
    match app.path().document_dir() {
        Ok(documentos) if VARIANTE.is_empty() && env::var_os("LUMBRE_DATOS").is_none() => {
            documentos.join("Lumbre")
        }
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
