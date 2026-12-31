//! El paso de la Lumbre descargada de la web a la de la Microsoft Store, que guarda sus datos en otra carpeta.
//!
//! Lo de la otra no se abre ni se cambia nunca: se copia en `mudanza-de-lumbre`, con el diario de SQLite, y se trabaja
//! sobre la copia. La base entra en su sitio la última y de un golpe: si está, está todo; si no está, se empieza otra vez.

use super::{
    base::{
        self, asentar, carpeta_privada, copiar, fallo, problema, ClaseProblema, Fallo, Problema,
        Res,
    },
    libre, listar_en,
};
use crate::textos::Texto::*;
use serde::{Deserialize, Serialize};
use std::{
    fs::{self, File},
    io::Write,
    path::{Path, PathBuf},
};

const OBRA: &str = "mudanza-de-lumbre";
/// Dentro de la obra: ya está todo copiado y comprobado, y solo falta colocarlo.
const ENTERA: &str = "entera";
const NOTA: &str = "mudanza.json";
const BASE: &str = "lumbre.db";

/// Lo que hay que contar una vez. Fuera de la base: restaurar otra copia no puede traerlo ni llevárselo.
#[derive(Debug, Clone, Default, PartialEq, Serialize, Deserialize)]
pub struct Nota {
    vista: bool,
    /// La segunda carpeta que usaba la otra. Aquí hay que elegirla de nuevo.
    pub segunda: Option<String>,
}

/// La que falta por enseñar.
pub fn nota(datos: &Path) -> Option<Nota> {
    let nota: Nota = serde_json::from_slice(&fs::read(datos.join(NOTA)).ok()?).ok()?;
    (!nota.vista).then_some(nota)
}

pub fn nota_vista(datos: &Path) -> Res<()> {
    match nota(datos) {
        Some(nota) => escribir_nota(
            datos,
            &Nota {
                vista: true,
                ..nota
            },
        ),
        None => Ok(()),
    }
}

fn escribir_nota(carpeta: &Path, nota: &Nota) -> Res<()> {
    let provisional = carpeta.join("mudanza.tmp");
    let texto = serde_json::to_vec_pretty(nota).map_err(|e| Fallo(Archivo(e.to_string())))?;
    fs::write(&provisional, texto)?;
    asentar(&provisional, &carpeta.join(NOTA))
}

pub struct Mudanza<'a> {
    pub vieja: &'a Path,
    pub nueva: &'a Path,
    /// La versión más alta de la base que entiende esta app.
    pub maxima: usize,
    /// Los tests la cortan en cada paso, como lo haría un apagón: sin recoger nada.
    #[cfg(test)]
    pub corte: std::cell::Cell<Option<usize>>,
}

impl Mudanza<'_> {
    /// Con el cerrojo de la carpeta nueva ya echado. Si no hay nada que traer, no hace nada.
    pub fn hacer(&self) -> Result<(), Problema> {
        // Nunca se pisa.
        if hay(&self.nueva.join(BASE))? {
            self.retirar_obra().map_err(sin_acceso)?;
            return Ok(());
        }
        // Se cortó cuando ya solo faltaba colocar. Vale aunque la otra ya no esté.
        if hay(&self.obra().join(ENTERA))? {
            return self.colocar().map_err(sin_acceso);
        }
        if !listar_en(&self.nueva.join("copias"))
            .map_err(sin_acceso)?
            .is_empty()
        {
            return Ok(());
        }
        if !self.hay_algo()? {
            return self.retirar_obra().map_err(sin_acceso);
        }
        let _suyo = self.echar_el_suyo()?;
        self.recogiendo(|| {
            self.empezar_obra().map_err(sin_acceso)?;
            if hay(&self.vieja.join(BASE))? {
                self.traer_base()?;
            }
            self.traer_lo_demas().map_err(sin_acceso)?;
            self.anotar().map_err(sin_acceso)?;
            self.dar_por_entera().map_err(sin_acceso)
        })?;
        self.colocar().map_err(sin_acceso)
    }

    /// Si `hacer` traerá algo. No crea ni cambia nada: la carpeta nueva puede no existir.
    pub fn traera(&self) -> Result<bool, Problema> {
        if hay(&self.nueva.join(BASE))? {
            return Ok(false);
        }
        let hay_copias = listar_en(&self.nueva.join("copias")).is_ok_and(|c| !c.is_empty());
        Ok(hay(&self.obra().join(ENTERA))? || (!hay_copias && self.hay_algo()?))
    }

    /// Cuando la base de la otra no sirve y se recupera una copia o se empieza de cero aquí: sus copias vienen igual.
    pub fn solo_copias(&self) -> Result<(), Problema> {
        let _suyo = self.echar_el_suyo()?;
        self.recogiendo(|| {
            self.empezar_obra()
                .and_then(|()| self.traer_lo_demas())
                .and_then(|()| self.dar_por_entera())
                .map_err(sin_acceso)
        })?;
        self.colocar().map_err(sin_acceso)
    }

    fn obra(&self) -> PathBuf {
        self.nueva.join(OBRA)
    }

    fn hay_algo(&self) -> Result<bool, Problema> {
        Ok(hay(&self.vieja.join(BASE))? || !self.sus_copias().map_err(sin_acceso)?.is_empty())
    }

    fn sus_copias(&self) -> Res<Vec<super::Copia>> {
        let copias = self.vieja.join("copias");
        match copias.try_exists()? {
            true => listar_en(&copias),
            false => Ok(vec![]),
        }
    }

    /// El cerrojo de la otra, abierto solo para leer. Mientras se copia, tampoco ella puede abrirse.
    fn echar_el_suyo(&self) -> Result<Option<File>, Problema> {
        let archivo = match File::open(self.vieja.join("lumbre.lock")) {
            Ok(archivo) => archivo,
            // Lumbre lo crea al abrirse: si no está, no está abierta.
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => return Ok(None),
            Err(e) => return Err(sin_acceso(e.into())),
        };
        match archivo.try_lock() {
            Ok(()) => Ok(Some(archivo)),
            Err(fs::TryLockError::WouldBlock) => {
                Err(problema(ClaseProblema::OtraAbierta, OtraLumbreAbierta))
            }
            Err(fs::TryLockError::Error(e)) => Err(sin_acceso(e.into())),
        }
    }

    /// Si algo falla, no queda nada a medias.
    fn recogiendo(&self, hacer: impl FnOnce() -> Result<(), Problema>) -> Result<(), Problema> {
        let hecho = hacer();
        #[cfg(test)]
        if self.corte.get() == Some(0) {
            return hecho;
        }
        if hecho.is_err() {
            let _ = fs::remove_dir_all(self.obra());
        }
        hecho
    }

    /// Lo que quedó a medias se vuelve a copiar entero.
    fn empezar_obra(&self) -> Res<()> {
        let obra = self.obra();
        if obra.try_exists()? {
            fs::remove_dir_all(&obra)?;
        }
        carpeta_privada(&obra)?;
        for dentro in ["original", "copias", "apartadas"] {
            fs::create_dir(obra.join(dentro))?;
        }
        self.paso()
    }

    /// La base con su diario: si a la otra la mataron a mitad de un cambio, SQLite lo deshace aquí, en la copia.
    fn traer_base(&self) -> Result<(), Problema> {
        let original = self.obra().join("original");
        for sufijo in ["", "-journal", "-wal", "-shm"] {
            let nombre = format!("{BASE}{sufijo}");
            let suya = self.vieja.join(&nombre);
            if hay(&suya)? {
                self.traer(&suya, &original.join(&nombre))
                    .map_err(sin_acceso)?;
            }
        }
        let copia = base::abrir_existente(&original.join(BASE), self.maxima)
            .map_err(|p| problema(p.problema, EnLaOtraLumbre(Box::new(p.detalle))))?;
        self.paso().map_err(sin_acceso)?;
        // Otra vez entera y comprobada, ya sin diario.
        copiar(&copia, &self.obra().join(BASE)).map_err(sin_acceso)
    }

    fn traer_lo_demas(&self) -> Res<()> {
        for copia in self.sus_copias()? {
            let dentro = Path::new("copias").join(&copia.nombre);
            self.traer(&self.vieja.join(&dentro), &self.obra().join(&dentro))?;
        }
        for suya in archivos(&self.vieja.join("apartadas"))? {
            let nombre = suya.file_name().unwrap_or_default();
            self.traer(&suya, &self.obra().join("apartadas").join(nombre))?;
        }
        let version = self.vieja.join("version");
        if version.try_exists()? {
            self.traer(&version, &self.obra().join("version"))?;
        }
        Ok(())
    }

    /// Idéntico, y en el disco.
    fn traer(&self, origen: &Path, destino: &Path) -> Res<()> {
        let bytes = fs::read(origen)?;
        let mut archivo = File::create(destino)?;
        let (antes, despues) = bytes.split_at(bytes.len() / 2);
        archivo.write_all(antes)?;
        self.paso()?;
        archivo.write_all(despues)?;
        archivo.sync_all()?;
        drop(archivo);
        if fs::read(destino)? != bytes || fs::read(origen)? != bytes {
            return fallo(LoEscritoNoCoincide);
        }
        self.paso()
    }

    /// La segunda carpeta no se hereda: las dos versiones borrarían copias en el mismo sitio.
    fn anotar(&self) -> Res<()> {
        #[derive(Deserialize)]
        struct Suya {
            ruta: String,
        }
        let suya = fs::read(self.vieja.join("segunda.json")).unwrap_or_default();
        let nota = Nota {
            vista: false,
            segunda: serde_json::from_slice::<Suya>(&suya).ok().map(|s| s.ruta),
        };
        escribir_nota(&self.obra(), &nota)
    }

    fn dar_por_entera(&self) -> Res<()> {
        let obra = self.obra();
        #[cfg(unix)]
        for carpeta in ["copias", "apartadas", ""] {
            File::open(obra.join(carpeta))?.sync_all()?;
        }
        self.paso()?;
        let provisional = obra.join("entera.tmp");
        fs::write(&provisional, "")?;
        asentar(&provisional, &obra.join(ENTERA))?;
        self.paso()
    }

    /// Cambia de sitio lo ya comprobado. Se puede repetir las veces que haga falta.
    fn colocar(&self) -> Res<()> {
        let obra = self.obra();
        for dentro in ["copias", "apartadas"] {
            for archivo in archivos(&obra.join(dentro))? {
                fs::create_dir_all(self.nueva.join(dentro))?;
                let nombre = archivo.file_name().unwrap_or_default();
                self.paso()?;
                fs::rename(&archivo, self.nueva.join(dentro).join(nombre))?;
            }
        }
        for nombre in ["version", NOTA, BASE] {
            let archivo = obra.join(nombre);
            if archivo.try_exists()? {
                self.paso()?;
                asentar(&archivo, &self.nueva.join(nombre))?;
            }
        }
        self.paso()?;
        // Ya no tiene nada dentro que haga falta: si no se puede quitar, se quitará al abrir otra vez.
        let _ = fs::remove_dir_all(obra);
        Ok(())
    }

    /// Los restos de una mudanza que ya no hace falta. Si dentro queda una base, se aparta en vez de borrarla: puede ser
    /// lo único que hay.
    fn retirar_obra(&self) -> Res<()> {
        let obra = self.obra();
        if !obra.try_exists()? {
            return Ok(());
        }
        let con_base =
            obra.join(BASE).try_exists()? || obra.join("original").join(BASE).try_exists()?;
        // La original se queda ahí al acabar bien, pero entonces la buena ya se ha ido a su sitio.
        let colocada = obra.join(ENTERA).try_exists()? && !obra.join(BASE).try_exists()?;
        if !con_base || colocada {
            return Ok(fs::remove_dir_all(obra)?);
        }
        let apartadas = self.nueva.join("apartadas");
        fs::create_dir_all(&apartadas)?;
        Ok(fs::rename(obra, libre(&apartadas, "mudanza", ""))?)
    }

    #[cfg(not(test))]
    fn paso(&self) -> Res<()> {
        Ok(())
    }
    #[cfg(test)]
    fn paso(&self) -> Res<()> {
        match self.corte.get() {
            Some(0) => fallo(SinAbrir),
            Some(1) => {
                self.corte.set(Some(0));
                fallo(SinAbrir)
            }
            Some(n) => {
                self.corte.set(Some(n - 1));
                Ok(())
            }
            None => Ok(()),
        }
    }
}

fn sin_acceso(e: Fallo) -> Problema {
    problema(ClaseProblema::SinMudar, e.0)
}

fn hay(ruta: &Path) -> Result<bool, Problema> {
    ruta.try_exists().map_err(|e| sin_acceso(e.into()))
}

/// Solo archivos sueltos. Si la carpeta no está, ninguno.
fn archivos(carpeta: &Path) -> Res<Vec<PathBuf>> {
    if !carpeta.try_exists()? {
        return Ok(vec![]);
    }
    let mut todos = vec![];
    for entrada in fs::read_dir(carpeta)? {
        let entrada = entrada?;
        if entrada.file_type()?.is_file() {
            todos.push(entrada.path());
        }
    }
    Ok(todos)
}
