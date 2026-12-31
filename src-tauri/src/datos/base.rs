//! El archivo de la base de datos: abrir, comprobar, migrar y copiar. No sabe nada de hábitos.

use crate::textos::Texto::{self, *};
use rusqlite::{backup::Backup, Connection, ErrorCode, OpenFlags};
use serde::{Serialize, Serializer};
use std::{
    fmt,
    fs::{self, File},
    io::{self, Read},
    path::Path,
    time::Duration,
};

/// La versión de la base de datos es el número de migraciones aplicadas.
pub const MIGRACIONES: &[&str] = &[
    include_str!("001_inicial.sql"),
    include_str!("002_no_hecho.sql"),
    include_str!("003_hoy.sql"),
    include_str!("004_calendario_dinero_objetivos.sql"),
    include_str!("005_pendientes_al_calendario.sql"),
    include_str!("006_se_te_paso.sql"),
    include_str!("007_vacaciones.sql"),
    include_str!("008_listas.sql"),
    include_str!("009_google.sql"),
];
/// «LUMB»: distingue nuestros archivos de cualquier otro SQLite.
const ID_APP: u32 = 0x4C55_4D42;

/// Un error que se le puede enseñar al usuario.
#[derive(Debug)]
pub struct Fallo(pub Texto);
pub type Res<T> = Result<T, Fallo>;

impl fmt::Display for Fallo {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        self.0.fmt(f)
    }
}
impl Serialize for Fallo {
    fn serialize<S: Serializer>(&self, s: S) -> Result<S::Ok, S::Error> {
        self.0.serialize(s)
    }
}
impl From<rusqlite::Error> for Fallo {
    fn from(e: rusqlite::Error) -> Self {
        Fallo(BaseDeDatos(e.to_string()))
    }
}
impl From<io::Error> for Fallo {
    fn from(e: io::Error) -> Self {
        Fallo(Archivo(e.to_string()))
    }
}
pub fn fallo<T>(texto: Texto) -> Res<T> {
    Err(Fallo(texto))
}

#[derive(Debug, Clone, Copy, PartialEq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum ClaseProblema {
    /// Hay copias, pero no base de datos.
    Falta,
    Danada,
    MasNueva,
    /// La tiene abierta otra ventana de Lumbre.
    EnUso,
    /// El disco o los permisos no dejan leerla. No significa que esté dañada.
    SinAcceso,
    /// Hay que traer los datos de la Lumbre de la web, y está abierta.
    OtraAbierta,
    /// No se han podido traer. Los suyos siguen donde estaban.
    SinMudar,
    /// Está sana, pero no se ha podido pasar a la versión de esta app. Sigue como estaba.
    SinActualizar,
}

/// Por qué no se puede usar la base de datos. Mientras dure, no se escribe en ella.
#[derive(Debug, Clone, Serialize)]
pub struct Problema {
    pub problema: ClaseProblema,
    pub detalle: Texto,
}
pub fn problema(problema: ClaseProblema, detalle: Texto) -> Problema {
    Problema { problema, detalle }
}
/// Con lo que diga SQLite o el sistema.
pub fn tal(e: impl fmt::Display) -> Texto {
    Tal(e.to_string())
}

/// Lee la versión de los bytes del archivo, sin que SQLite llegue a abrirlo.
pub fn leer_version(ruta: &Path, maxima: usize) -> Result<usize, Problema> {
    use ClaseProblema::*;
    let archivo = File::open(ruta).map_err(|e| problema(SinAcceso, tal(e)))?;
    version_de(archivo, maxima)
}

fn version_de(mut origen: impl Read, maxima: usize) -> Result<usize, Problema> {
    use ClaseProblema::*;
    let mut cabecera = [0; 100];
    origen
        .read_exact(&mut cabecera)
        .map_err(|e| match e.kind() {
            io::ErrorKind::UnexpectedEof => problema(Danada, ArchivoCortado),
            _ => problema(SinAcceso, tal(e)),
        })?;
    let numero = |i: usize| u32::from_be_bytes([0, 1, 2, 3].map(|n| cabecera[i + n]));
    if !cabecera.starts_with(b"SQLite format 3\0") {
        return Err(problema(Danada, NoEsBase));
    }
    if numero(68) != ID_APP {
        return Err(problema(Danada, NoEsDeLumbre));
    }
    match numero(60) as usize {
        0 => Err(problema(Danada, BaseSinVersion)),
        v if v > maxima => Err(problema(MasNueva, BaseMasNueva { suya: v, maxima })),
        v => Ok(v),
    }
}

/// Abre un archivo que ya existe y comprueba que está sano. Nunca lo crea.
pub fn abrir_existente(ruta: &Path, maxima: usize) -> Result<Connection, Problema> {
    leer_version(ruta, maxima)?;
    let clasificar = |e: rusqlite::Error| match e.sqlite_error_code() {
        Some(ErrorCode::NotADatabase | ErrorCode::DatabaseCorrupt) => {
            problema(ClaseProblema::Danada, tal(e))
        }
        _ => problema(ClaseProblema::SinAcceso, tal(e)),
    };
    let base =
        Connection::open_with_flags(ruta, OpenFlags::SQLITE_OPEN_READ_WRITE).map_err(clasificar)?;
    configurar(&base).map_err(clasificar)?;
    match revisar(&base).map_err(clasificar)? {
        None => Ok(base),
        Some(defecto) => Err(problema(ClaseProblema::Danada, defecto)),
    }
}

/// Lo mismo con una copia de otra carpeta, sin que SQLite toque ese disco: en uno de red o en un USB, sus bloqueos
/// pueden fallar. Se abre y se comprueba entera, en memoria.
pub fn abrir_bytes(bytes: &[u8], maxima: usize) -> Result<Connection, Problema> {
    version_de(bytes, maxima)?;
    let danada = |e: rusqlite::Error| problema(ClaseProblema::Danada, tal(e));
    let mut base = Connection::open_in_memory().map_err(danada)?;
    base.deserialize_read_exact("main", bytes, bytes.len(), false)
        .map_err(danada)?;
    configurar(&base).map_err(danada)?;
    match revisar(&base).map_err(danada)? {
        None => Ok(base),
        Some(defecto) => Err(problema(ClaseProblema::Danada, defecto)),
    }
}

/// Las claves foráneas se activan por conexión, no por archivo. Un cambio confirmado aguanta un apagón.
fn configurar(base: &Connection) -> rusqlite::Result<()> {
    base.busy_timeout(Duration::from_secs(3))?;
    base.pragma_update(None, "foreign_keys", true)?;
    base.pragma_update(None, "synchronous", "EXTRA")?;
    base.pragma_update(None, "trusted_schema", false)
}

fn revisar(base: &Connection) -> rusqlite::Result<Option<Texto>> {
    let estado: String = base.query_row("PRAGMA integrity_check(1)", [], |f| f.get(0))?;
    if estado != "ok" {
        return Ok(Some(Tal(estado)));
    }
    let suelta = base
        .prepare("PRAGMA foreign_key_check")?
        .query_map([], |f| f.get::<_, String>(0))?
        .next()
        .transpose()?;
    Ok(suelta.map(FilasSueltas))
}

pub fn comprobar(base: &Connection) -> Res<()> {
    match revisar(base)? {
        None => Ok(()),
        Some(defecto) => fallo(defecto),
    }
}

/// Una base en memoria: donde se prueba todo lo que viene de fuera antes de aceptarlo.
pub fn en_memoria(migraciones: &[&str]) -> Res<Connection> {
    let mut base = Connection::open_in_memory()?;
    configurar(&base)?;
    base.pragma_update(None, "application_id", ID_APP)?;
    migrar(&mut base, migraciones)?;
    Ok(base)
}

pub fn version(base: &Connection) -> Res<usize> {
    Ok(base.pragma_query_value(None, "user_version", |f| f.get::<_, u32>(0))? as usize)
}

/// Aplica las migraciones que falten. Entran todas o ninguna: si falla una, la base queda como estaba.
pub fn migrar(base: &mut Connection, migraciones: &[&str]) -> Res<()> {
    let actual = version(base)?;
    if actual >= migraciones.len() {
        return Ok(());
    }
    // Con las claves activas, rehacer la tabla `habito` borraría en cascada todo el historial.
    base.pragma_update(None, "foreign_keys", false)?;
    let resultado = todas(base, &migraciones[actual..], migraciones.len());
    base.pragma_update(None, "foreign_keys", true)?;
    resultado
}

fn todas(base: &mut Connection, faltan: &[&str], hasta: usize) -> Res<()> {
    let tx = base.transaction()?;
    for m in faltan {
        tx.execute_batch(m)?;
        comprobar(&tx)?;
    }
    tx.pragma_update(None, "user_version", hasta as u32)?;
    Ok(tx.commit()?)
}

/// Sustituye todo el contenido de `destino` en una única transacción de SQLite.
pub fn volcar(origen: &Connection, destino: &mut Connection) -> Res<()> {
    Backup::new(origen, destino)?.run_to_completion(1000, Duration::from_millis(5), None)?;
    Ok(())
}

/// Crea la carpeta, si falta, y la cierra a los demás usuarios del ordenador. En Windows ya lo está: hereda
/// los permisos de la del usuario. Si el disco no sabe de permisos, se usa igual: no es motivo para no abrir.
pub fn carpeta_privada(ruta: &Path) -> io::Result<()> {
    fs::create_dir_all(ruta)?;
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        let _ = fs::set_permissions(ruta, fs::Permissions::from_mode(0o700));
    }
    Ok(())
}

/// Copia a un archivo. Solo aparece con su nombre definitivo cuando está completa, sana y en el disco.
pub fn copiar(origen: &Connection, destino: &Path) -> Res<()> {
    let provisional = destino.with_extension("tmp");
    if provisional.exists() {
        fs::remove_file(&provisional)?;
    }
    {
        let mut copia = Connection::open(&provisional)?;
        volcar(origen, &mut copia)?;
        comprobar(&copia)?;
    }
    asentar(&provisional, destino)
}

/// Lleva un archivo provisional a su sitio de forma que un apagón no pueda dejarlo a medias.
pub fn asentar(provisional: &Path, destino: &Path) -> Res<()> {
    // Windows solo deja asentar un archivo abierto para escribir.
    File::options().write(true).open(provisional)?.sync_all()?;
    fs::rename(provisional, destino)?;
    // Y no deja abrir carpetas: allí el cambio de nombre ya va al diario del disco.
    #[cfg(unix)]
    if let Some(carpeta) = destino.parent() {
        File::open(carpeta)?.sync_all()?;
    }
    Ok(())
}
