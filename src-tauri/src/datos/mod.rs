//! El almacén: una carpeta con la base de datos, sus copias y un cerrojo.
//!
//! Regla principal: ante la duda no se escribe. Si la base de datos falta, está dañada o es de otra
//! versión, queda como está hasta que el usuario elija, y al sustituirla se aparta, no se borra.

mod base;
mod calendario;
mod dinero;
mod habitos;
mod hoy;
mod json;
mod listas;
mod objetivos;
pub mod ordenes;
#[cfg(test)]
mod pruebas;

use base::{
    asentar, carpeta_privada, copiar, fallo, problema, ClaseProblema, Fallo, Problema, Res,
    MIGRACIONES,
};
use rusqlite::{Connection, Transaction, TransactionBehavior};
use serde::Serialize;
use std::{
    fs::{self, File},
    path::{Path, PathBuf},
};

const DIARIAS: usize = 14;
const TIPOS_DE_COPIA: [&str; 5] = [
    "diaria",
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
    aviso_copia: Option<String>,
}

impl Almacen {
    pub fn abrir(carpeta: &Path, version: &str) -> Self {
        Self::abrir_con(carpeta, Box::new(hora_local), MIGRACIONES, version)
    }

    fn abrir_con(
        carpeta: &Path,
        reloj: Reloj,
        migraciones: &'static [&'static str],
        version: &str,
    ) -> Self {
        let mut almacen = Almacen {
            carpeta: carpeta.to_path_buf(),
            reloj,
            migraciones,
            cerrojo: None,
            conexion: Err(problema(ClaseProblema::SinAcceso, "Sin abrir.")),
            aviso_copia: None,
        };
        let cerrojo = almacen.echar_cerrojo();
        let estrena = almacen.estrena(version);
        almacen.conexion = cerrojo.and_then(|()| almacen.conectar());
        almacen.copia_diaria();
        if let Err(e) = almacen.anotar_version(version, estrena) {
            almacen.aviso_copia.get_or_insert(e.0);
        }
        almacen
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
        let sin_acceso = |e: std::io::Error| problema(ClaseProblema::SinAcceso, e.to_string());
        carpeta_privada(&self.carpeta).map_err(sin_acceso)?;
        fs::create_dir_all(self.copias()).map_err(sin_acceso)?;
        let archivo = File::create(self.carpeta.join("lumbre.lock")).map_err(sin_acceso)?;
        archivo.try_lock().map_err(|e| match e {
            fs::TryLockError::WouldBlock => problema(
                ClaseProblema::EnUso,
                "Lumbre ya está abierta en otra ventana.",
            ),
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
                return Err(problema(
                    ClaseProblema::Falta,
                    "No está la base de datos, pero sí sus copias.",
                ));
            }
            let vacia = base::en_memoria(self.migraciones).map_err(sin_acceso)?;
            self.instalar(&vacia).map_err(sin_acceso)?;
        }
        let mut conexion = base::abrir_existente(&ruta, self.migraciones.len())?;
        if base::version(&conexion).map_err(sin_acceso)? < self.migraciones.len() {
            // SQLite añade al motivo la migración entera: en pantalla sobra.
            let sin_actualizar = |que: &str, e: Fallo| {
                let motivo = e.0.split(" in --").next().unwrap_or_default();
                problema(ClaseProblema::SinActualizar, format!("{que} {motivo}"))
            };
            // Sin copia no se empieza.
            self.copiar_como(&conexion, "antes-de-migrar")
                .map_err(|e| sin_actualizar("Ha fallado la copia de antes de actualizar.", e))?;
            base::migrar(&mut conexion, self.migraciones)
                .map_err(|e| sin_actualizar("Hay una copia de como estaban.", e))?;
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

    fn base(&self) -> Res<&Connection> {
        self.conexion.as_ref().map_err(|p| Fallo(p.detalle.clone()))
    }

    /// Todo cambio pasa por aquí: una transacción, y antes la copia del día si aún no está hecha.
    fn escribir<T>(&mut self, cambio: impl FnOnce(&Transaction) -> Res<T>) -> Res<T> {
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
        // Solo se llega aquí si la nueva está completa y sana.
        for vieja in self
            .listar_copias()?
            .iter()
            .filter(|c| c.tipo == "diaria")
            .skip(DIARIAS)
        {
            fs::remove_file(self.copias().join(&vieja.nombre))?;
        }
        Ok(())
    }

    fn copiar_como(&self, conexion: &Connection, tipo: &str) -> Res<()> {
        let nombre = format!("{tipo}-{}", (self.reloj)()?);
        copiar(conexion, &libre(&self.copias(), &nombre, ".db"))
    }

    /// De la más reciente a la más antigua.
    fn listar_copias(&self) -> Res<Vec<Copia>> {
        let mut copias = vec![];
        for entrada in fs::read_dir(self.copias())? {
            let entrada = entrada?;
            let nombre = entrada.file_name().to_string_lossy().into_owned();
            let Some(tallo) = nombre.strip_suffix(".db") else {
                continue;
            };
            let partes = TIPOS_DE_COPIA
                .iter()
                .find_map(|t| Some((*t, tallo.strip_prefix(t)?.strip_prefix('-')?)));
            if let Some((tipo, fecha)) = partes {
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

    /// La copia se lee en memoria, se actualiza si es antigua y se comprueba antes de tocar nada.
    fn restaurar(&mut self, nombre: &str) -> Res<()> {
        if !self.listar_copias()?.iter().any(|c| c.nombre == nombre) {
            return fallo("Esa copia no existe.");
        }
        let copia = base::abrir_existente(&self.copias().join(nombre), self.migraciones.len())
            .map_err(|p| Fallo(format!("Esa copia no sirve. {}", p.detalle)))?;
        let mut nueva = Connection::open_in_memory()?;
        base::volcar(&copia, &mut nueva)?;
        base::migrar(&mut nueva, self.migraciones)?;
        self.reemplazar(&nueva, "antes-de-restaurar")
    }

    fn importar(&mut self, texto: &str) -> Res<()> {
        let nueva = json::leer(texto, self.migraciones)?;
        self.reemplazar(&nueva, "antes-de-importar")
    }

    fn empezar_de_cero(&mut self) -> Res<()> {
        if self.conexion.is_ok() {
            return fallo("La base de datos funciona: no hay nada que reemplazar.");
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
                self.instalar(nueva)?;
                self.conexion = self.conectar();
                self.base().map(|_| ())
            }
        }
    }

    fn exportar(&self, carpeta: &Path) -> Res<PathBuf> {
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
        n if n.is_empty() => "lista".into(),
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
