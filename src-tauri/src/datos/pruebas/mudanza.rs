//! El paso de la Lumbre de la web a la de la tienda. La vieja y la nueva son dos carpetas temporales.

use super::super::mudanza::{nota, nota_vista, Nota};
use super::*;
use segunda::Segunda;
use std::{collections::BTreeMap, time::SystemTime};

pub(super) struct Paso {
    pub(super) vieja: Prueba,
    pub(super) nueva: Prueba,
}
impl Paso {
    /// La de la web, con todo dentro y ya cerrada. Devuelve también lo que tenía.
    pub(super) fn con_datos() -> (Self, String) {
        let paso = Paso {
            vieja: Prueba::nueva(),
            nueva: Prueba::nueva(),
        };
        let mut a = paso.vieja.abrir();
        llenar(&mut a);
        a.copia_a_mano().unwrap();
        let antes = todo(&a);
        drop(a);
        let en = |que: &str| paso.vieja.carpeta.join(que);
        for carpeta in ["apartadas", "google"] {
            fs::create_dir(en(carpeta)).unwrap();
        }
        fs::write(en("apartadas/lumbre-2026-01-01.db"), "una dañada").unwrap();
        fs::write(en("google/abc.ics"), "BEGIN:VCALENDAR").unwrap();
        fs::write(
            en("segunda.json"),
            r#"{"ruta":"E:\\Copias","marca":"x","hechas":{}}"#,
        )
        .unwrap();
        (paso, antes)
    }
    fn abrir(&self) -> Almacen {
        self.abrir_con(MIGRACIONES)
    }
    fn abrir_con(&self, migraciones: &'static [&'static str]) -> Almacen {
        self.abrir_como(migraciones, false)
    }
    /// Como la de la tienda: sin permiso no guarda nada.
    pub(super) fn abrir_pidiendo(&self) -> Almacen {
        self.abrir_como(MIGRACIONES, true)
    }
    fn abrir_como(&self, migraciones: &'static [&'static str], pide: bool) -> Almacen {
        let ahora = self.nueva.ahora.clone();
        let reloj = Box::new(move || Ok(ahora.lock().unwrap().clone()));
        let vieja = Some(self.vieja.carpeta.clone());
        Almacen::abrir_con(
            &self.nueva.carpeta,
            vieja,
            reloj,
            migraciones,
            "1.0.0",
            pide,
        )
    }
    /// Prepara la carpeta como al abrir y corta la mudanza en ese paso. Dice si ha llegado al final.
    fn cortar(&self, en: usize) -> bool {
        fs::create_dir_all(self.nueva.carpeta.join("copias")).unwrap();
        let m = Mudanza {
            vieja: &self.vieja.carpeta,
            nueva: &self.nueva.carpeta,
            maxima: MIGRACIONES.len(),
            corte: std::cell::Cell::new(Some(en)),
        };
        m.hacer().is_ok()
    }
    fn obra(&self) -> PathBuf {
        self.nueva.carpeta.join("mudanza-de-lumbre")
    }
}

/// Cada archivo, con lo que tiene dentro y cuándo se cambió.
pub(super) fn foto(carpeta: &Path) -> BTreeMap<PathBuf, (Vec<u8>, SystemTime)> {
    let mut todo = BTreeMap::new();
    for e in fs::read_dir(carpeta).unwrap().map(Result::unwrap) {
        if e.path().is_dir() {
            todo.extend(foto(&e.path()));
        } else {
            let cuando = e.metadata().unwrap().modified().unwrap();
            todo.insert(e.path(), (fs::read(e.path()).unwrap(), cuando));
        }
    }
    todo
}

#[test]
fn trae_todo_y_no_toca_lo_de_la_otra() {
    let (p, antes) = Paso::con_datos();
    let original = foto(&p.vieja.carpeta);
    let mut a = p.abrir();
    assert_eq!(clase(&a), None);
    assert_eq!(todo(&a), antes);
    assert_eq!(p.nueva.copias(), p.vieja.copias());
    for copia in p.vieja.copias() {
        let en = |c: &Prueba| fs::read(c.carpeta.join("copias").join(&copia)).unwrap();
        assert_eq!(en(&p.nueva), en(&p.vieja), "{copia}");
    }
    let nueva = |que: &str| p.nueva.carpeta.join(que);
    assert!(nueva("apartadas/lumbre-2026-01-01.db").exists());
    // Ni la segunda carpeta ni lo descargado de Google: aquí hay que volver a elegir y a conectar.
    assert!(!nueva("segunda.json").exists() && !nueva("google").exists());
    assert!(!p.obra().exists());
    assert_eq!(foto(&p.vieja.carpeta), original);

    // Desde aquí van por separado, y quitar la otra no toca esta.
    a.escribir(|tx| borrar(tx, 1)).unwrap();
    let ahora = todo(&a);
    drop(a);
    assert_eq!(foto(&p.vieja.carpeta), original);
    fs::remove_dir_all(&p.vieja.carpeta).unwrap();
    assert_eq!(todo(&p.abrir()), ahora);
}

#[test]
fn si_la_nueva_ya_tiene_datos_nunca_se_pisan() {
    let (p, antes) = Paso::con_datos();
    let mut a = p.nueva.abrir();
    a.escribir(|tx| crear(tx, &nuevo("Solo de aquí", "si_no")))
        .unwrap();
    let suyo = todo(&a);
    drop(a);
    let a = p.abrir();
    assert_eq!(todo(&a), suyo);
    assert_ne!(suyo, antes);
    assert_eq!(nota(&p.nueva.carpeta), None);
    // Tampoco si le falta la base y quedan sus copias: se ofrecen las suyas.
    drop(a);
    fs::remove_file(p.nueva.db()).unwrap();
    let copias = p.nueva.copias();
    let a = p.abrir();
    assert_eq!(clase(&a), Some(Falta));
    assert_eq!(p.nueva.copias(), copias);
    assert_eq!(a.listar_copias().unwrap().len(), copias.len());
}

#[test]
fn sin_nada_que_traer_empieza_vacia_y_no_avisa() {
    let p = Paso {
        vieja: Prueba::nueva(),
        nueva: Prueba::nueva(),
    };
    fs::remove_dir_all(&p.vieja.carpeta).unwrap();
    let a = p.abrir();
    assert_eq!(clase(&a), None);
    assert!(!todo(&a).contains("Gimnasio"));
    assert_eq!(nota(&p.nueva.carpeta), None);
    assert!(!p.vieja.carpeta.exists(), "no la crea");
}

#[test]
fn se_corte_donde_se_corte_no_queda_nada_a_medias() {
    let mut pasos = 0;
    loop {
        let (p, antes) = Paso::con_datos();
        let original = foto(&p.vieja.carpeta);
        let acaba = p.cortar(pasos + 1);
        if p.nueva.db().exists() {
            // La base entra la última: si está, está todo.
            assert_eq!(p.nueva.copias(), p.vieja.copias(), "paso {pasos}");
            assert_eq!(todo(&p.nueva.abrir()), antes, "paso {pasos}");
        }
        assert_eq!(foto(&p.vieja.carpeta), original, "paso {pasos}");
        let a = p.abrir();
        assert_eq!(clase(&a), None, "paso {pasos}");
        assert_eq!(todo(&a), antes, "paso {pasos}");
        assert_eq!(p.nueva.copias(), p.vieja.copias(), "paso {pasos}");
        assert!(!p.obra().exists(), "paso {pasos}");
        assert!(nota(&p.nueva.carpeta).is_some(), "paso {pasos}");
        assert_eq!(foto(&p.vieja.carpeta), original, "paso {pasos}");
        if acaba {
            break;
        }
        pasos += 1;
    }
    assert!(pasos > 15, "solo ha cortado en {pasos}");
}

/// Se corta y, antes de volver a abrirla, desaparece la otra: es el único caso en que podría perderse algo.
#[test]
fn si_tras_el_corte_ya_no_esta_la_otra_no_se_tira_lo_copiado() {
    let (mut enteras, mut apartadas) = (0, 0);
    for paso in 1.. {
        let (p, antes) = Paso::con_datos();
        let acaba = p.cortar(paso);
        let entera = p.obra().join("entera").exists() || p.nueva.db().exists();
        let con_base = p.obra().join("original/lumbre.db").exists();
        fs::remove_dir_all(&p.vieja.carpeta).unwrap();
        let a = p.abrir();
        if entera {
            assert_eq!(todo(&a), antes, "paso {paso}");
            enteras += 1;
        } else if con_base {
            let guardada = p.nueva.carpeta.join("apartadas/mudanza/original/lumbre.db");
            assert!(guardada.exists(), "paso {paso}");
            apartadas += 1;
        }
        if acaba {
            break;
        }
    }
    assert!(enteras > 3 && apartadas > 3, "{enteras} y {apartadas}");
}

/// Un cambio a medio guardar cuando mataron a la otra: el diario viaja con la base y se deshace en la copia.
#[test]
fn viene_con_su_diario_y_deshace_lo_que_quedo_a_medias() {
    let (p, antes) = Paso::con_datos();
    let viva = Connection::open(p.vieja.db()).unwrap();
    viva.execute_batch(
        "PRAGMA cache_size = 1; BEGIN; UPDATE habito SET nombre = 'a medias';
         WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 3000)
         INSERT INTO ajuste SELECT 'relleno.' || i, hex(randomblob(100)) FROM n;",
    )
    .unwrap();
    // Lo que habría en el disco si se fuera la luz ahora.
    let en = |de: &Path, que: &str| fs::read(de.join(que)).unwrap();
    let (rota, diario) = (
        en(&p.vieja.carpeta, "lumbre.db"),
        en(&p.vieja.carpeta, "lumbre.db-journal"),
    );
    viva.execute_batch("ROLLBACK").unwrap();
    drop(viva);
    assert_ne!(rota, en(&p.vieja.carpeta, "lumbre.db"));
    fs::write(p.vieja.db(), &rota).unwrap();
    fs::write(p.vieja.carpeta.join("lumbre.db-journal"), &diario).unwrap();

    let original = foto(&p.vieja.carpeta);
    let a = p.abrir();
    assert_eq!(clase(&a), None);
    assert_eq!(todo(&a), antes);
    assert_eq!(foto(&p.vieja.carpeta), original, "el suyo sigue ahí");
    assert!(!p.nueva.carpeta.join("lumbre.db-journal").exists());
}

#[test]
fn con_la_otra_abierta_pide_cerrarla_y_luego_sigue() {
    let (p, antes) = Paso::con_datos();
    let otra = p.vieja.abrir();
    let mut a = p.abrir();
    assert_eq!(clase(&a), Some(OtraAbierta));
    assert!(!p.nueva.db().exists() && !p.obra().exists());
    assert!(a.escribir(|tx| borrar(tx, 1)).is_err());
    a.reintentar("1.0.0");
    assert_eq!(clase(&a), Some(OtraAbierta));
    drop(otra);
    a.reintentar("1.0.0");
    assert_eq!(clase(&a), None);
    assert_eq!(todo(&a), antes);
    // Con los datos ya abiertos, reintentar no hace nada.
    a.escribir(|tx| borrar(tx, 1)).unwrap();
    let ahora = todo(&a);
    a.reintentar("1.0.0");
    assert_eq!(todo(&a), ahora);
}

#[test]
fn si_la_base_de_la_otra_no_sirve_no_se_copia_y_se_puede_recuperar() {
    let (p, antes) = Paso::con_datos();
    let buena = fs::read(p.vieja.db()).unwrap();
    for (mala, que) in [("rota".as_bytes().to_vec(), Danada), (vec![], Danada)] {
        fs::write(p.vieja.db(), mala).unwrap();
        let original = foto(&p.vieja.carpeta);
        let a = p.abrir();
        assert_eq!(clase(&a), Some(que));
        assert!(!p.nueva.db().exists() && !p.obra().exists());
        assert!(p.nueva.copias().is_empty());
        assert_eq!(a.listar_copias().unwrap().len(), p.vieja.copias().len());
        assert_eq!(foto(&p.vieja.carpeta), original);
    }
    // Arreglada allí, viene la próxima vez.
    fs::write(p.vieja.db(), &buena).unwrap();
    assert_eq!(todo(&p.abrir()), antes);
}

#[test]
fn con_la_otra_danada_se_restaura_una_copia_suya_aqui() {
    let (p, antes) = Paso::con_datos();
    fs::write(p.vieja.db(), "rota").unwrap();
    let original = foto(&p.vieja.carpeta);
    let mut a = p.abrir();
    let copia = p.vieja.copias().remove(0);
    assert!(copia.starts_with("a-mano"));
    a.restaurar(&copia).unwrap();
    assert_eq!(todo(&a), antes);
    // Sus copias también vienen, y desde ahora se ofrecen las de aquí.
    for suya in p.vieja.copias() {
        assert!(p.nueva.copias().contains(&suya), "{suya}");
    }
    assert_eq!(a.listar_copias().unwrap().len(), p.nueva.copias().len());
    drop(a);
    assert_eq!(todo(&p.abrir()), antes);
    assert_eq!(foto(&p.vieja.carpeta), original);
}

#[test]
fn con_la_otra_mas_nueva_lo_dice_y_no_copia_nada() {
    let (p, _) = Paso::con_datos();
    let a = p.abrir_con(&MIGRACIONES[..MIGRACIONES.len() - 1]);
    assert_eq!(clase(&a), Some(MasNueva));
    assert!(!p.nueva.db().exists() && !p.obra().exists());
}

#[test]
fn con_copias_pero_sin_base_en_la_otra_se_ofrecen_aqui() {
    let (p, antes) = Paso::con_datos();
    fs::remove_file(p.vieja.db()).unwrap();
    let mut a = p.abrir();
    assert_eq!(clase(&a), Some(Falta));
    assert_eq!(p.nueva.copias(), p.vieja.copias());
    let copia = p.nueva.copias().remove(0);
    a.restaurar(&copia).unwrap();
    assert_eq!(todo(&a), antes);
}

/// La 0.5.1, la 0.6.0 y la 1.0.0 guardan igual; solo cambia hasta qué migración llega cada una.
#[test]
fn vienen_tambien_de_versiones_anteriores() {
    for hasta in 1..MIGRACIONES.len() {
        let p = Paso {
            vieja: Prueba::nueva(),
            nueva: Prueba::nueva(),
        };
        let mut a = p.vieja.abrir_version(&MIGRACIONES[..hasta], "0.5.1");
        a.escribir(|tx| {
            Ok(tx.execute_batch(
                "INSERT INTO habito (nombre, tipo, color, orden) VALUES ('Antiguo', 'si_no', 'coral', 1)",
            )?)
        })
        .unwrap();
        drop(a);
        let original = foto(&p.vieja.carpeta);
        let a = p.abrir();
        assert_eq!(clase(&a), None, "desde {hasta}");
        assert!(todo(&a).contains("Antiguo"), "desde {hasta}");
        let previa = |c: &String| c.starts_with("antes-de-migrar");
        assert!(p.nueva.copias().iter().any(previa), "desde {hasta}");
        assert_eq!(foto(&p.vieja.carpeta), original);
    }
}

#[cfg(unix)]
#[test]
fn si_algo_no_se_deja_leer_no_queda_nada_y_se_vuelve_a_intentar() {
    use std::os::unix::fs::PermissionsExt;
    let (p, antes) = Paso::con_datos();
    let copia = p
        .vieja
        .carpeta
        .join("copias")
        .join(p.vieja.copias().remove(0));
    let permisos = |modo| fs::set_permissions(&copia, fs::Permissions::from_mode(modo)).unwrap();
    permisos(0o000);
    assert_eq!(clase(&p.abrir()), Some(SinMudar));
    assert!(!p.nueva.db().exists() && !p.obra().exists() && p.nueva.copias().is_empty());
    permisos(0o600);
    assert_eq!(todo(&p.abrir()), antes);
}

#[test]
fn el_aviso_sale_hasta_que_se_lee() {
    let (p, _) = Paso::con_datos();
    drop(p.abrir());
    let esperada: Nota = serde_json::from_str(r#"{"vista":false,"segunda":"E:\\Copias"}"#).unwrap();
    assert_eq!(nota(&p.nueva.carpeta), Some(esperada));
    drop(p.abrir());
    assert!(nota(&p.nueva.carpeta).is_some());
    nota_vista(&p.nueva.carpeta).unwrap();
    assert_eq!(nota(&p.nueva.carpeta), None);
    drop(p.abrir());
    assert_eq!(nota(&p.nueva.carpeta), None);
}

// --- La segunda carpeta, con las dos versiones

/// La misma carpeta elegida en las dos: cada una en su sitio, y ninguna borra lo de la otra.
#[test]
fn las_dos_versiones_no_comparten_segunda_carpeta() {
    let (d, web_almacen, web) = DosCarpetas::nuevas();
    web.poner_al_dia();
    let suyas = d.alli();
    let p = Prueba::nueva();
    let mut a = p.abrir();
    llenar(&mut a);
    let s = Segunda::abrir(&p.carpeta, true);
    let ruta = s.revisar(&d.usb).unwrap();
    assert!(ruta.ends_with("Lumbre Store"), "{ruta}");
    assert_eq!(d.alli(), suyas, "revisar no crea nada");
    s.usar(Path::new(&ruta)).unwrap();
    for dia in 1..=20 {
        p.es(&format!("2027-01-{dia:02}"));
        a.copia_diaria();
        s.poner_al_dia();
    }
    assert_eq!(clase_de(&s), Clase::AlDia);
    // La de la web sigue con lo suyo, y poda solo lo suyo.
    drop(web_almacen);
    let mut web_almacen = d.p.abrir();
    for dia in 1..=20 {
        d.p.es(&format!("2027-02-{dia:02}"));
        web_almacen.copia_diaria();
        web.poner_al_dia();
    }
    let en_la_nuestra = |mes: &str| {
        fs::read_dir(&ruta)
            .unwrap()
            .filter(|e| {
                let n = e.as_ref().unwrap().file_name();
                n.to_string_lossy().starts_with(&format!("diaria-{mes}"))
            })
            .count()
    };
    assert_eq!(
        (en_la_nuestra("2027-01"), en_la_nuestra("2027-02")),
        (14, 0)
    );
    let en_la_suya = d.alli();
    let de = |mes: &str| en_la_suya.iter().filter(|n| n.contains(mes)).count();
    assert_eq!((de("diaria-2027-02"), de("diaria-2027-01")), (14, 0));

    // Desde la tienda se ven también las suyas, para restaurarlas.
    let nombre = "../diaria-2027-02-20.db";
    assert!(s.listar().unwrap().iter().any(|c| c.nombre == nombre));
    assert_eq!(
        s.leer(nombre).unwrap(),
        fs::read(d.usb.join("diaria-2027-02-20.db")).unwrap()
    );
    for mal in [
        "../lumbre-copias.txt",
        "../../lumbre.db",
        "../diaria-1999-01-01.db",
    ] {
        assert!(s.leer(mal).is_err(), "{mal}");
    }
    // Volver a elegirla lleva al mismo sitio, también desde la ventana.
    assert_eq!(s.revisar(&d.usb).unwrap(), ruta);
    assert_eq!(s.revisar(Path::new(&ruta)).unwrap(), ruta);
}

#[test]
fn la_de_la_web_no_puede_usar_la_carpeta_de_la_tienda() {
    let (d, _a, web) = DosCarpetas::nuevas();
    let p = Prueba::nueva();
    let mut a = p.abrir();
    llenar(&mut a);
    let sitio = d.usb.join("nueva");
    fs::create_dir(&sitio).unwrap();
    let s = Segunda::abrir(&p.carpeta, true);
    let ruta = s.revisar(&sitio).unwrap();
    s.usar(Path::new(&ruta)).unwrap();
    s.poner_al_dia();
    let marca = fs::read(sitio.join("lumbre-copias.txt")).unwrap();
    assert!(web.usar(&sitio).is_err());
    assert_eq!(fs::read(sitio.join("lumbre-copias.txt")).unwrap(), marca);
    assert_eq!(clase_de(&s), Clase::AlDia);
}
