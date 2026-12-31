//! El único sitio desde el que se preparan otros programas. Lumbre no se lanza nunca a sí misma: si cada copia abriera
//! otra, se quedaría sin memoria el ordenador entero.

use crate::{
    datos::base::{fallo, Res},
    textos::Texto::NavegadorNoSeAbre,
};
use std::{env, path::Path, process::Command};

pub fn orden(programa: &str) -> Res<Command> {
    if es_esta(Path::new(programa)) {
        return fallo(NavegadorNoSeAbre);
    }
    Ok(Command::new(programa))
}

/// También a través de un enlace o de otra forma de escribir la ruta.
fn es_esta(programa: &Path) -> bool {
    match (programa.canonicalize(), env::current_exe()) {
        (Ok(suya), Ok(esta)) => esta.canonicalize().is_ok_and(|e| e == suya),
        _ => false,
    }
}

/// Un bucle que lanzaba el ejecutable de los tests sin esperar a que acabara dejó sin memoria el portátil. Ahora cada
/// copia ocupa un sitio, y la que no encuentra ninguno se cierra antes de hacer nada.
#[cfg(test)]
pub mod copias {
    use std::{
        env,
        fs::{self, File},
        io::Write,
        path::Path,
        process,
        sync::OnceLock,
    };

    const MAXIMO: usize = 4;

    /// El sitio se suelta solo al cerrar el archivo, también si matan el proceso.
    pub fn sitio(carpeta: &Path, maximo: usize) -> Option<File> {
        fs::create_dir_all(carpeta).ok()?;
        (0..maximo).find_map(|i| {
            let archivo = File::create(carpeta.join(i.to_string())).ok()?;
            archivo.try_lock().ok().map(|()| archivo)
        })
    }

    /// Lo primero de todo test que cree archivos.
    pub fn ocupar() {
        static MIO: OnceLock<File> = OnceLock::new();
        MIO.get_or_init(|| {
            sitio(&env::temp_dir().join("lumbre-copias-de-tests"), MAXIMO).unwrap_or_else(|| {
                // `eprintln!` se perdería: los tests guardan lo que se escribe con él.
                let _ = writeln!(
                    std::io::stderr(),
                    "Ya hay {MAXIMO} copias de los tests en marcha: esta se cierra."
                );
                process::exit(70)
            })
        });
    }
}

#[cfg(test)]
mod pruebas {
    use super::{copias, orden};
    use std::{env, fs, path::Path};

    #[test]
    fn nunca_se_lanza_a_si_misma() {
        let esta = env::current_exe().unwrap();
        assert!(orden(esta.to_str().unwrap()).is_err());
        let rodeo = esta
            .parent()
            .unwrap()
            .join(".")
            .join(esta.file_name().unwrap());
        assert!(orden(rodeo.to_str().unwrap()).is_err());
        assert!(orden("xdg-open").is_ok());
        assert!(
            orden("programa-que-no-existe").is_ok(),
            "eso se dice al lanzarlo"
        );
    }

    #[test]
    fn solo_se_preparan_programas_aqui() {
        fn mirar(carpeta: &Path, malos: &mut Vec<String>) {
            for a in fs::read_dir(carpeta).unwrap().map(|a| a.unwrap().path()) {
                if a.is_dir() {
                    mirar(&a, malos);
                } else if a.extension().is_some_and(|e| e == "rs") && !a.ends_with("procesos.rs") {
                    let texto = fs::read_to_string(&a).unwrap();
                    if ["Command::new", "current_exe", "current_binary", ".restart("]
                        .iter()
                        .any(|p| texto.contains(p))
                    {
                        malos.push(a.display().to_string());
                    }
                }
            }
        }
        let mut malos = vec![];
        mirar(
            &Path::new(env!("CARGO_MANIFEST_DIR")).join("src"),
            &mut malos,
        );
        assert!(malos.is_empty(), "usan procesos::orden: {malos:?}");
    }

    #[test]
    fn las_copias_de_los_tests_tienen_tope() {
        let carpeta = env::temp_dir().join(format!("lumbre-sitios-{}", std::process::id()));
        let mut dentro: Vec<_> = (0..3).map(|_| copias::sitio(&carpeta, 3)).collect();
        assert!(dentro.iter().all(Option::is_some));
        assert!(copias::sitio(&carpeta, 3).is_none(), "la cuarta no cabe");
        dentro.pop();
        assert!(
            copias::sitio(&carpeta, 3).is_some(),
            "al irse una, cabe otra"
        );
        drop(dentro);
        fs::remove_dir_all(&carpeta).unwrap();
    }
}
