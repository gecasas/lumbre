//! Google Calendar, solo para mirar. Cada cosa vive en un sitio y en ninguno más:
//!
//! - el enlace secreto, en el llavero del sistema;
//! - los eventos descargados, en `google/`, dentro de la carpeta de los datos: ni en la base, ni en las copias, ni en
//!   lo exportado;
//! - qué calendarios hay y qué se ha ocultado, en la base (`datos/google.rs`).
//!
//! La base nunca se retiene mientras se espera a la red o al llavero: guardar algo no espera por Google.

mod enlace;
mod llavero;
mod red;

use crate::datos::{
    base::{asentar, carpeta_privada, fallo, Fallo, Res},
    google::{self as tabla, Calendario, Oculto},
    ordenes::{tomar, Compartido},
    Almacen,
};
use enlace::Enlace;
use llavero::{DelSistema, FalloLlavero, Llavero};
use red::FalloRed;
use rusqlite::Connection;
use serde::Serialize;
use std::{
    collections::BTreeSet,
    fs,
    path::{Path, PathBuf},
    sync::{
        atomic::{AtomicU32, Ordering},
        Mutex,
    },
    time::UNIX_EPOCH,
};
use tauri::{ipc::Response, AppHandle, Manager};

/// Por qué no se ha podido actualizar. Lo que se dice de cada uno está en `src/google/textos.ts`.
#[derive(Debug, Clone, Copy, PartialEq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum Motivo {
    Red,
    /// Google ya no acepta el enlace.
    Enlace,
    Llavero,
    /// El llavero no tiene el enlace: los datos vienen de una copia o de otro ordenador.
    SinEnlace,
    Raro,
}

impl From<FalloRed> for Motivo {
    fn from(f: FalloRed) -> Self {
        match f {
            FalloRed::Red => Motivo::Red,
            FalloRed::NoVale => Motivo::Enlace,
            FalloRed::Raro => Motivo::Raro,
        }
    }
}
impl From<FalloLlavero> for Motivo {
    fn from(f: FalloLlavero) -> Self {
        match f {
            FalloLlavero::SinLlavero => Motivo::Llavero,
            FalloLlavero::NoEsta => Motivo::SinEnlace,
        }
    }
}

const SIN_LLAVERO: &str = "No he podido usar el llavero del sistema, así que no he guardado el enlace en ningún sitio. Comprueba que el llavero está activado y abierto (en KDE, KWallet), cierra Lumbre y vuelve a intentarlo.";

fn al_conectar(m: Motivo) -> Fallo {
    Fallo(
        match m {
            Motivo::Red => "No he podido hablar con Google. Mira si tienes internet y vuelve a intentarlo. No se ha guardado nada.",
            Motivo::Enlace => "Google dice que ese enlace no existe. Puede que esté cortado o que se haya restablecido: vuelve a copiarlo entero.",
            Motivo::Raro => "Google ha contestado algo que no es un calendario. Espera un momento y vuelve a intentarlo. No se ha guardado nada.",
            Motivo::Llavero | Motivo::SinEnlace => SIN_LLAVERO,
        }
        .into(),
    )
}

/// Los que se quedarían sin enlace al cambiar los datos por otros.
#[derive(Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PorReconectar {
    nombres: Vec<String>,
    /// Con la base dañada se sabe que están, pero no cómo se llaman.
    sin_nombre: usize,
}

pub struct Google {
    carpeta: PathBuf,
    llavero: Box<dyn Llavero>,
    /// Un servidor de este ordenador que hace de Google. Solo con la app de prueba.
    de_prueba: Option<String>,
}

impl Google {
    /// `real` es la app de diario con sus datos. Cualquier otra usa entradas distintas del llavero.
    pub fn nuevo(datos: &Path, real: bool, servidor: Option<String>) -> Self {
        let servicio = if real {
            "Lumbre - Google Calendar"
        } else {
            "Lumbre de prueba - Google Calendar"
        };
        Self::con(
            datos,
            Box::new(DelSistema {
                servicio: servicio.into(),
            }),
            servidor.filter(|s| !real && enlace::es_de_prueba(s)),
        )
    }

    fn con(datos: &Path, llavero: Box<dyn Llavero>, de_prueba: Option<String>) -> Self {
        let carpeta = datos.join("google");
        // Lo que dejara a medias un apagón.
        for resto in archivos(&carpeta).filter(|a| a.extension().is_some_and(|e| e == "tmp")) {
            let _ = fs::remove_file(resto);
        }
        Google {
            carpeta,
            llavero,
            de_prueba,
        }
    }

    fn archivo(&self, clave: &str) -> PathBuf {
        self.carpeta.join(format!("{clave}.ics"))
    }

    /// Milisegundos desde 1970. Es la fecha del propio archivo: no hay otra que se pueda desajustar.
    fn actualizado(&self, clave: &str) -> Option<u64> {
        let cuando = fs::metadata(self.archivo(clave)).ok()?.modified().ok()?;
        Some(cuando.duration_since(UNIX_EPOCH).ok()?.as_millis() as u64)
    }

    fn descargar(&self, enlace: &Enlace) -> Result<Vec<u8>, FalloRed> {
        red::descargar(&enlace.direccion(self.de_prueba.as_deref()))
    }

    /// Sustituye lo descargado de golpe: o está lo nuevo entero o sigue lo anterior.
    fn anotar(&self, clave: &str, cuerpo: &[u8]) -> Res<()> {
        static N: AtomicU32 = AtomicU32::new(0);
        carpeta_privada(&self.carpeta)?;
        let provisional = self
            .carpeta
            .join(format!("{clave}.{}.tmp", N.fetch_add(1, Ordering::Relaxed)));
        fs::write(&provisional, cuerpo)?;
        asentar(&provisional, &self.archivo(clave))
    }

    fn revisar(&self, texto: &str) -> Res<Enlace> {
        match Enlace::leer(texto) {
            Some(enlace) => Ok(enlace),
            None => fallo("Ese no es el enlace secreto de Google Calendar."),
        }
    }

    /// El que ya tenga ese mismo enlace, si no es `salvo`.
    fn repetido(&self, calendarios: &[Calendario], enlace: &Enlace, salvo: Option<i64>) -> Res<()> {
        let otro = calendarios
            .iter()
            .filter(|c| Some(c.id) != salvo)
            .find(|c| self.llavero.leer(&c.clave).as_ref() == Ok(enlace));
        match otro {
            Some(c) => fallo(format!("Ese calendario ya lo tienes: es «{}».", c.nombre)),
            None => Ok(()),
        }
    }

    /// Primero se comprueba que el enlace sirve, luego se guarda en el llavero y al final se apunta el calendario. Si
    /// algo falla, no queda nada.
    fn conectar(
        &self,
        almacen: &Mutex<Almacen>,
        texto: &str,
        nombre: &str,
        color: &str,
    ) -> Res<i64> {
        let enlace = self.revisar(texto)?;
        self.repetido(&calendarios(almacen)?, &enlace, None)?;
        let cuerpo = self.descargar(&enlace).map_err(|f| al_conectar(f.into()))?;
        let clave = Almacen::clave_al_azar()?;
        self.llavero
            .guardar(&clave, &enlace)
            .map_err(|f| al_conectar(f.into()))?;
        let hecho = tomar(almacen)?.escribir(|tx| tabla::crear(tx, &clave, nombre, color));
        match &hecho {
            // Si no se puede escribir ahora, se bajará en la próxima actualización.
            Ok(_) => drop(self.anotar(&clave, &cuerpo)),
            Err(_) => drop(self.llavero.borrar(&clave)),
        }
        hecho
    }

    fn cambiar_enlace(&self, almacen: &Mutex<Almacen>, id: i64, texto: &str) -> Res<()> {
        let enlace = self.revisar(texto)?;
        let todos = calendarios(almacen)?;
        self.repetido(&todos, &enlace, Some(id))?;
        let clave = clave_de(almacen, id)?;
        let cuerpo = self.descargar(&enlace).map_err(|f| al_conectar(f.into()))?;
        self.llavero
            .guardar(&clave, &enlace)
            .map_err(|f| al_conectar(f.into()))?;
        self.anotar(&clave, &cuerpo)
    }

    fn actualizar(&self, almacen: &Mutex<Almacen>, id: i64) -> Result<u64, Motivo> {
        let clave = clave_de(almacen, id).map_err(|_| Motivo::SinEnlace)?;
        let enlace = self.llavero.leer(&clave)?;
        let cuerpo = self.descargar(&enlace)?;
        // Mientras llegaba se ha podido quitar el calendario: lo suyo ya no se guarda.
        let almacen = tomar(almacen).map_err(|_| Motivo::Raro)?;
        let sigue = almacen
            .base()
            .and_then(|b| tabla::clave_de(b, id))
            .is_ok_and(|c| c == clave);
        if !sigue {
            return Err(Motivo::SinEnlace);
        }
        self.anotar(&clave, &cuerpo).map_err(|_| Motivo::Raro)?;
        self.actualizado(&clave).ok_or(Motivo::Raro)
    }

    /// Con `aunque_quede`, también si el llavero no deja borrar el enlace: sin él, un llavero que ya no existe impediría
    /// quitar el calendario para siempre.
    fn quitar(&self, almacen: &Mutex<Almacen>, id: i64, aunque_quede: bool) -> Res<()> {
        let clave = clave_de(almacen, id)?;
        if self.llavero.borrar(&clave).is_err() && !aunque_quede {
            return fallo("No he podido borrar el enlace del llavero, así que no he quitado nada. Abre el llavero y vuelve a intentarlo.");
        }
        tomar(almacen)?.escribir(|tx| tabla::borrar(tx, id))?;
        self.olvidar(&clave)
    }

    fn olvidar(&self, clave: &str) -> Res<()> {
        match fs::remove_file(self.archivo(clave)) {
            Err(e) if e.kind() != std::io::ErrorKind::NotFound => Err(e.into()),
            _ => Ok(()),
        }
    }

    /// Las de los calendarios que hay y las de los que se descargaron alguna vez.
    fn conocidas(&self, almacen: &Mutex<Almacen>) -> BTreeSet<String> {
        let descargadas = archivos(&self.carpeta)
            .filter_map(|a| Some(a.file_stem()?.to_str()?.to_string()))
            .filter(|n| n.len() == 32);
        let apuntadas = calendarios(almacen).unwrap_or_default();
        descargadas
            .chain(apuntadas.into_iter().map(|c| c.clave))
            .collect()
    }

    /// Lo que hará `tras_sustituir`, dicho antes. Pierden su enlace los que no están en los datos nuevos; y los que solo
    /// están en ellos vuelven sin él. No hace falta abrir el llavero.
    pub fn por_reconectar(
        &self,
        almacen: &Mutex<Almacen>,
        nueva: &Connection,
    ) -> Res<PorReconectar> {
        let conocidas = self.conocidas(almacen);
        let vienen = tabla::leer(nueva)?;
        let siguen = |clave: &str| vienen.iter().any(|c| c.clave == clave);
        let hay = calendarios(almacen);
        let sin_nombre = match hay {
            Ok(_) => 0,
            Err(_) => conocidas.iter().filter(|c| !siguen(c)).count(),
        };
        let se_van = hay.unwrap_or_default();
        let se_van = se_van.iter().filter(|c| !siguen(&c.clave));
        let vuelven = vienen.iter().filter(|c| !conocidas.contains(&c.clave));
        let mut nombres: Vec<String> = vec![];
        for c in se_van.chain(vuelven) {
            // Quitado y vuelto a conectar: es el mismo, y se conecta una vez.
            if !nombres.contains(&c.nombre) {
                nombres.push(c.nombre.clone());
            }
        }
        Ok(PorReconectar {
            nombres,
            sin_nombre,
        })
    }

    /// Tras restaurar o importar, un calendario que ya no está no deja su enlace olvidado en el llavero.
    pub fn tras_sustituir<T>(
        &self,
        almacen: &Mutex<Almacen>,
        cambio: impl FnOnce(&mut Almacen) -> Res<T>,
    ) -> Res<T> {
        let antes = self.conocidas(almacen);
        let hecho = cambio(&mut *tomar(almacen)?)?;
        let ahora: BTreeSet<String> = calendarios(almacen)?.into_iter().map(|c| c.clave).collect();
        for clave in antes.difference(&ahora) {
            let _ = self.llavero.borrar(clave);
            let _ = self.olvidar(clave);
        }
        Ok(hecho)
    }
}

fn archivos(carpeta: &Path) -> impl Iterator<Item = PathBuf> {
    fs::read_dir(carpeta)
        .into_iter()
        .flatten()
        .filter_map(|e| Some(e.ok()?.path()))
}

fn calendarios(almacen: &Mutex<Almacen>) -> Res<Vec<Calendario>> {
    tabla::leer(tomar(almacen)?.base()?)
}

fn clave_de(almacen: &Mutex<Almacen>, id: i64) -> Res<String> {
    tabla::clave_de(tomar(almacen)?.base()?, id)
}

// --- Lo que la interfaz puede pedir

/// En un hilo aparte: la red y el llavero pueden tardar, y el llavero puede estar esperando a que alguien lo abra.
async fn aparte<T: Send + 'static>(
    app: AppHandle,
    hacer: impl FnOnce(&Google, &Mutex<Almacen>) -> T + Send + 'static,
) -> Res<T> {
    tauri::async_runtime::spawn_blocking(move || {
        hacer(&app.state::<Google>(), &app.state::<Mutex<Almacen>>())
    })
    .await
    .or_else(|_| fallo("Algo ha fallado al hablar con Google."))
}

#[tauri::command]
pub async fn conectar_google(
    app: AppHandle,
    enlace: String,
    nombre: String,
    color: String,
) -> Res<i64> {
    aparte(app, move |g, a| g.conectar(a, &enlace, &nombre, &color)).await?
}

#[tauri::command]
pub async fn cambiar_enlace_google(app: AppHandle, id: i64, enlace: String) -> Res<()> {
    aparte(app, move |g, a| g.cambiar_enlace(a, id, &enlace)).await?
}

#[tauri::command]
pub async fn quitar_google(app: AppHandle, id: i64, aunque_quede: bool) -> Res<()> {
    aparte(app, move |g, a| g.quitar(a, id, aunque_quede)).await?
}

#[derive(Serialize)]
#[serde(rename_all = "snake_case")]
pub enum Actualizado {
    Actualizado(u64),
    Fallo(Motivo),
}

#[tauri::command]
pub async fn actualizar_google(app: AppHandle, id: i64) -> Res<Actualizado> {
    let hecho = aparte(app, move |g, a| g.actualizar(a, id)).await?;
    Ok(hecho.map_or_else(Actualizado::Fallo, Actualizado::Actualizado))
}

/// Lo último descargado, tal como llegó. Vacío si todavía no hay nada.
#[tauri::command]
pub async fn leer_google(app: AppHandle, id: i64) -> Res<Response> {
    aparte(app, move |g, a| {
        let clave = clave_de(a, id)?;
        Ok(Response::new(
            fs::read(g.archivo(&clave)).unwrap_or_default(),
        ))
    })
    .await?
}

/// Cuándo se descargó cada uno.
#[tauri::command]
pub async fn estado_google(app: AppHandle) -> Res<Vec<(i64, Option<u64>)>> {
    aparte(app, |g, a| {
        let todos = calendarios(a)?;
        Ok(todos
            .iter()
            .map(|c| (c.id, g.actualizado(&c.clave)))
            .collect())
    })
    .await?
}

#[tauri::command(async)]
pub fn editar_google(almacen: Compartido, calendario: Calendario) -> Res<()> {
    tomar(&almacen)?.escribir(|tx| tabla::editar(tx, &calendario))
}

#[tauri::command(async)]
pub fn ocultar_google(almacen: Compartido, oculto: Oculto) -> Res<i64> {
    tomar(&almacen)?.escribir(|tx| tabla::ocultar(tx, &oculto))
}

#[tauri::command(async)]
pub fn recuperar_google(almacen: Compartido, id: i64) -> Res<()> {
    tomar(&almacen)?.escribir(|tx| tabla::recuperar(tx, id))
}

#[cfg(test)]
mod pruebas;
