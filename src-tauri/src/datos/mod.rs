//! El almacén: una carpeta con la base de datos, sus copias y un cerrojo.
//!
//! Regla principal: ante la duda no se escribe. Si la base de datos falta, está dañada o es de otra
//! versión, queda como está hasta que el usuario elija, y al sustituirla se aparta, no se borra.

pub(crate) mod base;
mod calendario;
mod dinero;
pub(crate) mod google;
mod habitos;
mod hoy;
mod json;
mod listas;
pub mod mudanza;
mod objetivos;
pub mod ordenes;
mod permiso;
#[cfg(test)]
mod pruebas;
pub mod segunda;

use crate::textos::Texto::{self, *};
use base::{
    asentar, carpeta_privada, copiar, fallo, problema, tal, ClaseProblema, Fallo, Problema, Res,
    MIGRACIONES,
};
use mudanza::Mudanza;
use rusqlite::{Connection, Transaction, TransactionBehavior};
use serde::Serialize;
use std::{
    fs::{self, File},
    path::{Path, PathBuf},
    sync::mpsc::Sender,
};

/// Cuántas quedan de las que se renuevan. Las de antes de un cambio grande no se borran solas.
const CONSERVAR: usize = 14;
const SE_RENUEVAN: [&str; 2] = ["diaria", "a-mano"];
const TIPOS_DE_COPIA: [&str; 6] = [
    "diaria",
    "a-mano",
    "antes-de-actualizar",
    "antes-de-migrar",
    "antes-de-restaurar",
    "antes-de-importar",
];

/// Da la hora local como `AAAA-MM-DDThh-mm-ss`. En los tests, la que convenga.
type Reloj = Box<dyn Fn() -> Res<String> + Send>;

/// La biblioteca estándar no conoce la zona horaria; SQLite, sí.
fn hora_local() -> Res<String> {
    Ok(Connection::open_in_memory()?.query_row(
        "SELECT strftime('%Y-%m-%dT%H-%M-%S', 'now', 'localtime')",
        [],
        |f| f.get(0),
    )?)
}

#[derive(Debug, Serialize)]
pub struct Copia {
    nombre: String,
    tipo: &'static str,
    /// `AAAA-MM-DD`, y la hora si la copia no es diaria.
    fecha: String,
    bytes: u64,
}

pub struct Almacen {
    carpeta: PathBuf,
    reloj: Reloj,
    migraciones: &'static [&'static str],
    /// Mientras viva el archivo, ninguna otra ventana puede usar la carpeta. Si la app muere, se suelta solo.
    cerrojo: Option<File>,
    conexion: Result<Connection, Problema>,
    /// Si la última copia diaria falló, por qué. No impide usar la app, pero hay que decirlo.
    aviso_copia: Option<Texto>,
    /// Suena con cada copia nueva, para que la segunda carpeta se ponga al día.
    timbre: Option<Sender<()>>,
    /// La carpeta de la Lumbre de la web, si esta es la de la tienda. Solo se lee.
    vieja: Option<PathBuf>,
    /// Lo de la otra no ha podido venir. Mientras tanto, las copias que se ofrecen son las suyas.
    por_mudar: bool,
    /// La de la tienda no guarda nada hasta que se acepta.
    pide_permiso: bool,
}

impl Almacen {
    pub fn abrir(
        carpeta: &Path,
        vieja: Option<PathBuf>,
        version: &str,
        pide_permiso: bool,
    ) -> Self {
        let reloj = Box::new(hora_local);
        Self::abrir_con(carpeta, vieja, reloj, MIGRACIONES, version, pide_permiso)
    }

    fn abrir_con(
        carpeta: &Path,
        vieja: Option<PathBuf>,
        reloj: Reloj,
        migraciones: &'static [&'static str],
        version: &str,
        pide_permiso: bool,
    ) -> Self {
        let mut almacen = Almacen {
            carpeta: carpeta.to_path_buf(),
            reloj,
            migraciones,
            cerrojo: None,
            conexion: Err(problema(ClaseProblema::SinAcceso, SinAbrir)),
            aviso_copia: None,
            timbre: None,
            vieja,
            por_mudar: false,
            pide_permiso,
        };
        almacen.arrancar(version);
        almacen
    }

    /// Con el cerrojo echado ya se dio: que falle una lectura no saca la pregunta en mitad de la sesión.
    fn falta_permiso(&self) -> bool {
        self.pide_permiso && self.cerrojo.is_none() && permiso::leer(&self.carpeta).is_none()
    }

    /// Lo anota y sigue como al abrir. Si no se puede anotar, no se guarda nada más.
    fn aceptar(&mut self, version: &str) -> Res<()> {
        if self.falta_permiso() {
            permiso::guardar(&self.carpeta, (self.reloj)()?)?;
        }
        self.reintentar(version);
        if self.cerrojo.is_none() {
            // La manda otra ventana: las copias son cosa suya.
            self.timbre = None;
        }
        self.avisar();
        Ok(())
    }

    /// Si al aceptar habrá que traer algo de la Lumbre de la web. Solo mira.
    fn hay_que_traer(&self) -> bool {
        let vieja = self.vieja.as_ref();
        vieja.is_some_and(|vieja| self.mudanza(vieja).traera().unwrap_or(false))
    }

    fn arrancar(&mut self, version: &str) {
        if self.falta_permiso() {
            return;
        }
        let listo = self
            .echar_cerrojo()
            .and_then(|()| self.traer_lo_de_la_otra());
        let estrena = self.estrena(version);
        self.conexion = listo.and_then(|()| self.conectar());
        self.copia_diaria();
        if let Err(e) = self.anotar_version(version, estrena) {
            self.aviso_copia.get_or_insert(e.0);
        }
    }

    /// Después de cerrar la otra Lumbre. Con los datos ya abiertos no hace nada.
    fn reintentar(&mut self, version: &str) {
        if self.conexion.is_err() {
            self.arrancar(version);
        }
    }

    fn mudanza<'a>(&'a self, vieja: &'a Path) -> Mudanza<'a> {
        Mudanza {
            vieja,
            nueva: &self.carpeta,
            maxima: self.migraciones.len(),
            #[cfg(test)]
            corte: Default::default(),
        }
    }

    fn traer_lo_de_la_otra(&mut self) -> Result<(), Problema> {
        let hecho = match &self.vieja {
            Some(vieja) => self.mudanza(vieja).hacer(),
            None => Ok(()),
        };
        self.por_mudar = hecho.is_err();
        hecho
    }

    /// Si estos datos son de otra versión de la app. Con migraciones pendientes no cuenta: ya hacen su copia.
    fn estrena(&self, version: &str) -> bool {
        let anterior = fs::read_to_string(self.carpeta.join("version")).unwrap_or_default();
        anterior != version
            && base::leer_version(&self.ruta(), self.migraciones.len())
                .is_ok_and(|v| v == self.migraciones.len())
    }

    /// La versión se anota después de la copia: si la copia falla, se vuelve a intentar al abrir.
    fn anotar_version(&self, version: &str, con_copia: bool) -> Res<()> {
        let Ok(conexion) = &self.conexion else {
            return Ok(());
        };
        if con_copia {
            self.copiar_como(conexion, "antes-de-actualizar")?;
        }
        Ok(fs::write(self.carpeta.join("version"), version)?)
    }

    fn ruta(&self) -> PathBuf {
        self.carpeta.join("lumbre.db")
    }
    fn copias(&self) -> PathBuf {
        self.carpeta.join("copias")
    }

    fn echar_cerrojo(&mut self) -> Result<(), Problema> {
        if self.cerrojo.is_some() {
            return Ok(());
        }
        let sin_acceso = |e: std::io::Error| problema(ClaseProblema::SinAcceso, tal(e));
        carpeta_privada(&self.carpeta).map_err(sin_acceso)?;
        fs::create_dir_all(self.copias()).map_err(sin_acceso)?;
        let archivo = File::create(self.carpeta.join("lumbre.lock")).map_err(sin_acceso)?;
        archivo.try_lock().map_err(|e| match e {
            fs::TryLockError::WouldBlock => problema(ClaseProblema::EnUso, YaAbierta),
            fs::TryLockError::Error(e) => sin_acceso(e),
        })?;
        self.cerrojo = Some(archivo);
        Ok(())
    }

    fn conectar(&self) -> Result<Connection, Problema> {
        let sin_acceso = |e: Fallo| problema(ClaseProblema::SinAcceso, e.0);
        let ruta = self.ruta();
        if !ruta.try_exists().map_err(|e| sin_acceso(e.into()))? {
            if !self.listar_copias().map_err(sin_acceso)?.is_empty() {
                return Err(problema(ClaseProblema::Falta, FaltaConCopias));
            }
            let vacia = base::en_memoria(self.migraciones).map_err(sin_acceso)?;
            self.instalar(&vacia).map_err(sin_acceso)?;
        }
        let mut conexion = base::abrir_existente(&ruta, self.migraciones.len())?;
        if base::version(&conexion).map_err(sin_acceso)? < self.migraciones.len() {
            // SQLite añade al motivo la migración entera: en pantalla sobra.
            let sin_actualizar = |que: fn(Box<Texto>) -> Texto, e: Fallo| {
                let motivo = match e.0 {
                    BaseDeDatos(t) => {
                        BaseDeDatos(t.split(" in --").next().unwrap_or_default().into())
                    }
                    otro => otro,
                };
                problema(ClaseProblema::SinActualizar, que(Box::new(motivo)))
            };
            // Sin copia no se empieza.
            self.copiar_como(&conexion, "antes-de-migrar")
                .map_err(|e| sin_actualizar(FalloCopiaPrevia, e))?;
            base::migrar(&mut conexion, self.migraciones)
                .map_err(|e| sin_actualizar(HayCopiaPrevia, e))?;
        }
        Ok(conexion)
    }

    /// Pone una base nueva en su sitio. Si había algo, lo aparta con su diario: no se borra nunca.
    fn instalar(&self, nueva: &Connection) -> Res<()> {
        let provisional = self.carpeta.join("lumbre.nueva");
        copiar(nueva, &provisional)?;
        let apartadas = self.carpeta.join("apartadas");
        let sello = (self.reloj)()?;
        // Un diario antiguo junto a una base nueva la estropearía.
        for sufijo in ["", "-journal", "-wal", "-shm"] {
            let vieja = self.carpeta.join(format!("lumbre.db{sufijo}"));
            if vieja.exists() {
                fs::create_dir_all(&apartadas)?;
                fs::rename(
                    vieja,
                    libre(
                        &apartadas,
                        &format!("lumbre-{sello}"),
                        &format!(".db{sufijo}"),
                    ),
                )?;
            }
        }
        asentar(&provisional, &self.ruta())
    }

    pub(crate) fn base(&self) -> Res<&Connection> {
        self.conexion.as_ref().map_err(|p| Fallo(p.detalle.clone()))
    }

    /// Todo cambio pasa por aquí: una transacción, y antes la copia del día si aún no está hecha.
    pub(crate) fn escribir<T>(&mut self, cambio: impl FnOnce(&Transaction) -> Res<T>) -> Res<T> {
        self.copia_diaria();
        let conexion = self
            .conexion
            .as_mut()
            .map_err(|p| Fallo(p.detalle.clone()))?;
        let tx = conexion.transaction_with_behavior(TransactionBehavior::Immediate)?;
        let valor = cambio(&tx)?;
        tx.commit()?;
        Ok(valor)
    }

    /// Con la app abierta varios días, la copia sale antes del primer cambio de cada uno.
    fn copia_diaria(&mut self) {
        let Ok(conexion) = &self.conexion else {
            return;
        };
        self.aviso_copia = self.hacer_copia_diaria(conexion).err().map(|e| e.0);
    }

    fn hacer_copia_diaria(&self, conexion: &Connection) -> Res<()> {
        let ahora = (self.reloj)()?;
        let ruta = self.copias().join(format!("diaria-{}.db", &ahora[..10]));
        if ruta.exists() {
            return Ok(());
        }
        copiar(conexion, &ruta)?;
        self.avisar();
        // Solo se llega aquí si la nueva está completa y sana.
        self.podar("diaria")
    }

    fn podar(&self, tipo: &str) -> Res<()> {
        for vieja in self
            .listar_copias()?
            .iter()
            .filter(|c| c.tipo == tipo)
            .skip(CONSERVAR)
        {
            fs::remove_file(self.copias().join(&vieja.nombre))?;
        }
        Ok(())
    }

    fn avisar(&self) {
        if let Some(timbre) = &self.timbre {
            let _ = timbre.send(());
        }
    }

    /// Devuelve el nombre del archivo.
    fn copiar_como(&self, conexion: &Connection, tipo: &str) -> Res<String> {
        let nombre = format!("{tipo}-{}", (self.reloj)()?);
        let ruta = libre(&self.copias(), &nombre, ".db");
        copiar(conexion, &ruta)?;
        self.avisar();
        Ok(ruta
            .file_name()
            .unwrap_or_default()
            .to_string_lossy()
            .into_owned())
    }

    /// «Copiar ahora».
    pub(crate) fn copia_a_mano(&self) -> Res<String> {
        let nombre = self.copiar_como(self.base()?, "a-mano")?;
        self.podar("a-mano")?;
        Ok(nombre)
    }

    /// 128 bits al azar, en hexadecimal.
    pub(crate) fn clave_al_azar() -> Res<String> {
        Ok(Connection::open_in_memory()?.query_row(
            "SELECT lower(hex(randomblob(16)))",
            [],
            |f| f.get(0),
        )?)
    }

    /// De la más reciente a la más antigua.
    fn listar_copias(&self) -> Res<Vec<Copia>> {
        match &self.vieja {
            Some(vieja) if self.por_mudar => listar_en(&vieja.join("copias")),
            _ => listar_en(&self.copias()),
        }
    }

    /// Una copia de la carpeta principal, como quedaría al restaurarla. No cambia nada.
    pub(crate) fn leer_copia(&self, nombre: &str) -> Res<Connection> {
        if !self.listar_copias()?.iter().any(|c| c.nombre == nombre) {
            return fallo(CopiaNoExiste);
        }
        // Las de la otra, sin que SQLite toque su archivo.
        if let (Some(vieja), true) = (&self.vieja, self.por_mudar) {
            return self.leer_bytes(&fs::read(vieja.join("copias").join(nombre))?);
        }
        self.preparar(base::abrir_existente(
            &self.copias().join(nombre),
            self.migraciones.len(),
        ))
    }

    /// Lo mismo con una de la segunda carpeta, ya leída.
    fn leer_bytes(&self, bytes: &[u8]) -> Res<Connection> {
        self.preparar(base::abrir_bytes(bytes, self.migraciones.len()))
    }

    /// Lo mismo con un archivo exportado.
    fn leer_archivo(&self, texto: &str) -> Res<Connection> {
        json::leer(texto, self.migraciones)
    }

    /// La copia se lee en memoria, se actualiza si es antigua y se comprueba antes de tocar nada.
    fn preparar(&self, copia: Result<Connection, Problema>) -> Res<Connection> {
        let copia = copia.map_err(|p| Fallo(CopiaNoSirve(Box::new(p.detalle))))?;
        let mut nueva = Connection::open_in_memory()?;
        base::volcar(&copia, &mut nueva)?;
        base::migrar(&mut nueva, self.migraciones)?;
        Ok(nueva)
    }

    pub(crate) fn restaurar(&mut self, nombre: &str) -> Res<()> {
        let nueva = self.leer_copia(nombre)?;
        self.reemplazar(&nueva, "antes-de-restaurar")
    }

    fn restaurar_bytes(&mut self, bytes: &[u8]) -> Res<()> {
        let nueva = self.leer_bytes(bytes)?;
        self.reemplazar(&nueva, "antes-de-restaurar")
    }

    fn importar(&mut self, texto: &str) -> Res<()> {
        let nueva = self.leer_archivo(texto)?;
        self.reemplazar(&nueva, "antes-de-importar")
    }

    fn empezar_de_cero(&mut self) -> Res<()> {
        if self.conexion.is_ok() {
            return fallo(BaseFunciona);
        }
        let vacia = base::en_memoria(self.migraciones)?;
        self.reemplazar(&vacia, "")
    }

    /// Cambia todo el contenido por el de `nueva`, ya comprobada. O entra entera o no cambia nada.
    fn reemplazar(&mut self, nueva: &Connection, copia_previa: &str) -> Res<()> {
        if self.cerrojo.is_none() {
            return self.base().map(|_| ());
        }
        if let Ok(actual) = &self.conexion {
            self.copiar_como(actual, copia_previa)?;
        }
        match &mut self.conexion {
            Ok(actual) => base::volcar(nueva, actual),
            Err(_) => {
                if let (Some(vieja), true) = (&self.vieja, self.por_mudar) {
                    // Si no pueden venir, siguen en la otra: no es motivo para no dejar empezar.
                    let _ = self.mudanza(vieja).solo_copias();
                    self.por_mudar = false;
                }
                self.instalar(nueva)?;
                self.conexion = self.conectar();
                self.base().map(|_| ())
            }
        }
    }

    pub(crate) fn exportar(&self, carpeta: &Path) -> Res<PathBuf> {
        let ahora = (self.reloj)()?;
        let texto = json::escribir(self.base()?, &ahora)?;
        escribir_en(carpeta, &format!("lumbre-{ahora}"), "json", &texto)
    }

    /// Una lista, en un archivo que abre cualquier hoja de cálculo. El texto llega ya hecho.
    fn exportar_csv(&self, carpeta: &Path, lista: &str, texto: &str) -> Res<PathBuf> {
        let dia = &(self.reloj)()?[..10];
        escribir_en(
            carpeta,
            &format!("{}-{dia}", nombre_de_archivo(lista)),
            "csv",
            texto,
        )
    }
}

/// El tipo y la fecha de una copia, por su nombre. Vacío si el archivo no es de Lumbre.
fn partes(nombre: &str) -> Option<(&'static str, &str)> {
    let tallo = nombre.strip_suffix(".db")?;
    TIPOS_DE_COPIA.iter().find_map(|t| {
        let fecha = tallo.strip_prefix(t)?.strip_prefix('-')?;
        let es_fecha = fecha.len() >= 10
            && fecha.bytes().take(10).enumerate().all(|(i, b)| match i {
                4 | 7 => b == b'-',
                _ => b.is_ascii_digit(),
            });
        es_fecha.then_some((*t, fecha))
    })
}

fn listar_en(carpeta: &Path) -> Res<Vec<Copia>> {
    let mut copias = vec![];
    for entrada in fs::read_dir(carpeta)? {
        let entrada = entrada?;
        let nombre = entrada.file_name().to_string_lossy().into_owned();
        if let Some((tipo, fecha)) = partes(&nombre) {
            copias.push(Copia {
                tipo,
                fecha: fecha.to_string(),
                bytes: entrada.metadata()?.len(),
                nombre,
            });
        }
    }
    copias.sort_by(|a, b| b.fecha.cmp(&a.fecha));
    Ok(copias)
}

/// Aparece con su nombre cuando está completo, y nunca pisa otro.
fn escribir_en(carpeta: &Path, nombre: &str, tipo: &str, texto: &str) -> Res<PathBuf> {
    // Si la carpeta ya estaba, sus permisos son cosa de su dueño.
    if !carpeta.exists() {
        carpeta_privada(carpeta)?;
    }
    let ruta = libre(carpeta, nombre, &format!(".{tipo}"));
    let provisional = ruta.with_extension("tmp");
    fs::write(&provisional, texto)?;
    asentar(&provisional, &ruta)?;
    Ok(ruta)
}

/// Solo letras, números y guiones: el nombre lo escribe el usuario y no puede salirse de la carpeta.
fn nombre_de_archivo(texto: &str) -> String {
    let limpio: String = texto
        .chars()
        .map(|c| if c.is_alphanumeric() { c } else { ' ' })
        .collect();
    let junto = limpio.split_whitespace().collect::<Vec<_>>().join("-");
    match junto.chars().take(60).collect::<String>() {
        n if n.is_empty() => NombreDeLista.to_string(),
        n => n,
    }
}

/// Una ruta que no pise nada: si el nombre está cogido, añade un número.
fn libre(carpeta: &Path, nombre: &str, sufijo: &str) -> PathBuf {
    let mut ruta = carpeta.join(format!("{nombre}{sufijo}"));
    let mut n = 2;
    while ruta.exists() {
        ruta = carpeta.join(format!("{nombre}-{n}{sufijo}"));
        n += 1;
    }
    ruta
}
