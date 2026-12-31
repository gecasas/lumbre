//! La segunda carpeta de copias: un USB, otro disco o una carpeta sincronizada.
//!
//! Nunca toca la base de datos: copia los archivos que ya están terminados en `copias/`, desde su propio hilo. Si esa
//! carpeta va lenta, no está o se queda colgada, ni la app ni la copia principal lo notan.

use super::{
    base::{abrir_bytes, asentar, fallo, Fallo, Res},
    listar_en, Almacen, Copia, CONSERVAR, SE_RENUEVAN,
};
use crate::textos::Texto::{self, *};
use serde::{Deserialize, Serialize};
use std::{
    collections::BTreeMap,
    fs::{self, File},
    io::Write,
    path::{Path, PathBuf},
    sync::{
        mpsc::{Receiver, RecvTimeoutError},
        Mutex, MutexGuard,
    },
    time::Duration,
};

/// Señala la carpeta elegida. Si falta, lo que hay en esa ruta es otra cosa: el sitio donde se monta un USB que no
/// está puesto, por ejemplo. Escribir ahí llenaría el disco principal creyendo que hay dos copias.
const MARCA: &str = "lumbre-copias.txt";
const ID: &str = "Carpeta: ";
/// La de la Microsoft Store. La otra no la reconoce como suya ni puede poner la suya encima, así que no escribe ahí.
const ID_TIENDA: &str = "Carpeta (Microsoft Store): ";
/// Si la carpeta elegida ya es de la otra, la de la tienda usa esta, dentro.
const DENTRO: &str = "Lumbre Store";
/// Delante del nombre de una copia de la otra.
const FUERA: &str = "../";

#[derive(Debug, Clone, Serialize, Deserialize)]
struct Hecha {
    /// Con qué nombre está allí. Casi siempre, el mismo.
    como: String,
    bytes: u64,
}

/// Lo que se recuerda, en `segunda.json`. Fuera de la base: tiene que valer cuando la base falle.
#[derive(Debug, Clone, Serialize, Deserialize)]
struct Anotado {
    ruta: String,
    marca: String,
    /// Las que ha puesto esta app. Son las únicas que se atreve a borrar.
    hechas: BTreeMap<String, Hecha>,
}

#[derive(Debug, Clone, Copy, PartialEq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum Clase {
    SinElegir,
    Copiando,
    AlDia,
    /// La carpeta no está. Se pondrá al día cuando vuelva.
    NoDisponible,
    Fallo,
}

#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct Estado {
    clase: Clase,
    ruta: Option<String>,
    detalle: Option<Texto>,
    /// La fecha de la copia más nueva que hay allí.
    ultima: Option<String>,
    cuantas: usize,
}

pub struct Segunda {
    datos: PathBuf,
    /// Se retiene mientras se copia. Por eso el estado va aparte: preguntar cómo va no puede esperar a un USB lento.
    anotado: Mutex<Option<Anotado>>,
    estado: Mutex<Estado>,
    tienda: bool,
}

fn tomar<T>(m: &Mutex<T>) -> MutexGuard<'_, T> {
    m.lock().unwrap_or_else(|e| e.into_inner())
}

impl Segunda {
    pub fn abrir(datos: &Path, tienda: bool) -> Self {
        let leido = match fs::read(datos.join("segunda.json")) {
            Ok(bytes) => serde_json::from_slice(&bytes).map(Some).map_err(|_| ()),
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(None),
            Err(_) => Err(()),
        };
        let anotado: Option<Anotado> = leido.clone().unwrap_or_default();
        let mut estado = describir(anotado.as_ref(), Clase::Copiando, None);
        if anotado.is_none() {
            estado.clase = Clase::SinElegir;
        }
        // Callarlo sería dejar de hacer copias sin decirlo.
        if leido.is_err() {
            estado.clase = Clase::Fallo;
            estado.detalle = Some(NoRecuerdoCarpeta);
        }
        Segunda {
            datos: datos.to_path_buf(),
            anotado: Mutex::new(anotado),
            estado: Mutex::new(estado),
            tienda,
        }
    }

    pub fn estado(&self) -> Estado {
        tomar(&self.estado).clone()
    }

    fn principal(&self) -> PathBuf {
        self.datos.join("copias")
    }

    fn recordar(&self, anotado: &Anotado) -> Res<()> {
        let provisional = self.datos.join("segunda.tmp");
        let texto = serde_json::to_vec_pretty(anotado).map_err(|_| Fallo(CarpetaSinAnotar))?;
        fs::write(&provisional, texto)?;
        asentar(&provisional, &self.datos.join("segunda.json"))
    }

    fn id(&self) -> &'static str {
        if self.tienda {
            ID_TIENDA
        } else {
            ID
        }
    }

    fn es_la_marcada(&self, anotado: &Anotado) -> bool {
        leer_marca(Path::new(&anotado.ruta), self.id()).as_ref() == Some(&anotado.marca)
    }

    /// Donde copia la Lumbre de la web, si `ruta` es la de la tienda y está dentro.
    fn la_de_la_otra<'a>(&self, ruta: &'a Path) -> Option<&'a Path> {
        let fuera = ruta.parent()?;
        (self.tienda && ruta.ends_with(DENTRO) && leer_marca(fuera, ID).is_some()).then_some(fuera)
    }

    /// Si esa carpeta puede ser la segunda. Devuelve su ruta entera, que puede no estar creada todavía.
    pub fn revisar(&self, ruta: &Path) -> Res<String> {
        // Lo que se devolvió antes, que ahora vuelve confirmado.
        let ruta = match self.la_de_la_otra(ruta) {
            Some(fuera) if !ruta.exists() => fuera,
            _ => ruta,
        };
        let mut entera = ruta.canonicalize().map_err(|_| Fallo(CarpetaNoSeAbre))?;
        if !entera.is_dir() {
            return fallo(NoEsCarpeta);
        }
        let datos = self.datos.canonicalize()?;
        // También la de otra Lumbre: mezclaría las copias de las dos.
        let de_lumbre = [Some(entera.as_path()), entera.parent()]
            .into_iter()
            .flatten()
            .any(|c| c.join("lumbre.db").exists());
        if entera.starts_with(&datos) || de_lumbre || es_la_misma(&entera, &self.principal()) {
            return fallo(CarpetaDeLumbre);
        }
        if self.tienda && leer_marca(&entera, ID).is_some() {
            entera.push(DENTRO);
        }
        match sin_prefijo(&entera).to_str() {
            Some(texto) => Ok(texto.to_string()),
            None => fallo(CarpetaConLetrasRaras),
        }
    }

    pub fn usar(&self, ruta: &Path) -> Res<()> {
        let ruta = self.revisar(ruta)?;
        if self.la_de_la_otra(Path::new(&ruta)).is_some() {
            fs::create_dir_all(&ruta).map_err(|e| Fallo(NoPuedoEscribir(e.to_string())))?;
        }
        let marca = marcar(Path::new(&ruta), self.id())?;
        let mut anotado = tomar(&self.anotado);
        let nuevo = match anotado.take() {
            // La misma de antes: lo que ya se puso sigue siendo suyo.
            Some(a) if a.marca == marca => Anotado { ruta, ..a },
            _ => Anotado {
                ruta,
                marca,
                hechas: BTreeMap::new(),
            },
        };
        self.recordar(&nuevo)?;
        *tomar(&self.estado) = describir(Some(&nuevo), Clase::Copiando, None);
        *anotado = Some(nuevo);
        Ok(())
    }

    /// Lo que haya en la carpeta se queda donde está.
    pub fn dejar(&self) -> Res<()> {
        let mut anotado = tomar(&self.anotado);
        match fs::remove_file(self.datos.join("segunda.json")) {
            Err(e) if e.kind() != std::io::ErrorKind::NotFound => return Err(e.into()),
            _ => *anotado = None,
        }
        *tomar(&self.estado) = describir(None, Clase::SinElegir, None);
        Ok(())
    }

    /// Lleva allí las copias que falten y quita las que sobren. Devuelve si el estado ha cambiado.
    pub fn poner_al_dia(&self) -> bool {
        let antes = self.estado();
        let mut guardado = tomar(&self.anotado);
        let Some(anotado) = guardado.as_mut() else {
            return false;
        };
        let hecho = self.llevar(anotado);
        let (clase, detalle) = match hecho {
            Ok(()) => (Clase::AlDia, None),
            // Un USB que se quita a mitad falla de mil maneras: lo que importa es que ya no está.
            Err(_) if !self.es_la_marcada(anotado) => (Clase::NoDisponible, None),
            Err(e) => (Clase::Fallo, Some(e.0)),
        };
        let ahora = describir(Some(anotado), clase, detalle);
        let cambia = ahora != antes;
        *tomar(&self.estado) = ahora;
        cambia
    }

    fn llevar(&self, anotado: &mut Anotado) -> Res<()> {
        if !self.es_la_marcada(anotado) {
            return fallo(CarpetaNoEsta);
        }
        let alli = PathBuf::from(&anotado.ruta);
        limpiar_provisionales(&alli);
        let mut primero = None;
        // De la más nueva a la más vieja: si algo se corta, lo que ha llegado es lo que más vale.
        let copias = listar_en(&self.principal())?;
        for copia in &copias {
            let hecha = anotado.hechas.get(&copia.nombre);
            let sigue = hecha.is_some_and(|h| {
                fs::metadata(alli.join(&h.como)).is_ok_and(|m| m.len() == h.bytes)
            });
            if sigue {
                continue;
            }
            match llevar_una(&self.principal().join(&copia.nombre), &alli, &copia.nombre) {
                Ok(hecha) => {
                    anotado.hechas.insert(copia.nombre.clone(), hecha);
                    self.recordar(anotado)?;
                }
                Err(e) if !self.es_la_marcada(anotado) => return Err(e),
                // Una que falle no impide llevar las demás.
                Err(e) => drop(primero.get_or_insert(e)),
            }
        }
        if let Some(e) = primero {
            return Err(e);
        }
        self.podar(anotado, &alli)
    }

    /// La misma regla que la principal, y solo con lo que ha puesto esta app.
    fn podar(&self, anotado: &mut Anotado, alli: &Path) -> Res<()> {
        for tipo in SE_RENUEVAN {
            let suyas = anotado.hechas.keys().filter(|n| es_de(n, tipo));
            let sobran: Vec<String> = suyas.rev().skip(CONSERVAR).cloned().collect();
            for nombre in sobran {
                let ruta = alli.join(&anotado.hechas[&nombre].como);
                if ruta.exists() && es_nuestra(&ruta, anotado.hechas[&nombre].bytes) {
                    fs::remove_file(&ruta)?;
                }
                anotado.hechas.remove(&nombre);
                self.recordar(anotado)?;
            }
        }
        Ok(())
    }

    /// Las que hay allí ahora mismo, también las de otro ordenador: para restaurar en uno nuevo.
    pub fn listar(&self) -> Res<Vec<Copia>> {
        match self.carpeta_a_mano()? {
            Some(ruta) => {
                let mut copias = listar_en(&ruta)?;
                // Las de la Lumbre de la web sirven para restaurar, pero ni se cambian ni se borran.
                for c in self.la_de_la_otra(&ruta).map_or(Ok(vec![]), listar_en)? {
                    if !copias
                        .iter()
                        .any(|x| (&x.nombre, x.bytes) == (&c.nombre, c.bytes))
                    {
                        copias.push(Copia {
                            nombre: format!("{FUERA}{}", c.nombre),
                            ..c
                        });
                    }
                }
                copias.sort_by(|a, b| b.fecha.cmp(&a.fecha));
                Ok(copias)
            }
            None => Ok(vec![]),
        }
    }

    pub fn leer(&self, nombre: &str) -> Res<Vec<u8>> {
        match self.carpeta_a_mano()? {
            Some(ruta) if self.listar()?.iter().any(|c| c.nombre == nombre) => {
                Ok(match (nombre.strip_prefix(FUERA), ruta.parent()) {
                    (Some(suya), Some(fuera)) => fs::read(fuera.join(suya))?,
                    _ => fs::read(ruta.join(nombre))?,
                })
            }
            _ => fallo(CopiaNoEsta),
        }
    }

    // No espera a que acabe de copiarse: la ruta sale del estado, y la marca, de lo anotado en el disco.
    fn carpeta_a_mano(&self) -> Res<Option<PathBuf>> {
        let Ok(bytes) = fs::read(self.datos.join("segunda.json")) else {
            return Ok(None);
        };
        let anotado: Option<Anotado> = serde_json::from_slice(&bytes).ok();
        Ok(anotado
            .filter(|a| self.es_la_marcada(a))
            .map(|a| a.ruta.into()))
    }
}

fn describir(anotado: Option<&Anotado>, clase: Clase, detalle: Option<Texto>) -> Estado {
    let hechas = anotado.map(|a| &a.hechas);
    Estado {
        clase,
        detalle,
        ruta: anotado.map(|a| a.ruta.clone()),
        ultima: hechas.and_then(|h| {
            h.keys()
                .filter_map(|n| Some(super::partes(n)?.1.to_string()))
                .max()
        }),
        cuantas: hechas.map_or(0, BTreeMap::len),
    }
}

/// Windows devuelve las rutas enteras como `\\?\C:\…`, que en pantalla no se entiende.
fn sin_prefijo(ruta: &Path) -> &Path {
    match ruta.to_str().and_then(|t| t.strip_prefix(r"\\?\")) {
        Some(corta) if !corta.starts_with("UNC") => Path::new(corta),
        _ => ruta,
    }
}

fn es_la_misma(a: &Path, b: &Path) -> bool {
    #[cfg(unix)]
    {
        use std::os::unix::fs::MetadataExt;
        if let (Ok(a), Ok(b)) = (fs::metadata(a), fs::metadata(b)) {
            return (a.dev(), a.ino()) == (b.dev(), b.ino());
        }
    }
    a.canonicalize().ok() == b.canonicalize().ok()
}

fn leer_marca(carpeta: &Path, de: &str) -> Option<String> {
    let texto = fs::read_to_string(carpeta.join(MARCA)).ok()?;
    let id = texto.lines().find_map(|l| l.strip_prefix(de))?.trim();
    (id.len() == 32).then(|| id.to_string())
}

/// Pone la marca, o lee la que ya hubiera. De paso se sabe si ahí se puede escribir.
fn marcar(carpeta: &Path, de: &str) -> Res<String> {
    if let Some(id) = leer_marca(carpeta, de) {
        return Ok(id);
    }
    if [ID, ID_TIENDA]
        .iter()
        .any(|otro| leer_marca(carpeta, otro).is_some())
    {
        return fallo(CarpetaDeLaOtraLumbre);
    }
    let id = Almacen::clave_al_azar()?;
    let texto = format!("{AvisoEnLaCarpeta}\n{de}{id}\n");
    File::options()
        .write(true)
        .create_new(true)
        .open(carpeta.join(MARCA))
        .and_then(|mut f| {
            f.write_all(texto.as_bytes())?;
            f.sync_all()
        })
        .map_err(|e| Fallo(NoPuedoEscribir(e.to_string())))?;
    Ok(id)
}

fn provisional(destino: &Path) -> PathBuf {
    let mut nombre = destino.as_os_str().to_owned();
    nombre.push(".tmp");
    nombre.into()
}

/// Solo los nuestros, por su nombre exacto.
fn limpiar_provisionales(carpeta: &Path) {
    for entrada in fs::read_dir(carpeta).into_iter().flatten().flatten() {
        let nombre = entrada.file_name().to_string_lossy().into_owned();
        if nombre
            .strip_suffix(".tmp")
            .is_some_and(|n| super::partes(n).is_some())
        {
            let _ = fs::remove_file(entrada.path());
        }
    }
}

fn es_de(nombre: &str, tipo: &str) -> bool {
    super::partes(nombre).is_some_and(|(t, _)| t == tipo)
}

/// Antes de borrar: sigue siendo la base de datos que se puso, y no otra cosa con el mismo nombre.
fn es_nuestra(ruta: &Path, bytes: u64) -> bool {
    fs::metadata(ruta).is_ok_and(|m| m.is_file() && m.len() == bytes)
        && super::base::leer_version(ruta, usize::MAX).is_ok()
}

/// Escribe con otro nombre, lo vuelve a leer, comprueba que es igual y que se abre, y solo entonces le da el suyo.
fn llevar_una(origen: &Path, alli: &Path, nombre: &str) -> Res<Hecha> {
    let bytes = fs::read(origen)?;
    let hecha = |como: String| Hecha {
        como,
        bytes: bytes.len() as u64,
    };
    let mut destino = alli.join(nombre);
    if destino.exists() {
        // Ya estaba, de cuando se usó antes esta carpeta. Si es de otro ordenador, no se pisa.
        if fs::read(&destino)? == bytes {
            return Ok(hecha(nombre.into()));
        }
        destino = super::libre(alli, nombre.trim_end_matches(".db"), ".db");
    }
    let provisional = provisional(&destino);
    let escribir = || -> Res<()> {
        let mut archivo = File::create(&provisional)?;
        // En un USB no hay permisos: no es motivo para no copiar.
        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            let _ = archivo.set_permissions(fs::Permissions::from_mode(0o600));
        }
        archivo.write_all(&bytes)?;
        archivo.sync_all()?;
        drop(archivo);
        let vuelta = fs::read(&provisional)?;
        if vuelta != bytes {
            return fallo(LoEscritoNoCoincide);
        }
        abrir_bytes(&vuelta, super::base::MIGRACIONES.len()).map_err(|p| {
            Fallo(CopiaNoSeAbre {
                nombre: nombre.into(),
                motivo: Box::new(p.detalle),
            })
        })?;
        fs::rename(&provisional, &destino)?;
        // En algunos discos no se puede pedir esto a una carpeta: el archivo ya está entero.
        #[cfg(unix)]
        let _ = File::open(alli).and_then(|c| c.sync_all());
        Ok(())
    };
    if let Err(e) = escribir() {
        let _ = fs::remove_file(&provisional);
        return Err(e);
    }
    let como = destino.file_name().unwrap_or_default().to_string_lossy();
    Ok(hecha(como.into_owned()))
}

/// El hilo que lleva las copias: al abrir, cada vez que se hace una y, si la carpeta no estaba, hasta que vuelva.
pub fn vigilar(segunda: &Segunda, timbre: &Receiver<()>, al_cambiar: impl Fn()) {
    // Que no compita con el arranque.
    std::thread::sleep(Duration::from_secs(2));
    loop {
        if segunda.poner_al_dia() {
            al_cambiar();
        }
        let espera = match segunda.estado().clase {
            Clase::NoDisponible => 60,
            Clase::Fallo => 600,
            _ => 24 * 3600,
        };
        match timbre.recv_timeout(Duration::from_secs(espera)) {
            // Varias seguidas se llevan de una vez.
            Ok(()) => while timbre.try_recv().is_ok() {},
            Err(RecvTimeoutError::Timeout) => {}
            Err(RecvTimeoutError::Disconnected) => return,
        }
    }
}
