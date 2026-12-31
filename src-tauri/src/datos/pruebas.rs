//! Todo ocurre en carpetas temporales: ningún test conoce la carpeta real.

use super::{base::ClaseProblema::*, habitos::*, hoy::*, *};
use super::{
    calendario::{Evento, Vacaciones},
    dinero::*,
    listas::{Campo, Elemento, Lista},
    objetivos::{Objetivo, Paso},
};
use std::{
    env, process,
    sync::{
        atomic::{AtomicU32, Ordering},
        Arc, Mutex,
    },
};

mod mudanza;
mod permiso;

struct Prueba {
    carpeta: PathBuf,
    ahora: Arc<Mutex<String>>,
}

impl Prueba {
    fn nueva() -> Self {
        crate::procesos::copias::ocupar();
        static N: AtomicU32 = AtomicU32::new(0);
        let n = N.fetch_add(1, Ordering::Relaxed);
        let carpeta = env::temp_dir().join(format!("lumbre-test-{}-{n}", process::id()));
        fs::create_dir_all(&carpeta).unwrap();
        let ahora = Arc::new(Mutex::new("2026-12-23T10-00-00".into()));
        Prueba { carpeta, ahora }
    }
    fn es(&self, dia: &str) {
        *self.ahora.lock().unwrap() = format!("{dia}T10-00-00");
    }
    fn abrir(&self) -> Almacen {
        self.abrir_con(MIGRACIONES)
    }
    fn abrir_con(&self, migraciones: &'static [&'static str]) -> Almacen {
        self.abrir_version(migraciones, "1.0.0")
    }
    fn abrir_version(&self, migraciones: &'static [&'static str], version: &str) -> Almacen {
        let ahora = self.ahora.clone();
        let reloj = Box::new(move || Ok(ahora.lock().unwrap().clone()));
        Almacen::abrir_con(&self.carpeta, None, reloj, migraciones, version, false)
    }
    fn db(&self) -> PathBuf {
        self.carpeta.join("lumbre.db")
    }
    fn copias(&self) -> Vec<String> {
        let mut nombres: Vec<String> = fs::read_dir(self.carpeta.join("copias"))
            .unwrap()
            .map(|e| e.unwrap().file_name().into_string().unwrap())
            .collect();
        nombres.sort();
        nombres
    }
}
impl Drop for Prueba {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(&self.carpeta);
    }
}

fn nuevo(nombre: &str, tipo: &str) -> Nuevo {
    Nuevo {
        tipo: tipo.into(),
        datos: Datos {
            nombre: nombre.into(),
            color: "coral".into(),
            unidad: "".into(),
            paso: 50,
            en_rueda: true,
            en_tarjeta: tipo == "contador" || tipo == "cantidad",
        },
        config: Config {
            desde: "2026-12-01".into(),
            activo: true,
            dias: 31,
            margen: 2,
            meta: 100,
        },
        registros: vec![("2026-12-01".into(), 100), ("2026-12-02".into(), 100)],
    }
}

fn pausa(desde: &str, hasta: Option<&str>) -> CambioPausas {
    CambioPausas {
        guardar: vec![Pausa {
            id: None,
            desde: desde.into(),
            hasta: hasta.map(Into::into),
            motivo: "viaje".into(),
            nota: "Sierra «norte»".into(),
        }],
        borrar: vec![],
    }
}

/// Un hábito de cada tipo, un cambio de configuración, un archivado y dos pausas, una abierta.
fn llenar(a: &mut Almacen) {
    a.escribir(|tx| {
        for (nombre, tipo) in [
            ("Gimnasio", "si_no"),
            ("Agua", "contador"),
            ("Sueño", "cantidad"),
            ("Bollería", "dejar"),
        ] {
            crear(tx, &nuevo(nombre, tipo))?;
        }
        marcar(tx, 3, "2026-12-20", 750)?;
        let mut config = nuevo("", "si_no").config;
        config.desde = "2026-12-15".into();
        config.activo = false;
        editar(
            tx,
            2,
            &Cambios {
                config: Some(config),
                ..Default::default()
            },
        )?;
        cambiar_pausas(tx, &pausa("2026-12-05", Some("2026-12-08")))?;
        no_hecho(tx, 1, "2026-12-22")?;
        cambiar_pausas(tx, &pausa("2026-12-22", None))?;
        llenar_hoy(tx)
    })
    .unwrap();
}

/// Dos tarjetas sueltas, una archivada; ánimo entero y a medias; pendientes con fecha, sin ella y hechos.
fn llenar_hoy(tx: &Transaction) -> Res<()> {
    crear_tarjeta(tx, &tarjeta("Café", false))?;
    crear_tarjeta(tx, &tarjeta("Peso", true))?;
    apuntar(tx, 1, "2026-12-21", Some(200))?;
    apuntar(tx, 1, "2026-12-22", Some(0))?;
    guardar_animo(tx, &animo("2026-12-21", Some(4), Some(2), "Día «raro»"))?;
    guardar_animo(tx, &animo("2026-12-22", None, Some(5), ""))?;
    guardar_pendientes(
        tx,
        &[
            pendiente("Dentista", Some("2026-12-30"), Some("16:30")),
            pendiente("Ordenar el trastero", None, None),
        ],
    )?;
    ajustar(tx, "bloque.rueda", Some("no"))?;
    llenar_fase_4(tx)
}

/// Eventos con y sin hora, dinero con y sin categoría, un límite que cambia y un objetivo a medias.
fn llenar_fase_4(tx: &Transaction) -> Res<()> {
    calendario::guardar(
        tx,
        &evento("Examen de Redes", "2027-01-18", Some(("10:00", 120))),
    )?;
    calendario::guardar(tx, &evento("Entrega «final»", "2027-01-15", None))?;
    guardar_categoria(tx, &categoria(None, "Ocio"))?;
    guardar_movimiento(tx, &movimiento(-1850, Some(1)))?;
    guardar_movimiento(tx, &movimiento(16000, None))?;
    poner_limite(
        tx,
        &Limite {
            desde: "2026-11-01".into(),
            centimos: Some(15000),
        },
    )?;
    poner_limite(
        tx,
        &Limite {
            desde: "2027-01-01".into(),
            centimos: None,
        },
    )?;
    objetivos::guardar(
        tx,
        &objetivo(
            "Aprobar",
            &[(None, "Primera evaluación", true), (None, "Segunda", false)],
        ),
    )?;
    Ok(())
}
fn evento(titulo: &str, fecha: &str, hora: Option<(&str, i64)>) -> Evento {
    Evento {
        id: None,
        titulo: titulo.into(),
        clase: "examen".into(),
        fecha: fecha.into(),
        hora: hora.map(|h| h.0.into()),
        minutos: hora.map(|h| h.1),
        nota: "".into(),
        tarea: None,
    }
}
fn categoria(id: Option<i64>, nombre: &str) -> Categoria {
    Categoria {
        id,
        nombre: nombre.into(),
        color: "rosa".into(),
        archivada: false,
    }
}
fn movimiento(centimos: i64, categoria_id: Option<i64>) -> Movimiento {
    Movimiento {
        id: None,
        fecha: "2026-12-20".into(),
        concepto: "Cena".into(),
        centimos,
        categoria_id,
    }
}
fn objetivo(nombre: &str, pasos: &[(Option<i64>, &str, bool)]) -> Objetivo {
    Objetivo {
        id: None,
        nombre: nombre.into(),
        color: "menta".into(),
        nota: "".into(),
        archivado: false,
        pasos: pasos
            .iter()
            .map(|(id, texto, hecho)| Paso {
                id: *id,
                texto: (*texto).into(),
                hecho: hecho.then(|| "2026-12-01".into()),
            })
            .collect(),
    }
}
fn tarjeta(nombre: &str, archivada: bool) -> DatosTarjeta {
    DatosTarjeta {
        nombre: nombre.into(),
        color: "arena".into(),
        unidad: "".into(),
        paso: 100,
        archivada,
    }
}
fn animo(fecha: &str, animo: Option<i64>, energia: Option<i64>, nota: &str) -> Animo {
    Animo {
        fecha: fecha.into(),
        animo,
        energia,
        nota: nota.into(),
    }
}
fn pendiente(texto: &str, fecha: Option<&str>, hora: Option<&str>) -> Pendiente {
    Pendiente {
        id: None,
        texto: texto.into(),
        fecha: fecha.map(Into::into),
        hora: hora.map(Into::into),
        hecho: None,
    }
}

/// Todo el contenido, en texto: dos bases son iguales si esto es igual.
fn todo(a: &Almacen) -> String {
    json::escribir(a.base().unwrap(), "").unwrap()
}
fn clase(a: &Almacen) -> Option<ClaseProblema> {
    a.conexion.as_ref().err().map(|p| p.problema)
}
fn version(a: &Almacen) -> usize {
    base::version(a.base().unwrap()).unwrap()
}
fn error<T>(r: Res<T>) -> String {
    r.err().expect("tenía que fallar").to_string()
}

// --- Esquema

#[test]
fn se_conserva_al_cerrar_y_abrir() {
    let p = Prueba::nueva();
    let mut a = p.abrir();
    llenar(&mut a);
    let antes = todo(&a);
    drop(a);
    assert_eq!(todo(&p.abrir()), antes);
}

#[test]
fn el_esquema_rechaza_lo_invalido() {
    let p = Prueba::nueva();
    let mut a = p.abrir();
    llenar(&mut a);
    let antes = todo(&a);
    let habito =
        |columna: &str, valor: &str| format!("UPDATE habito SET {columna} = {valor} WHERE id = 1");
    let config = |columna: &str, valor: &str| {
        format!("UPDATE habito_config SET {columna} = {valor} WHERE habito_id = 1")
    };
    let registro = |fecha: &str| format!("INSERT INTO registro VALUES (1, '{fecha}', 100)");
    let mut ordenes = vec![
        habito("tipo", "'otro'"),
        habito("nombre", "'   '"),
        habito("color", "'#ff8a78'"),
        habito("paso", "0"),
        habito("paso", "'mucho'"),
        config("margen", "3"),
        config("margen", "-1"),
        config("dias", "0"),
        config("dias", "128"),
        config("meta", "0"),
        config("meta", "7.5"),
        config("desde", "NULL"),
        "INSERT INTO registro VALUES (1, '2026-12-01', 100)".into(),
        "INSERT INTO registro VALUES (1, '2026-12-09', 0)".into(),
        "INSERT INTO registro VALUES (99, '2026-12-09', 100)".into(),
        "INSERT INTO habito_config VALUES (1, '2026-12-01', 1, 1, 1, 1)".into(),
        "INSERT INTO pausa (desde, hasta, motivo) VALUES ('2026-12-09', '2026-12-08', 'viaje')"
            .into(),
        "INSERT INTO pausa (desde, motivo) VALUES ('2026-12-09', 'pereza')".into(),
        // Un «sí o no» no puede ser tarjeta.
        habito("tarjeta", "1"),
        "INSERT INTO apunte VALUES (1, '2026-12-09', -1)".into(),
        "INSERT INTO apunte VALUES (99, '2026-12-09', 1)".into(),
        "INSERT INTO animo VALUES ('2026-12-09', 6, NULL, '')".into(),
        "INSERT INTO animo VALUES ('2026-12-09', NULL, NULL, '')".into(),
        "INSERT INTO animo VALUES ('2026-02-30', 3, 3, '')".into(),
        "INSERT INTO pendiente (texto) VALUES ('  ')".into(),
        "INSERT INTO pendiente (texto, hora) VALUES ('Sin día', '16:30')".into(),
        "INSERT INTO pendiente (texto, fecha, hora) VALUES ('x', '2026-12-09', '25:00')".into(),
        "INSERT INTO pendiente (texto, fecha, hora) VALUES ('x', '2026-12-09', '9:30')".into(),
        "INSERT INTO pendiente (texto, fecha, hora) VALUES ('x', '2026-12-09', 'now')".into(),
        "INSERT INTO evento (titulo, clase, fecha) VALUES ('x', 'fiesta', '2026-12-09')".into(),
        "INSERT INTO evento (titulo, clase, fecha) VALUES (' ', 'cita', '2026-12-09')".into(),
        "INSERT INTO evento (titulo, clase, fecha, hora) VALUES ('x', 'cita', '2026-12-09', '10:00')".into(),
        "INSERT INTO evento (titulo, clase, fecha, minutos) VALUES ('x', 'cita', '2026-12-09', 60)".into(),
        "INSERT INTO evento (titulo, clase, fecha, hora, minutos) VALUES ('x', 'cita', '2026-12-09', '24:00', 60)".into(),
        "INSERT INTO evento (titulo, clase, fecha, hora, minutos) VALUES ('x', 'cita', '2026-12-09', '10:00', 0)".into(),
        "INSERT INTO vacaciones (nombre, desde, hasta) VALUES (' ', '2026-12-09', '2026-12-10')".into(),
        "INSERT INTO vacaciones (nombre, desde, hasta) VALUES ('x', '2026-12-09', '2026-12-08')".into(),
        "INSERT INTO vacaciones (nombre, desde, hasta) VALUES ('x', '2026-02-30', '2026-12-08')".into(),
        "INSERT INTO vacaciones (nombre, desde) VALUES ('x', '2026-12-09')".into(),
        "INSERT INTO lista (nombre, icono, color, orden, creada, estado_pendiente, estado_hecho) VALUES (' ', 'cine', 'rosa', 1, '2026-12-09', 'a', 'b')".into(),
        "INSERT INTO lista (nombre, icono, color, orden, creada, estado_pendiente, estado_hecho) VALUES ('x', 'cine', '#fff', 1, '2026-12-09', 'a', 'b')".into(),
        "INSERT INTO lista (nombre, icono, color, orden, creada, estado_pendiente, estado_hecho) VALUES ('x', 'cine', 'rosa', 1, 'ayer', 'a', 'b')".into(),
        "INSERT INTO elemento (lista_id, nombre, orden, apuntado) VALUES (99, 'x', 1, '2026-12-09')".into(),
        "INSERT INTO movimiento (fecha, concepto, centimos) VALUES ('2026-12-09', 'x', 0)".into(),
        "INSERT INTO movimiento (fecha, concepto, centimos) VALUES ('2026-12-09', 'x', 1.5)".into(),
        "INSERT INTO movimiento (fecha, concepto, centimos, categoria_id) VALUES ('2026-12-09', 'x', 5, 99)".into(),
        "INSERT INTO categoria (nombre, color) VALUES ('a', 'ROSA')".into(),
        "INSERT INTO limite VALUES ('2026-12-02', 100)".into(),
        "INSERT INTO limite VALUES ('2026-12-01', 0)".into(),
        "INSERT INTO paso (objetivo_id, texto, orden) VALUES (99, 'x', 1)".into(),
    ];
    for fecha in [
        "2026-02-30",
        "2026-13-01",
        "2026-1-5",
        "23/12/2026",
        "2026-12-23 ",
        "2026-12-23T10:00",
        "now",
        "",
        "0001-01-01",
    ] {
        ordenes.push(registro(fecha));
    }
    for orden in ordenes {
        assert!(
            a.escribir(|tx| Ok(tx.execute(&orden, [])?)).is_err(),
            "ha aceptado: {orden}"
        );
    }
    assert_eq!(todo(&a), antes);
}

#[test]
fn borrar_un_habito_borra_lo_suyo_y_nada_mas() {
    let p = Prueba::nueva();
    let mut a = p.abrir();
    llenar(&mut a);
    a.escribir(|tx| borrar(tx, 1)).unwrap();
    let (habitos, pausas) = habitos::leer(a.base().unwrap()).unwrap();
    assert_eq!((habitos.len(), pausas.len()), (3, 2));
    let contar = |tabla: &str| -> i64 {
        let orden = format!("SELECT count(*) FROM {tabla} WHERE habito_id = 1");
        a.base()
            .unwrap()
            .query_row(&orden, [], |f| f.get(0))
            .unwrap()
    };
    assert_eq!(
        (
            contar("habito_config"),
            contar("registro"),
            contar("no_hecho")
        ),
        (0, 0, 0)
    );
}

#[test]
fn las_claves_foraneas_estan_activas_en_todas_las_conexiones() {
    let activas = |a: &Almacen| -> bool {
        a.base()
            .unwrap()
            .pragma_query_value(None, "foreign_keys", |f| f.get(0))
            .unwrap()
    };
    let p = Prueba::nueva();
    let mut a = p.abrir();
    assert!(activas(&a), "al crear");
    llenar(&mut a);
    let texto = todo(&a);
    a.importar(&texto).unwrap();
    assert!(activas(&a), "tras importar");
    a.restaurar("diaria-2026-12-23.db").unwrap();
    assert!(activas(&a), "tras restaurar");
    drop(a);
    assert!(activas(&p.abrir()), "al reabrir");
    assert!(activas(&p.abrir_con(CON_REHACER)), "tras migrar");
}

#[test]
fn un_cambio_a_medias_no_deja_rastro() {
    let p = Prueba::nueva();
    let mut a = p.abrir();
    let antes = todo(&a);
    let mut malo = nuevo("Leer", "si_no");
    malo.registros.push(("2026-02-30".into(), 100));
    assert!(a.escribir(|tx| crear(tx, &malo)).is_err());
    assert_eq!(todo(&a), antes);
}

#[test]
fn el_inicio_se_mueve_pero_sigue_siendo_el_primero() {
    let p = Prueba::nueva();
    let mut a = p.abrir();
    llenar(&mut a);
    let mut mover = |a_: &str| {
        let cambios = Cambios {
            inicio: Some(a_.into()),
            ..Default::default()
        };
        a.escribir(|tx| editar(tx, 2, &cambios))
    };
    mover("2026-11-01").unwrap();
    mover("2026-12-14").unwrap();
    assert!(mover("2026-12-15").is_err());
    assert!(mover("2026-12-16").is_err());
}

// --- Copias

#[test]
fn una_copia_al_dia_y_solo_las_14_ultimas() {
    let p = Prueba::nueva();
    let mut a = p.abrir();
    // Con la app siempre abierta: la copia sale con el primer cambio de cada día.
    for dia in 1..=20 {
        p.es(&format!("2027-01-{dia:02}"));
        for valor in [100, 200] {
            a.escribir(|tx| {
                if dia == 1 && valor == 100 {
                    crear(tx, &nuevo("Agua", "contador"))?;
                }
                marcar(tx, 1, &format!("2027-01-{dia:02}"), valor)
            })
            .unwrap();
        }
    }
    let esperadas: Vec<_> = (7..=20)
        .map(|d| format!("diaria-2027-01-{d:02}.db"))
        .collect();
    assert_eq!(p.copias(), esperadas);
}

#[test]
fn si_la_copia_falla_se_avisa_y_no_se_borra_ninguna() {
    let p = Prueba::nueva();
    let mut a = p.abrir();
    llenar(&mut a);
    for dia in 1..=14 {
        p.es(&format!("2027-01-{dia:02}"));
        a.copia_diaria();
    }
    let antes = p.copias();
    p.es("2027-01-15");
    // Una carpeta con el nombre del archivo provisional impide escribirlo.
    let estorbo = p.carpeta.join("copias/diaria-2027-01-15.tmp");
    fs::create_dir(&estorbo).unwrap();
    a.escribir(|tx| marcar(tx, 1, "2027-01-15", 100)).unwrap();
    assert!(a.aviso_copia.is_some());
    fs::remove_dir(&estorbo).unwrap();
    assert_eq!(p.copias(), antes);
    a.copia_diaria();
    assert!(a.aviso_copia.is_none());
    assert_eq!(p.copias().len(), 14);
}

/// La prueba de verdad: crear, borrar, restaurar y comparar.
/// Para verla: `cargo test restaura_de_verdad -- --nocapture`
#[test]
fn una_copia_se_restaura_de_verdad() {
    let p = Prueba::nueva();
    let mut a = p.abrir();
    llenar(&mut a);
    let antes = todo(&a);
    p.es("2026-12-24");
    a.copia_diaria();

    a.escribir(|tx| {
        for id in 1..=4 {
            borrar(tx, id)?;
        }
        cambiar_pausas(
            tx,
            &CambioPausas {
                borrar: vec![1, 2],
                ..Default::default()
            },
        )
    })
    .unwrap();
    let borrado = todo(&a);
    assert!(!borrado.contains("Gimnasio") && !borrado.contains("viaje"));

    a.restaurar("diaria-2026-12-24.db").unwrap();
    let despues = todo(&a);
    println!("ANTES\n{antes}\nBORRADO\n{borrado}\nRESTAURADO\n{despues}");
    assert_eq!(despues, antes);

    // También sobrevive a cerrar la app, y lo que había justo antes de restaurar quedó guardado.
    drop(a);
    let mut a = p.abrir();
    assert_eq!(todo(&a), antes);
    a.restaurar("antes-de-restaurar-2026-12-24T10-00-00.db")
        .unwrap();
    assert_eq!(todo(&a), borrado);
}

#[test]
fn una_copia_mala_no_cambia_nada() {
    let p = Prueba::nueva();
    let mut a = p.abrir();
    llenar(&mut a);
    let antes = todo(&a);
    let copias = p.carpeta.join("copias");
    fs::write(copias.join("diaria-2026-01-01.db"), "esto no es una copia").unwrap();
    fs::write(p.carpeta.join("ajena.db"), "x").unwrap();
    assert!(error(a.restaurar("diaria-2026-01-01.db")).contains("no sirve"));
    assert!(error(a.restaurar("../ajena.db")).contains("no existe"));
    assert_eq!(todo(&a), antes);
}

// --- Bases que no se pueden usar

/// Comprueba que ni abrir ni intentar escribir cambian un solo byte, y que restaurar lo arregla y lo aparta.
fn no_se_toca_y_se_recupera(estropear: impl Fn(&Path), esperado: ClaseProblema) {
    let p = Prueba::nueva();
    let mut a = p.abrir();
    llenar(&mut a);
    let antes = todo(&a);
    p.es("2026-12-24");
    a.copia_diaria();
    drop(a);
    estropear(&p.db());
    let bytes = fs::read(p.db()).unwrap();
    let copias = p.copias();

    let mut a = p.abrir();
    assert_eq!(clase(&a), Some(esperado));
    assert!(a.escribir(|tx| marcar(tx, 1, "2026-12-24", 100)).is_err());
    assert!(a.exportar(&p.carpeta).is_err());
    assert_eq!(fs::read(p.db()).unwrap(), bytes, "se ha modificado");
    assert_eq!(p.copias(), copias, "ha tocado las copias");

    a.restaurar("diaria-2026-12-24.db").unwrap();
    assert_eq!(todo(&a), antes);
    let apartada = p.carpeta.join("apartadas/lumbre-2026-12-24T10-00-00.db");
    assert_eq!(
        fs::read(apartada).unwrap(),
        bytes,
        "la original se ha perdido"
    );
}

#[test]
fn mas_nueva_que_la_app() {
    no_se_toca_y_se_recupera(
        |db| {
            let base = Connection::open(db).unwrap();
            base.pragma_update(None, "user_version", 99).unwrap();
        },
        MasNueva,
    );
}

#[test]
fn danada_de_varias_formas() {
    no_se_toca_y_se_recupera(|db| fs::write(db, "").unwrap(), Danada);
    no_se_toca_y_se_recupera(|db| fs::write(db, "basura".repeat(500)).unwrap(), Danada);
    no_se_toca_y_se_recupera(
        |db| {
            let bytes = fs::read(db).unwrap();
            fs::write(db, &bytes[..bytes.len() / 2]).unwrap();
        },
        Danada,
    );
    // La cabecera está bien, pero hay una página interior destrozada.
    no_se_toca_y_se_recupera(
        |db| {
            let mut bytes = fs::read(db).unwrap();
            bytes[4096..8192].fill(0xAB);
            fs::write(db, bytes).unwrap();
        },
        Danada,
    );
}

#[test]
fn si_falta_y_hay_copias_no_crea_otra_vacia() {
    let p = Prueba::nueva();
    let mut a = p.abrir();
    llenar(&mut a);
    let antes = todo(&a);
    p.es("2026-12-24");
    a.copia_diaria();
    drop(a);
    fs::remove_file(p.db()).unwrap();
    let mut a = p.abrir();
    assert_eq!(clase(&a), Some(Falta));
    assert!(!p.db().exists());
    a.restaurar("diaria-2026-12-24.db").unwrap();
    assert_eq!(todo(&a), antes);
}

#[test]
fn sin_copias_se_puede_importar_o_empezar_de_cero() {
    let p = Prueba::nueva();
    let mut a = p.abrir();
    assert!(
        a.empezar_de_cero().is_err(),
        "con la base sana no se permite"
    );
    llenar(&mut a);
    let texto = todo(&a);
    drop(a);
    fs::write(p.db(), "rota").unwrap();
    let mut a = p.abrir();
    a.importar(&texto).unwrap();
    assert_eq!(todo(&a), texto);
    drop(a);
    fs::write(p.db(), "rota").unwrap();
    let mut a = p.abrir();
    a.empezar_de_cero().unwrap();
    assert!(!todo(&a).contains("Gimnasio"));
    assert_eq!(
        fs::read_dir(p.carpeta.join("apartadas")).unwrap().count(),
        2
    );
}

#[test]
fn una_segunda_ventana_no_puede_escribir() {
    let p = Prueba::nueva();
    let mut primera = p.abrir();
    llenar(&mut primera);
    let antes = todo(&primera);
    let mut segunda = p.abrir();
    assert_eq!(clase(&segunda), Some(EnUso));
    assert!(segunda.escribir(|tx| borrar(tx, 1)).is_err());
    assert!(segunda.restaurar("diaria-2026-12-23.db").is_err());
    assert!(segunda.importar(&antes).is_err());
    assert!(segunda.empezar_de_cero().is_err());
    assert_eq!(todo(&primera), antes);
    drop((primera, segunda));
    assert_eq!(clase(&p.abrir()), None);
}

// --- Actualizar la app

#[test]
fn una_version_nueva_guarda_una_copia_y_conserva_todo() {
    let p = Prueba::nueva();
    let de_actualizar = |p: &Prueba| {
        let copias = p.copias().into_iter();
        copias
            .filter(|c| c.starts_with("antes-de-actualizar"))
            .count()
    };
    let mut a = p.abrir();
    llenar(&mut a);
    let antes = todo(&a);
    drop(a);
    drop(p.abrir());
    assert_eq!(de_actualizar(&p), 0, "la misma versión no copia");
    for _ in 0..2 {
        assert_eq!(todo(&p.abrir_version(MIGRACIONES, "1.1.0")), antes);
        assert_eq!(de_actualizar(&p), 1);
    }
    // La copia sale en la lista y se puede restaurar.
    let mut a = p.abrir_version(MIGRACIONES, "1.1.0");
    a.escribir(|tx| borrar(tx, 1)).unwrap();
    a.restaurar("antes-de-actualizar-2026-12-23T10-00-00.db")
        .unwrap();
    assert_eq!(todo(&a), antes);
    drop(a);
    // Quien viene de antes de que se anotara la versión también tiene su copia.
    fs::remove_file(p.carpeta.join("version")).unwrap();
    drop(p.abrir());
    assert_eq!(de_actualizar(&p), 2);
    // Si además cambia la base de datos, basta con la copia de antes de migrar.
    drop(p.abrir_version(CON_REHACER, "2.0.0"));
    assert_eq!(de_actualizar(&p), 2);
    assert!(p.copias().iter().any(|c| c.starts_with("antes-de-migrar")));
}

#[cfg(unix)]
#[test]
fn los_demas_usuarios_no_pueden_leer_los_datos() {
    use std::os::unix::fs::PermissionsExt;
    let p = Prueba::nueva();
    let modo = |ruta: &Path| fs::metadata(ruta).unwrap().permissions().mode() & 0o777;
    // Una carpeta de antes, abierta a todos, se cierra al abrir la app.
    fs::set_permissions(&p.carpeta, fs::Permissions::from_mode(0o775)).unwrap();
    let a = p.abrir();
    assert_eq!(modo(&p.carpeta), 0o700);
    let exportaciones = p.carpeta.join("exportaciones");
    a.exportar(&exportaciones).unwrap();
    assert_eq!(modo(&exportaciones), 0o700);
}

// --- Migraciones

/// Rehace `habito`, como habrá que hacer algún día, y añade una columna a `registro`.
const CON_REHACER: &[&str] = &[
    MIGRACIONES[0],
    MIGRACIONES[1],
    MIGRACIONES[2],
    MIGRACIONES[3],
    MIGRACIONES[4],
    MIGRACIONES[5],
    MIGRACIONES[6],
    MIGRACIONES[7],
    MIGRACIONES[8],
    "CREATE TABLE habito_nuevo (id INTEGER PRIMARY KEY, nombre TEXT NOT NULL, tipo TEXT NOT NULL, color TEXT NOT NULL,
       unidad TEXT NOT NULL, paso INTEGER NOT NULL, en_rueda INTEGER NOT NULL, orden INTEGER NOT NULL, tarjeta INTEGER) STRICT;
     INSERT INTO habito_nuevo SELECT * FROM habito;
     DROP TABLE habito;
     ALTER TABLE habito_nuevo RENAME TO habito;
     ALTER TABLE registro ADD COLUMN apuntado TEXT;",
];
/// La décima va bien y la undécima no: quien se salta versiones tiene varias pendientes.
const CON_FALLO_DESPUES: &[&str] = &[
    MIGRACIONES[0],
    MIGRACIONES[1],
    MIGRACIONES[2],
    MIGRACIONES[3],
    MIGRACIONES[4],
    MIGRACIONES[5],
    MIGRACIONES[6],
    MIGRACIONES[7],
    MIGRACIONES[8],
    "CREATE TABLE una_mas (x TEXT) STRICT;",
    "ALTER TABLE no_existe ADD COLUMN x TEXT;",
];
const CON_FALLO: &[&str] = &[
    MIGRACIONES[0],
    MIGRACIONES[1],
    MIGRACIONES[2],
    MIGRACIONES[3],
    MIGRACIONES[4],
    MIGRACIONES[5],
    MIGRACIONES[6],
    MIGRACIONES[7],
    MIGRACIONES[8],
    "DELETE FROM registro; ALTER TABLE no_existe ADD COLUMN x TEXT;",
];

#[test]
fn migrar_guarda_una_copia_y_conserva_el_historial() {
    let p = Prueba::nueva();
    let mut a = p.abrir();
    llenar(&mut a);
    let antes = todo(&a);
    let registros = antes.matches("\"valor\"").count();
    drop(a);
    let a = p.abrir_con(CON_REHACER);
    assert_eq!(version(&a), CON_REHACER.len());
    assert_eq!(todo(&a).matches("\"valor\"").count(), registros);
    drop(a);
    let copia = p
        .carpeta
        .join("copias/antes-de-migrar-2026-12-23T10-00-00.db");
    let copia = base::abrir_existente(&copia, MIGRACIONES.len()).unwrap();
    assert_eq!(json::escribir(&copia, "").unwrap(), antes);
}

#[test]
fn una_migracion_que_falla_no_cambia_nada() {
    let p = Prueba::nueva();
    let mut a = p.abrir();
    llenar(&mut a);
    let antes = todo(&a);
    drop(a);
    let bytes = fs::read(p.db()).unwrap();
    let copias = p.copias().len();
    for (i, migraciones) in [CON_FALLO, CON_FALLO_DESPUES].into_iter().enumerate() {
        p.es(&format!("2026-12-{}", 24 + i));
        let a = p.abrir_version(migraciones, "2.0.0");
        assert_eq!(clase(&a), Some(SinActualizar));
        drop(a);
        assert!(fs::read(p.db()).unwrap() == bytes, "ni un byte distinto");
        assert_eq!(p.copias().len(), copias + 1 + i);
    }
    assert_eq!(
        fs::read_to_string(p.carpeta.join("version")).unwrap(),
        "1.0.0",
        "se volverá a intentar"
    );
    assert_eq!(todo(&p.abrir()), antes);
}

#[test]
fn sin_copia_previa_no_se_migra() {
    let p = Prueba::nueva();
    let mut a = p.abrir();
    llenar(&mut a);
    drop(a);
    let bytes = fs::read(p.db()).unwrap();
    // Donde iría la copia hay una carpeta: no se puede escribir.
    fs::create_dir(
        p.carpeta
            .join("copias/antes-de-migrar-2026-12-23T10-00-00.tmp"),
    )
    .unwrap();
    let a = p.abrir_con(CON_REHACER);
    assert_eq!(clase(&a), Some(SinActualizar));
    let detalle = a.conexion.as_ref().err().unwrap().detalle.to_string();
    assert!(detalle.starts_with("Ha fallado la copia"), "{detalle}");
    assert!(fs::read(p.db()).unwrap() == bytes);
}

/// La base que dejó la parte A, sin la tabla `no_hecho`.
#[test]
fn la_version_1_se_actualiza_sin_perder_nada() {
    let p = Prueba::nueva();
    let mut a = p.abrir_con(&MIGRACIONES[..1]);
    a.escribir(|tx| {
        tx.execute_batch(
            "INSERT INTO habito VALUES (7, 'Gimnasio', 'si_no', 'coral', '', 100, 1, 1);
             INSERT INTO habito_config VALUES (7, '2026-12-01', 1, 31, 2, 100);
             INSERT INTO registro VALUES (7, '2026-12-22', 100);",
        )?;
        cambiar_pausas(tx, &pausa("2026-12-05", None))
    })
    .unwrap();
    let antes = todo(&a);
    drop(a);
    let mut a = p.abrir();
    assert_eq!(version(&a), MIGRACIONES.len());
    let despues = todo(&a);
    for fila in antes.lines().filter(|l| l.starts_with('{') && l.len() > 1) {
        // Sin la llave final: `habito` gana una columna, y las que había siguen igual.
        let fila = fila.trim_end_matches([',', ']', '}']);
        let (antes, resto) = fila.split_at(fila.find(",\"tipo\"").unwrap_or(fila.len()));
        assert!(
            despues.contains(antes) && despues.contains(resto),
            "falta {fila}"
        );
    }
    assert!(p.copias().iter().any(|c| c.starts_with("antes-de-migrar")));
    // Y un JSON exportado entonces también entra.
    a.importar(&antes).unwrap();
    assert_eq!(todo(&a), despues);
}

#[test]
fn el_no_lo_hice_se_recuerda_hasta_que_se_marca() {
    let p = Prueba::nueva();
    let mut a = p.abrir();
    let contar = |a: &Almacen| todo(a).matches("\"2026-12-22\"").count();
    a.escribir(|tx| crear(tx, &nuevo("Leer", "si_no"))).unwrap();
    for _ in 0..2 {
        a.escribir(|tx| no_hecho(tx, 1, "2026-12-22")).unwrap();
    }
    drop(a);
    let mut a = p.abrir();
    assert_eq!(habitos::leer(a.base().unwrap()).unwrap().0.len(), 1);
    assert_eq!(contar(&a), 1, "se conserva al cerrar, sin repetirse");
    a.escribir(|tx| marcar(tx, 1, "2026-12-22", 100)).unwrap();
    a.escribir(|tx| marcar(tx, 1, "2026-12-22", 0)).unwrap();
    assert_eq!(contar(&a), 0, "marcarlo lo olvida");
}

/// La fase 2 dejó bases de la versión 2: los contadores pasan a ser tarjetas y todo lo demás sigue igual.
#[test]
fn la_version_2_pasa_los_contadores_a_tarjetas() {
    let p = Prueba::nueva();
    let mut a = p.abrir_con(&MIGRACIONES[..2]);
    a.escribir(|tx| {
        Ok(tx.execute_batch(
            "INSERT INTO habito VALUES (3, 'Agua', 'contador', 'cielo', 'vasos', 100, 1, 5), (4, 'Leer', 'si_no', 'coral', '', 100, 1, 2),
               (9, 'Dormir', 'cantidad', 'azul', 'h', 50, 0, 1);
             INSERT INTO habito_config SELECT id, '2026-12-01', 1, 127, 0, 800 FROM habito;
             INSERT INTO registro VALUES (3, '2026-12-22', 700);
             INSERT INTO no_hecho VALUES (4, '2026-12-22');",
        )?)
    })
    .unwrap();
    let vieja = todo(&a);
    drop(a);
    let mut a = p.abrir();
    let ver = |a: &Almacen| {
        let (habitos, _) = habitos::leer(a.base().unwrap()).unwrap();
        serde_json::to_value(habitos).unwrap()
    };
    let h = ver(&a);
    let sitios: Vec<_> = (0..3)
        .map(|i| {
            (
                h[i]["id"].as_i64().unwrap(),
                h[i]["sitio"].as_i64(),
                h[i]["enTarjeta"] == true,
            )
        })
        .collect();
    assert_eq!(
        sitios,
        [(9, Some(1), true), (4, None, false), (3, Some(5), true)]
    );
    assert_eq!(h[2]["registros"][0][1], 700);
    // El JSON que se exportó entonces entra y da lo mismo.
    let despues = todo(&a);
    a.importar(&vieja).unwrap();
    assert_eq!(todo(&a), despues);
}

// --- Resto de Hoy

#[test]
fn las_tarjetas_se_ordenan_mezcladas_y_un_habito_nunca_esta_en_los_dos_sitios() {
    let p = Prueba::nueva();
    let mut a = p.abrir();
    llenar(&mut a);
    // Los sitios de Agua (hábito 2), Sueño (hábito 3), Café (tarjeta 1) y Peso (tarjeta 2).
    let sitios = |a: &Almacen| -> Vec<Option<i64>> {
        a.base().unwrap()
            .prepare("SELECT * FROM (SELECT tarjeta FROM habito WHERE id IN (2, 3) ORDER BY id) UNION ALL SELECT * FROM (SELECT orden FROM tarjeta ORDER BY id)")
            .unwrap().query_map([], |f| f.get(0)).unwrap().map(Result::unwrap).collect()
    };
    assert_eq!(sitios(&a), [Some(1), Some(2), Some(3), Some(4)]);
    use EnTarjetas::*;
    a.escribir(|tx| ordenar_tarjetas(tx, &[Suelta(2), Habito(3), Suelta(1), Habito(2)]))
        .unwrap();
    assert_eq!(sitios(&a), [Some(4), Some(2), Some(3), Some(1)]);
    // Gimnasio está en la lista: ordenarlo como tarjeta falla y no deja nada a medias.
    assert!(a
        .escribir(|tx| ordenar_tarjetas(tx, &[Suelta(1), Habito(1)]))
        .is_err());
    assert_eq!(sitios(&a), [Some(4), Some(2), Some(3), Some(1)]);

    let mover = |a: &mut Almacen, en_tarjeta: bool| {
        let mut datos = nuevo("Agua", "contador").datos;
        datos.en_tarjeta = en_tarjeta;
        let cambios = Cambios {
            datos: Some(datos),
            ..Default::default()
        };
        a.escribir(|tx| editar(tx, 2, &cambios)).unwrap();
    };
    mover(&mut a, true);
    assert_eq!(sitios(&a)[0], Some(4), "editarla no la mueve");
    mover(&mut a, false);
    assert_eq!(sitios(&a)[0], None);
    mover(&mut a, true);
    assert_eq!(sitios(&a)[0], Some(4), "al volver, va detrás de las demás");
}

#[test]
fn lo_vacio_no_deja_fila_pero_un_cero_apuntado_si() {
    let p = Prueba::nueva();
    let mut a = p.abrir();
    llenar(&mut a);
    let contar = |a: &Almacen, tabla: &str| -> i64 {
        a.base()
            .unwrap()
            .query_row(&format!("SELECT count(*) FROM {tabla}"), [], |f| f.get(0))
            .unwrap()
    };
    assert_eq!(
        (
            contar(&a, "animo"),
            contar(&a, "apunte"),
            contar(&a, "ajuste")
        ),
        (2, 2, 1)
    );
    a.escribir(|tx| {
        guardar_animo(tx, &animo("2026-12-22", None, None, ""))?;
        apuntar(tx, 1, "2026-12-21", None)?;
        ajustar(tx, "bloque.rueda", None)
    })
    .unwrap();
    assert_eq!(
        (
            contar(&a, "animo"),
            contar(&a, "apunte"),
            contar(&a, "ajuste")
        ),
        (1, 1, 0)
    );
    assert!(todo(&a).contains("\"valor\":0"), "el cero de Café sigue");
    a.escribir(|tx| borrar_tarjeta(tx, 1)).unwrap();
    assert_eq!(contar(&a, "apunte"), 0);
}

#[test]
fn vaciar_la_cabeza_guarda_todo_o_nada() {
    let p = Prueba::nueva();
    let mut a = p.abrir();
    let antes = todo(&a);
    let lista = [
        pendiente("Una", None, None),
        pendiente("Otra", Some("2026-02-30"), None),
    ];
    assert!(a.escribir(|tx| guardar_pendientes(tx, &lista)).is_err());
    assert_eq!(todo(&a), antes);
    a.escribir(|tx| guardar_pendientes(tx, &lista[..1]))
        .unwrap();
    let hecha = Pendiente {
        id: Some(1),
        hecho: Some("2026-12-23".into()),
        ..pendiente("Una", None, None)
    };
    a.escribir(|tx| guardar_pendientes(tx, &[hecha])).unwrap();
    assert!(todo(&a).contains("\"hecho\":\"2026-12-23\""));
    a.escribir(|tx| borrar_pendiente(tx, 1)).unwrap();
    assert_eq!(todo(&a), antes);
}

/// Con el texto tal como lo manda la interfaz.
#[test]
fn la_plantilla_entra_entera_o_no_entra() {
    let p = Prueba::nueva();
    let mut a = p.abrir();
    let antes = todo(&a);
    let varios = |unidad: &str, paso: i64| -> ordenes::Varios {
        serde_json::from_str(&format!(
            r#"{{"habitos":[
                {{"tipo":"si_no","datos":{{"nombre":"Hacer ejercicio","color":"coral","unidad":"","paso":100,"enRueda":true,"enTarjeta":false}},"config":{{"desde":"2026-12-23","activo":true,"dias":31,"margen":2,"meta":100}},"registros":[]}},
                {{"tipo":"cantidad","datos":{{"nombre":"Dormir","color":"azul","unidad":"horas","paso":50,"enRueda":true,"enTarjeta":true}},"config":{{"desde":"2026-12-23","activo":true,"dias":127,"margen":1,"meta":750}},"registros":[]}}],
              "tarjetas":[{{"nombre":"Cafés","color":"arena","unidad":"{unidad}","paso":{paso},"archivada":false}}]}}"#
        ))
        .unwrap()
    };
    let respuesta = ("bienvenida".to_string(), "aviso".to_string());

    // Falla lo último: los dos hábitos que iban delante tampoco se quedan.
    assert!(ordenes::guardar_varios(&mut a, &varios("", 0), Some(&respuesta)).is_err());
    assert_eq!(todo(&a), antes);
    let larga = ("bienvenida".to_string(), "x".repeat(500));
    assert!(ordenes::guardar_varios(&mut a, &varios("", 100), Some(&larga)).is_err());
    assert_eq!(todo(&a), antes);

    ordenes::guardar_varios(&mut a, &varios("tazas", 100), Some(&respuesta)).unwrap();
    assert_eq!((contar(&a, "habito"), contar(&a, "tarjeta")), (2, 1));
    assert!(todo(&a).contains(r#""clave":"bienvenida","valor":"aviso""#));
}

/// Lo de antes no cambia ni una letra, salvo lo que tenía fecha en Cuando pueda, que pasa al calendario.
#[test]
fn la_version_3_no_pierde_nada_y_su_json_se_importa() {
    let p = Prueba::nueva();
    let mut a = p.abrir_con(&MIGRACIONES[..3]);
    a.escribir(|tx| {
        crear(tx, &nuevo("Agua", "contador"))?;
        guardar_animo(tx, &animo("2026-12-21", Some(4), None, ""))?;
        let hecha = Pendiente {
            hecho: Some("2026-12-22".into()),
            ..pendiente("Devolver el libro", Some("2026-12-20"), None)
        };
        guardar_pendientes(
            tx,
            &[
                pendiente("Dentista", Some("2026-12-30"), Some("16:30")),
                pendiente("Entregar la práctica", Some("2026-12-01"), None),
                pendiente("Ordenar el trastero", None, None),
                hecha,
            ],
        )
    })
    .unwrap();
    let vieja = todo(&a);
    drop(a);
    let mut a = p.abrir();
    let despues = todo(&a);
    let movidas = ["Dentista", "Entregar la práctica"];
    for fila in vieja.lines().filter(|l| l.starts_with("{\"")) {
        if movidas.iter().any(|m| fila.contains(m)) {
            continue;
        }
        assert!(
            despues.contains(fila.trim_end_matches([',', ']'])),
            "falta {fila}"
        );
    }
    assert!(p.copias().iter().any(|c| c.contains("antes-de-migrar")));
    let eventos: Vec<_> = calendario::leer(a.base().unwrap())
        .unwrap()
        .into_iter()
        .map(|e| (e.titulo, e.clase, e.fecha, e.hora, e.minutos, e.tarea))
        .collect();
    let e = |t: &str, c: &str, f: &str, h: Option<&str>, m| {
        (
            t.into(),
            c.into(),
            f.into(),
            h.map(String::from),
            m,
            Some("pendiente".to_string()),
        )
    };
    assert_eq!(
        eventos,
        [
            e("Entregar la práctica", "entrega", "2026-12-01", None, None),
            e("Dentista", "cita", "2026-12-30", Some("16:30"), Some(60)),
        ]
    );
    assert_eq!(contar(&a, "pendiente"), 2);
    assert!(despues.contains(r#""clave":"aviso.calendario","valor":"2""#));
    a.importar(&vieja).unwrap();
    assert_eq!(todo(&a), despues);
}

/// Con eventos propios ya no se sabe cuáles vinieron de Cuando pueda: no se marca ninguno.
#[test]
fn la_version_5_solo_marca_lo_que_es_seguro() {
    let p = Prueba::nueva();
    let mut a = p.abrir_con(&MIGRACIONES[..5]);
    a.escribir(|tx| {
        tx.execute_batch(
            "INSERT INTO ajuste VALUES ('aviso.calendario', '1');
             INSERT INTO evento (titulo, clase, fecha) VALUES ('Traído', 'evento', '2026-12-01'), ('Mío', 'evento', '2026-12-02');",
        )?;
        Ok(())
    })
    .unwrap();
    drop(a);
    let mut a = p.abrir();
    let eventos = calendario::leer(a.base().unwrap()).unwrap();
    assert_eq!(eventos.len(), 2);
    assert!(eventos.iter().all(|e| e.tarea.is_none()));
    // Y desde ahora se guarda, se cambia y sobrevive a exportar e importar.
    let nuevo = Evento {
        tarea: Some("pendiente".into()),
        ..evento("Pilas", "2026-12-03", None)
    };
    let id = a.escribir(|tx| calendario::guardar(tx, &nuevo)).unwrap();
    let hecha = Evento {
        id: Some(id),
        tarea: Some("hecha".into()),
        ..nuevo
    };
    a.escribir(|tx| calendario::guardar(tx, &hecha)).unwrap();
    let texto = todo(&a);
    a.importar(&texto).unwrap();
    let eventos = calendario::leer(a.base().unwrap()).unwrap();
    assert_eq!(eventos[2].tarea.as_deref(), Some("hecha"));
}

/// La 7 solo añade la tabla de vacaciones, y antes deja una copia de como estaba todo.
#[test]
fn la_version_6_gana_las_vacaciones_sin_que_cambie_nada_mas() {
    let p = Prueba::nueva();
    let mut a = p.abrir_con(&MIGRACIONES[..6]);
    llenar(&mut a);
    let vieja = todo(&a);
    drop(a);

    let mut a = p.abrir_con(&MIGRACIONES[..7]);
    assert_eq!(version(&a), 7);
    let copia = p
        .carpeta
        .join("copias/antes-de-migrar-2026-12-23T10-00-00.db");
    let copia = base::abrir_existente(&copia, 6).unwrap();
    assert_eq!(json::escribir(&copia, "").unwrap(), vieja);

    // Ni una fila menos ni distinta: solo está la tabla nueva, vacía.
    let filas = |t: &str| -> Vec<String> {
        let sin_coma = |l: &str| l.trim_end_matches([',', ']']).to_string();
        t.lines()
            .filter(|l| l.starts_with('{') && l.len() > 1)
            .map(sin_coma)
            .collect()
    };
    let nueva = todo(&a);
    assert_eq!(filas(&nueva), filas(&vieja));
    assert!(nueva.contains("\"vacaciones\": []"));

    // Una exportación de la versión 6 entra igual, y una de la 7 trae las vacaciones.
    a.importar(&vieja).unwrap();
    assert_eq!(todo(&a), nueva);
    let v = Vacaciones {
        id: None,
        nombre: "Pueblo".into(),
        desde: "2026-08-01".into(),
        hasta: "2026-08-15".into(),
    };
    a.escribir(|tx| calendario::guardar_vacaciones(tx, &v))
        .unwrap();
    let texto = todo(&a);
    a.escribir(|tx| calendario::borrar_vacaciones(tx, 1))
        .unwrap();
    a.importar(&texto).unwrap();
    let leidas = calendario::leer_vacaciones(a.base().unwrap()).unwrap();
    assert_eq!(leidas, vec![Vacaciones { id: Some(1), ..v }]);
}

#[test]
fn las_vacaciones_se_guardan_se_cambian_y_se_borran_sin_tocar_las_pausas() {
    let p = Prueba::nueva();
    let mut a = p.abrir();
    llenar(&mut a);
    let pausas = habitos::leer(a.base().unwrap()).unwrap().1.len();
    let de = |id, nombre: &str, desde: &str, hasta: &str| Vacaciones {
        id,
        nombre: nombre.into(),
        desde: desde.into(),
        hasta: hasta.into(),
    };
    a.escribir(|tx| {
        calendario::guardar_vacaciones(tx, &de(None, "Verano", "2027-08-01", "2027-08-15"))?;
        calendario::guardar_vacaciones(tx, &de(None, "Puente", "2026-12-05", "2026-12-08"))
    })
    .unwrap();
    a.escribir(|tx| {
        calendario::guardar_vacaciones(tx, &de(Some(1), "Playa", "2027-08-02", "2027-08-02"))
    })
    .unwrap();
    let guardadas = |a: &Almacen| calendario::leer_vacaciones(a.base().unwrap()).unwrap();
    assert_eq!(
        guardadas(&a),
        [
            de(Some(2), "Puente", "2026-12-05", "2026-12-08"),
            de(Some(1), "Playa", "2027-08-02", "2027-08-02")
        ]
    );
    let antes = todo(&a);
    let no_esta = de(Some(9), "x", "2027-08-02", "2027-08-02");
    assert!(a
        .escribir(|tx| calendario::guardar_vacaciones(tx, &no_esta))
        .is_err());
    assert_eq!(todo(&a), antes);
    a.escribir(|tx| calendario::borrar_vacaciones(tx, 2))
        .unwrap();
    assert_eq!(guardadas(&a).len(), 1);
    assert_eq!(habitos::leer(a.base().unwrap()).unwrap().1.len(), pausas);
}

// --- Calendario, Dinero y Objetivos

fn contar(a: &Almacen, tabla: &str) -> i64 {
    a.base()
        .unwrap()
        .query_row(&format!("SELECT count(*) FROM {tabla}"), [], |f| f.get(0))
        .unwrap()
}

#[test]
fn un_pendiente_pasa_al_calendario_sin_perderse_ni_duplicarse() {
    let p = Prueba::nueva();
    let mut a = p.abrir();
    llenar(&mut a);
    let antes = todo(&a);
    // Si el evento no vale, el pendiente se queda.
    assert!(a
        .escribir(|tx| calendario::desde_pendiente(tx, 1, &evento("", "2026-12-30", None)))
        .is_err());
    assert!(a
        .escribir(|tx| calendario::desde_pendiente(tx, 99, &evento("x", "2026-12-30", None)))
        .is_err());
    assert_eq!(todo(&a), antes);
    a.escribir(|tx| {
        calendario::desde_pendiente(
            tx,
            1,
            &evento("Dentista", "2026-12-30", Some(("16:30", 60))),
        )
    })
    .unwrap();
    assert_eq!((contar(&a, "pendiente"), contar(&a, "evento")), (1, 3));
    let eventos = calendario::leer(a.base().unwrap()).unwrap();
    assert_eq!(eventos[0].titulo, "Dentista", "van por fecha");
    // Y al deshacerlo vuelve, también sin duplicarse.
    let id = eventos[0].id.unwrap();
    let p = || pendiente("Dentista", Some("2026-12-30"), Some("16:30"));
    a.escribir(|tx| calendario::volver_a_pendiente(tx, id, p()))
        .unwrap();
    assert_eq!((contar(&a, "pendiente"), contar(&a, "evento")), (2, 2));
    assert!(a
        .escribir(|tx| calendario::volver_a_pendiente(tx, id, p()))
        .is_err());
    assert_eq!(contar(&a, "pendiente"), 2);
}

/// Tal como los manda la interfaz: un nombre de campo distinto solo se vería con la app abierta.
#[test]
fn se_entiende_lo_que_manda_la_interfaz() {
    let m: Movimiento = serde_json::from_str(
        r#"{"id":null,"fecha":"2026-12-23","concepto":"Cena","centimos":-1850,"categoriaId":1}"#,
    )
    .unwrap();
    assert_eq!((m.categoria_id, m.centimos), (Some(1), -1850));
    serde_json::from_str::<Evento>(r#"{"id":4,"titulo":"x","clase":"cita","fecha":"2026-12-23","hora":null,"minutos":null,"nota":"","tarea":"pendiente"}"#).unwrap();
    serde_json::from_str::<Categoria>(
        r#"{"id":null,"nombre":"Ocio","color":"rosa","archivada":false}"#,
    )
    .unwrap();
    serde_json::from_str::<Limite>(r#"{"desde":"2026-12-01","centimos":null}"#).unwrap();
    let o: Objetivo = serde_json::from_str(r#"{"id":null,"nombre":"x","color":"menta","nota":"","archivado":false,"pasos":[{"id":null,"texto":"a","hecho":null}]}"#).unwrap();
    assert_eq!(o.pasos.len(), 1);
    let l: Lista = serde_json::from_str(r#"{"id":null,"nombre":"x","icono":"cine","color":"menta","orden":1,"archivada":false,"creada":"2026-12-23","escala":"diez","estadoPendiente":"a","estadoCurso":"","estadoHecho":"b","alAnadir":"hecho","vista":"fichas","ordenar":"nota","alReves":true,"campos":["nota"],"propios":[{"id":null,"nombre":"y","tipo":"si_no","opciones":[],"activo":true}]}"#).unwrap();
    assert_eq!((l.propios.len(), l.al_reves), (1, true));
    let e: Elemento = serde_json::from_str(r#"{"id":null,"listaId":1,"nombre":"x","orden":0,"apuntado":"2026-12-23","comentario":"","nota":null,"estado":"curso","hecho":null,"ubicacion":"","precio":null,"enlace":"","etiquetas":[],"favorito":false,"valores":{"4":"si"}}"#).unwrap();
    assert_eq!(e.valores[&4], "si");
}

#[test]
fn mover_y_borrar_un_evento() {
    let p = Prueba::nueva();
    let mut a = p.abrir();
    llenar(&mut a);
    let mut e = calendario::leer(a.base().unwrap()).unwrap().remove(1);
    e.fecha = "2027-01-19".into();
    e.hora = Some("23:30".into());
    a.escribir(|tx| calendario::guardar(tx, &e)).unwrap();
    assert_eq!(
        calendario::leer(a.base().unwrap()).unwrap()[1].fecha,
        "2027-01-19"
    );
    a.escribir(|tx| calendario::borrar(tx, e.id.unwrap()))
        .unwrap();
    assert!(a.escribir(|tx| calendario::guardar(tx, &e)).is_err());
    assert_eq!(contar(&a, "evento"), 1);
}

#[test]
fn borrar_una_categoria_no_borra_dinero() {
    let p = Prueba::nueva();
    let mut a = p.abrir();
    llenar(&mut a);
    let repetida = a.escribir(|tx| guardar_categoria(tx, &categoria(None, "ocio")));
    assert!(error(repetida).contains("Ya hay una categoría"));
    a.escribir(|tx| guardar_categoria(tx, &categoria(Some(1), "Salir")))
        .unwrap();
    a.escribir(|tx| borrar_categoria(tx, 1)).unwrap();
    let (n, suma, con): (i64, i64, i64) = a
        .base()
        .unwrap()
        .query_row(
            "SELECT count(*), sum(centimos), count(categoria_id) FROM movimiento",
            [],
            |f| Ok((f.get(0)?, f.get(1)?, f.get(2)?)),
        )
        .unwrap();
    assert_eq!((n, suma, con), (2, 14150, 0));
}

#[test]
fn un_objetivo_se_guarda_con_sus_pasos_o_no_se_guarda() {
    let p = Prueba::nueva();
    let mut a = p.abrir();
    llenar(&mut a);
    a.escribir(|tx| objetivos::guardar(tx, &objetivo("Otro", &[(None, "Suyo", false)])))
        .unwrap();
    let antes = todo(&a);
    let con = |id, pasos: &[(Option<i64>, &str, bool)]| Objetivo {
        id: Some(id),
        ..objetivo("Aprobar", pasos)
    };
    // El paso 3 es del otro objetivo; y un texto vacío no vale.
    assert!(a
        .escribir(|tx| objetivos::guardar(tx, &con(1, &[(Some(3), "Robado", false)])))
        .is_err());
    assert!(a
        .escribir(|tx| objetivos::guardar(
            tx,
            &con(1, &[(Some(1), "Bien", false), (None, " ", false)])
        ))
        .is_err());
    assert_eq!(todo(&a), antes);
    // Cambia el orden, quita el primero y añade uno.
    a.escribir(|tx| {
        objetivos::guardar(
            tx,
            &con(1, &[(None, "Nuevo", false), (Some(2), "Segunda", true)]),
        )
    })
    .unwrap();
    a.escribir(|tx| objetivos::marcar_paso(tx, 2, None))
        .unwrap();
    a.escribir(|tx| objetivos::ordenar(tx, &[2, 1])).unwrap();
    let o = objetivos::leer(a.base().unwrap()).unwrap();
    let ver: Vec<_> = o[1]
        .pasos
        .iter()
        .map(|p| (p.texto.as_str(), p.hecho.is_some()))
        .collect();
    assert_eq!(
        (o[0].nombre.as_str(), ver),
        ("Otro", vec![("Nuevo", false), ("Segunda", false)])
    );
    a.escribir(|tx| objetivos::borrar(tx, 1)).unwrap();
    assert_eq!(contar(&a, "paso"), 1);
}

// --- Listas

fn lista(nombre: &str, propios: &[(Option<i64>, &str, &str)]) -> Lista {
    Lista {
        id: None,
        nombre: nombre.into(),
        icono: "cine".into(),
        color: "coral".into(),
        orden: 1,
        archivada: false,
        creada: "2026-12-23".into(),
        escala: "estrellas".into(),
        estado_pendiente: "Quiero verla".into(),
        estado_curso: "".into(),
        estado_hecho: "Vista".into(),
        al_anadir: "pendiente".into(),
        vista: "compacta".into(),
        ordenar: "apuntado".into(),
        al_reves: false,
        campos: vec!["estado".into(), "nota".into()],
        propios: propios
            .iter()
            .map(|(id, nombre, tipo)| Campo {
                id: *id,
                nombre: (*nombre).into(),
                tipo: (*tipo).into(),
                opciones: if *tipo == "opciones" {
                    vec!["En el cine".into(), "En casa".into()]
                } else {
                    vec![]
                },
                activo: true,
            })
            .collect(),
    }
}
fn elemento(lista_id: i64, nombre: &str, valores: &[(i64, &str)]) -> Elemento {
    Elemento {
        id: None,
        lista_id,
        nombre: nombre.into(),
        orden: 1,
        apuntado: "2026-12-20".into(),
        comentario: "Con «comillas»;\ny dos líneas".into(),
        nota: Some(85),
        estado: "hecho".into(),
        hecho: Some("2026-10-01".into()),
        ubicacion: "Málaga".into(),
        precio: Some(1250),
        enlace: "https://ejemplo.es/a".into(),
        etiquetas: vec!["drama".into(), "de mi madre".into()],
        favorito: true,
        valores: valores.iter().map(|(c, v)| (*c, (*v).into())).collect(),
    }
}
fn las_listas(a: &Almacen) -> Vec<Lista> {
    listas::leer(a.base().unwrap()).unwrap()
}
fn los_elementos(a: &Almacen) -> Vec<Elemento> {
    listas::leer_elementos(a.base().unwrap()).unwrap()
}
/// Una lista con dos campos propios y dos elementos.
fn llenar_listas(a: &mut Almacen) {
    a.escribir(|tx| {
        listas::guardar(
            tx,
            &lista(
                "Películas",
                &[(None, "Con quién", "texto"), (None, "Dónde", "opciones")],
            ),
        )?;
        listas::guardar_elementos(
            tx,
            &[
                elemento(1, "Volver 🎬", &[(1, "Marta"), (2, "En casa")]),
                elemento(1, "Campeones", &[]),
            ],
        )
    })
    .unwrap();
}

/// La 8 solo añade tablas, y antes deja una copia de como estaba todo.
#[test]
fn la_version_7_gana_las_listas_sin_que_cambie_nada_mas() {
    let p = Prueba::nueva();
    let mut a = p.abrir_con(&MIGRACIONES[..7]);
    llenar(&mut a);
    let vieja = todo(&a);
    drop(a);

    let mut a = p.abrir_con(&MIGRACIONES[..8]);
    assert_eq!(version(&a), 8);
    let copia = p
        .carpeta
        .join("copias/antes-de-migrar-2026-12-23T10-00-00.db");
    let copia = base::abrir_existente(&copia, 7).unwrap();
    assert_eq!(json::escribir(&copia, "").unwrap(), vieja);

    // Quitando las tablas nuevas, vacías, y el número de versión, queda exactamente lo de antes.
    let mut nueva = todo(&a).replace("\"version\": 8", "\"version\": 7");
    for tabla in ["lista", "lista_campo", "campo", "elemento", "valor"] {
        let vacia = format!(",\n\"{tabla}\": []");
        assert!(nueva.contains(&vacia), "{tabla}");
        nueva = nueva.replace(&vacia, "");
    }
    assert_eq!(nueva, vieja);

    // Una exportación de la versión 7 entra igual.
    let entera = todo(&a);
    a.importar(&vieja).unwrap();
    assert_eq!(todo(&a), entera);
}

#[test]
fn la_version_8_gana_los_calendarios_sin_que_cambie_nada_mas() {
    let p = Prueba::nueva();
    let mut a = p.abrir_con(&MIGRACIONES[..8]);
    llenar(&mut a);
    llenar_listas(&mut a);
    let vieja = todo(&a);
    drop(a);

    let mut a = p.abrir();
    assert_eq!(version(&a), 9);
    let copia = p
        .carpeta
        .join("copias/antes-de-migrar-2026-12-23T10-00-00.db");
    let copia = base::abrir_existente(&copia, 8).unwrap();
    assert_eq!(json::escribir(&copia, "").unwrap(), vieja);

    let mut nueva = todo(&a).replace("\"version\": 9", "\"version\": 8");
    for tabla in ["calendario_google", "oculto_google"] {
        let vacia = format!(",\n\"{tabla}\": []");
        assert!(nueva.contains(&vacia), "{tabla}");
        nueva = nueva.replace(&vacia, "");
    }
    assert_eq!(nueva, vieja);
    let entera = todo(&a);
    a.importar(&vieja).unwrap();
    assert_eq!(todo(&a), entera);
}

#[test]
fn los_calendarios_y_lo_oculto_entran_en_copias_y_exportacion() {
    let (p, q) = (Prueba::nueva(), Prueba::nueva());
    let mut a = p.abrir();
    let oculto = |ocurrencia: Option<&str>| google::Oculto {
        id: None,
        calendario_id: 1,
        uid: "serie@google.com".into(),
        ocurrencia: ocurrencia.map(Into::into),
        titulo: "Reunión 🎉".into(),
        fecha: "2026-12-30".into(),
    };
    let clave = Almacen::clave_al_azar().unwrap();
    a.escribir(|tx| {
        google::crear(tx, &clave, "Trabajo", "cielo")?;
        // El mismo dos veces es uno. Un día y la serie son dos cosas.
        let uno = google::ocultar(tx, &oculto(Some("2026-12-30T09:00:00Z")))?;
        assert_eq!(
            google::ocultar(tx, &oculto(Some("2026-12-30T09:00:00Z")))?,
            uno
        );
        google::ocultar(tx, &oculto(None))?;
        assert_eq!(google::ocultar(tx, &oculto(None))?, uno + 1);
        Ok(())
    })
    .unwrap();
    let mut c = google::leer(a.base().unwrap()).unwrap().remove(0);
    c.visible = false;
    c.nombre = "Curro".into();
    a.escribir(|tx| google::editar(tx, &c)).unwrap();

    let texto = todo(&a);
    let mut b = q.abrir();
    b.importar(&texto).unwrap();
    assert_eq!(google::leer(b.base().unwrap()).unwrap(), vec![c]);
    assert_eq!(google::leer_ocultos(b.base().unwrap()).unwrap().len(), 2);
    assert_eq!(todo(&b), texto);

    let copia = a.copia_a_mano().unwrap();
    a.escribir(|tx| google::borrar(tx, 1)).unwrap();
    assert_eq!(contar(&a, "oculto_google"), 0);
    a.restaurar(&copia).unwrap();
    assert_eq!(todo(&a), texto);

    // Ni una clave que no sea de las nuestras ni un color que no sea un nombre.
    for (clave, color) in [("https://x", "cielo"), (clave.as_str(), "#fff")] {
        assert!(a
            .escribir(|tx| google::crear(tx, clave, "x", color))
            .is_err());
    }
}

#[test]
fn las_listas_entran_en_exportar_importar_y_restaurar() {
    let (p, q) = (Prueba::nueva(), Prueba::nueva());
    let mut a = p.abrir();
    llenar_listas(&mut a);
    p.es("2026-12-24");
    let (listas, elementos, texto) = (las_listas(&a), los_elementos(&a), todo(&a));
    assert_eq!(elementos[0].etiquetas, ["drama", "de mi madre"]);
    assert_eq!(elementos[0].valores[&2], "En casa");
    let mut b = q.abrir();
    b.importar(&texto).unwrap();
    assert_eq!((las_listas(&b), los_elementos(&b)), (listas, elementos));

    // La copia del día nuevo sale antes del borrado, y trae la lista entera.
    a.escribir(|tx| listas::borrar(tx, 1)).unwrap();
    assert_eq!(contar(&a, "valor") + contar(&a, "elemento"), 0);
    a.restaurar("diaria-2026-12-24.db").unwrap();
    assert_eq!(todo(&a), texto);
}

#[test]
fn quitar_un_campo_de_siempre_no_borra_lo_escrito_y_borrar_uno_propio_si() {
    let p = Prueba::nueva();
    let mut a = p.abrir();
    llenar_listas(&mut a);
    let antes = los_elementos(&a);
    let mut l = las_listas(&a).remove(0);
    l.campos = vec![];
    l.propios[0].activo = false;
    a.escribir(|tx| listas::guardar(tx, &l)).unwrap();
    assert_eq!(los_elementos(&a), antes);
    assert_eq!(las_listas(&a), std::slice::from_ref(&l));
    l.propios.remove(0);
    a.escribir(|tx| listas::guardar(tx, &l)).unwrap();
    assert_eq!(los_elementos(&a)[0].valores, [(2, "En casa".into())].into());
}

#[test]
fn deshacer_un_borrado_lo_devuelve_exacto_aunque_se_haya_anadido_algo_despues() {
    let p = Prueba::nueva();
    let mut a = p.abrir();
    llenar_listas(&mut a);
    let elementos = los_elementos(&a);
    a.escribir(|tx| listas::borrar_elementos(tx, &[2])).unwrap();
    let nuevo = a
        .escribir(|tx| listas::guardar_elementos(tx, &[elemento(1, "Otra", &[])]))
        .unwrap();
    assert_eq!(nuevo, [3], "el número del borrado no se reutiliza");
    a.escribir(|tx| listas::reponer(tx, None, &elementos[1..]))
        .unwrap();
    assert_eq!(los_elementos(&a)[..2], elementos[..]);

    let texto = todo(&a);
    let (l, elementos) = (las_listas(&a).remove(0), los_elementos(&a));
    a.escribir(|tx| listas::borrar(tx, 1)).unwrap();
    a.escribir(|tx| listas::reponer(tx, Some(&l), &elementos))
        .unwrap();
    assert_eq!(todo(&a), texto);
}

#[test]
fn duplicar_copia_los_campos_y_cada_valor_va_al_suyo() {
    let p = Prueba::nueva();
    let mut a = p.abrir();
    llenar_listas(&mut a);
    a.escribir(|tx| listas::duplicar(tx, 1, "Copia", "2026-12-24", true))
        .unwrap();
    a.escribir(|tx| listas::duplicar(tx, 1, "Vacía", "2026-12-24", false))
        .unwrap();
    let listas = las_listas(&a);
    let nombres: Vec<_> = listas.iter().map(|l| l.nombre.as_str()).collect();
    assert_eq!(nombres, ["Películas", "Copia", "Vacía"]);
    let elementos = los_elementos(&a);
    let copiado = elementos
        .iter()
        .find(|e| e.lista_id == 2 && e.nombre == "Volver 🎬")
        .unwrap();
    let campo = listas[1].propios[1].id.unwrap();
    assert_ne!(campo, 2);
    assert_eq!(copiado.valores[&campo], "En casa");
    assert_eq!((elementos.len(), copiado.valores.len()), (4, 2));
    // Borrar la copia no toca la original.
    a.escribir(|tx| listas::borrar(tx, 2)).unwrap();
    assert_eq!(los_elementos(&a), elementos[..2]);
}

#[test]
fn los_elementos_entran_todos_o_ninguno() {
    let p = Prueba::nueva();
    let mut a = p.abrir();
    llenar_listas(&mut a);
    let antes = todo(&a);
    let bueno = elemento(1, "Buena", &[]);
    let malos = [
        Elemento {
            enlace: "file:///etc/passwd".into(),
            ..bueno.clone()
        },
        Elemento {
            enlace: "javascript:alert(1)".into(),
            ..bueno.clone()
        },
        Elemento {
            nota: Some(101),
            ..bueno.clone()
        },
        Elemento {
            precio: Some(-1),
            ..bueno.clone()
        },
        Elemento {
            hecho: Some("2026-02-30".into()),
            ..bueno.clone()
        },
        Elemento {
            nombre: "  ".into(),
            ..bueno.clone()
        },
        Elemento {
            lista_id: 9,
            ..bueno.clone()
        },
        Elemento {
            id: Some(99),
            ..bueno.clone()
        },
        elemento(1, "Campo de nadie", &[(77, "x")]),
    ];
    for malo in malos {
        assert!(a
            .escribir(|tx| listas::guardar_elementos(tx, &[bueno.clone(), malo]))
            .is_err());
    }
    assert!(a
        .escribir(|tx| listas::ordenar_elementos(tx, &[2, 1, 99]))
        .is_err());
    assert_eq!(todo(&a), antes);
    a.escribir(|tx| listas::ordenar_elementos(tx, &[2, 1]))
        .unwrap();
    assert_eq!(los_elementos(&a)[1].orden, 1);
}

#[test]
fn el_csv_no_se_sale_de_su_carpeta_ni_pisa_otro() {
    let p = Prueba::nueva();
    let a = p.abrir();
    let carpeta = p.carpeta.join("exportaciones");
    let nombre = |lista: &str| {
        let ruta = a.exportar_csv(&carpeta, lista, "a;b").unwrap();
        assert_eq!(ruta.parent().unwrap(), carpeta);
        ruta.file_name().unwrap().to_str().unwrap().to_string()
    };
    assert_eq!(
        nombre("Sitios para comer"),
        "Sitios-para-comer-2026-12-23.csv"
    );
    assert_eq!(
        nombre("Sitios para comer"),
        "Sitios-para-comer-2026-12-23-2.csv"
    );
    assert_eq!(nombre("../../etc/passwd"), "etc-passwd-2026-12-23.csv");
    assert_eq!(nombre("🎬"), "lista-2026-12-23.csv");
}

// --- JSON

#[test]
fn exportar_e_importar_en_otro_equipo() {
    let (p, q) = (Prueba::nueva(), Prueba::nueva());
    let mut a = p.abrir();
    llenar(&mut a);
    let ruta = a.exportar(&p.carpeta).unwrap();
    let texto = fs::read_to_string(&ruta).unwrap();
    assert!(texto.contains("\"version\": 9"));
    assert_ne!(a.exportar(&p.carpeta).unwrap(), ruta, "no pisa la anterior");
    let mut b = q.abrir();
    b.importar(&texto).unwrap();
    assert_eq!(todo(&b), todo(&a));
}

/// El álbum, los trofeos y los avisos pendientes son ajustes: viajan con lo demás.
#[test]
fn el_album_entra_en_exportar_importar_y_restaurar() {
    let album = |a: &Almacen| -> Vec<(String, String)> {
        let mut c = a
            .base()
            .unwrap()
            .prepare("SELECT clave, valor FROM ajuste WHERE clave LIKE 'sorpresa%' OR clave LIKE 'salida.%' OR clave LIKE 'trofeos.%' ORDER BY clave")
            .unwrap();
        let filas = c.query_map([], |f| Ok((f.get(0)?, f.get(1)?))).unwrap();
        filas.map(Result::unwrap).collect()
    };
    let (p, q) = (Prueba::nueva(), Prueba::nueva());
    let mut a = p.abrir();
    a.escribir(|tx| {
        for (clave, valor) in [
            ("sorpresa.gato", "12|2026-12-23T10:00|2026-12-28T18:30"),
            (
                "sorpresa.pescador.dorado",
                "1|2026-12-24T09:15|2026-12-24T09:15",
            ),
            (
                "sorpresa.dragon.lluvia",
                "1|2026-12-24T11:00|2026-12-24T11:00",
            ),
            ("salida.ovni", "2026-12-25T22:00"),
            ("trofeos.avisar", "dragon,pescador.dorado"),
        ] {
            ajustar(tx, clave, Some(valor))?;
        }
        Ok(())
    })
    .unwrap();
    let antes = album(&a);
    assert_eq!(antes.len(), 5);
    let texto = fs::read_to_string(a.exportar(&p.carpeta).unwrap()).unwrap();
    let mut b = q.abrir();
    b.importar(&texto).unwrap();
    assert_eq!(album(&b), antes);

    p.es("2026-12-29");
    a.copia_diaria();
    a.escribir(|tx| {
        for (clave, _) in &antes {
            ajustar(tx, clave, None)?;
        }
        Ok(())
    })
    .unwrap();
    assert!(album(&a).is_empty());
    a.restaurar("diaria-2026-12-29.db").unwrap();
    assert_eq!(album(&a), antes);
}

#[test]
fn importar_mal_no_cambia_nada() {
    let p = Prueba::nueva();
    let mut a = p.abrir();
    llenar(&mut a);
    let antes = todo(&a);
    // Cada caso estropea una sola cosa de una exportación buena, casi siempre al final.
    let casos = [
        (
            "\"formato\": \"lumbre\"",
            "\"formato\": \"otra\"",
            "no es una exportación",
        ),
        ("\"version\": 9", "\"version\": 10", "versión 10"),
        ("\"version\": 9", "\"version\": 0", "qué versión"),
        ("\"version\": 9", "\"version\": \"1\"", "qué versión"),
        ("\"pausa\": [", "\"pausas\": [", "tabla desconocida"),
        (
            "\"motivo\":\"viaje\"",
            "\"motivo\":\"pereza\"",
            "«pausa», fila",
        ),
        (
            "\"motivo\":\"viaje\"",
            "\"motivo\":\"viaje\",\"x\":1",
            "campo desconocido",
        ),
        (
            "\"desde\":\"2026-12-22\"",
            "\"desde\":\"2026-02-30\"",
            "«pausa», fila",
        ),
        ("\"valor\":750", "\"valor\":7.5", "número entero"),
        ("\"valor\":750", "\"valor\":true", "«valor»"),
        ("\"valor\":750", "\"valor\":null", "«registro», fila"),
        ("\"tipo\":\"dejar\"", "\"tipo\":\"otro\"", "«habito», fila"),
        (
            "\"habito_config\": [",
            "\"habito_config\": [{},",
            "«habito_config», fila 1",
        ),
    ];
    for (bueno, malo, motivo) in casos {
        assert!(antes.contains(bueno), "el caso no aplica: {bueno}");
        let e = error(a.importar(&antes.replacen(bueno, malo, 1)));
        assert!(e.contains(motivo), "{malo}: {e}");
    }
    assert!(error(a.importar(&antes[..antes.len() / 2])).contains("JSON válido"));
    // Registros de un hábito que no está, y un hábito sin configuración.
    let sin_filas_de = |tabla: &str, id: &str| {
        let mut raiz: serde_json::Value = serde_json::from_str(&antes).unwrap();
        let filas = raiz["tablas"][tabla].as_array_mut().unwrap();
        filas.retain(|f| f[id] != 4);
        raiz.to_string()
    };
    assert!(error(a.importar(&sin_filas_de("habito", "id"))).contains("no son de nadie"));
    assert!(
        error(a.importar(&sin_filas_de("habito_config", "habito_id"))).contains("fecha de inicio")
    );
    assert_eq!(todo(&a), antes);
    // Y si todo se valida antes, ni siquiera se ha llegado a hacer la copia previa.
    assert!(!p
        .copias()
        .iter()
        .any(|c| c.starts_with("antes-de-importar")));
}

#[test]
fn si_se_corta_al_sustituir_queda_lo_de_antes() {
    let p = Prueba::nueva();
    let mut a = p.abrir();
    llenar(&mut a);
    let antes = todo(&a);
    let vacia = base::en_memoria(MIGRACIONES).unwrap();
    {
        let actual = a.conexion.as_mut().unwrap();
        let paso = rusqlite::backup::Backup::new(&vacia, actual).unwrap();
        paso.step(3).unwrap();
    }
    assert_eq!(todo(&a), antes);
}

#[test]
fn una_exportacion_antigua_se_actualiza_al_importarla() {
    let (p, q) = (Prueba::nueva(), Prueba::nueva());
    let mut a = p.abrir();
    llenar(&mut a);
    let mut b = q.abrir_con(CON_REHACER);
    b.importar(&todo(&a)).unwrap();
    assert_eq!(version(&b), CON_REHACER.len());
    assert!(todo(&b).contains("Gimnasio"));
}

// --- La segunda carpeta

use segunda::{Clase, Segunda};

struct DosCarpetas {
    p: Prueba,
    usb: PathBuf,
}
impl DosCarpetas {
    fn nuevas() -> (Self, Almacen, Segunda) {
        let p = Prueba::nueva();
        let usb = p.carpeta.with_extension("usb");
        fs::create_dir_all(&usb).unwrap();
        let mut a = p.abrir();
        llenar(&mut a);
        let s = Segunda::abrir(&p.carpeta, false);
        assert_eq!(clase_de(&s), Clase::SinElegir);
        s.usar(&usb).unwrap();
        (DosCarpetas { p, usb }, a, s)
    }
    fn alli(&self) -> Vec<String> {
        let mut nombres: Vec<String> = fs::read_dir(&self.usb)
            .unwrap()
            .map(|e| e.unwrap().file_name().into_string().unwrap())
            .filter(|n| n != "lumbre-copias.txt")
            .collect();
        nombres.sort();
        nombres
    }
    /// Quita el USB y deja en su sitio la carpeta vacía donde se monta.
    fn quitar(&self) {
        fs::rename(&self.usb, self.usb.with_extension("fuera")).unwrap();
        fs::create_dir(&self.usb).unwrap();
    }
    fn poner(&self) {
        fs::remove_dir_all(&self.usb).unwrap();
        fs::rename(self.usb.with_extension("fuera"), &self.usb).unwrap();
    }
}
impl Drop for DosCarpetas {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(&self.usb);
        let _ = fs::remove_dir_all(self.usb.with_extension("fuera"));
    }
}
fn clase_de(s: &Segunda) -> Clase {
    serde_json::from_value::<String>(serde_json::to_value(s.estado()).unwrap()["clase"].take())
        .map(|c| match c.as_str() {
            "sin_elegir" => Clase::SinElegir,
            "copiando" => Clase::Copiando,
            "al_dia" => Clase::AlDia,
            "no_disponible" => Clase::NoDisponible,
            _ => Clase::Fallo,
        })
        .unwrap()
}

#[test]
fn cada_copia_va_tambien_a_la_segunda_carpeta_y_se_puede_abrir() {
    let (d, mut a, s) = DosCarpetas::nuevas();
    assert!(s.poner_al_dia());
    assert_eq!(clase_de(&s), Clase::AlDia);
    a.copia_a_mano().unwrap();
    d.p.es("2026-12-24");
    a.escribir(|tx| habitos::borrar(tx, 1)).unwrap();
    s.poner_al_dia();
    assert_eq!(d.alli(), d.p.copias());
    assert_eq!(d.alli().len(), 3);
    for nombre in d.alli() {
        base::abrir_existente(&d.usb.join(nombre), MIGRACIONES.len()).unwrap();
    }
    // Repetirlo no cambia nada, y abrir otra vez la app se acuerda.
    assert!(!s.poner_al_dia());
    let otra = Segunda::abrir(&d.p.carpeta, false);
    otra.poner_al_dia();
    assert_eq!(otra.estado(), s.estado());
}

#[test]
fn sin_la_segunda_carpeta_la_principal_se_hace_igual_y_luego_se_pone_al_dia() {
    let (d, mut a, s) = DosCarpetas::nuevas();
    s.poner_al_dia();
    d.quitar();
    for dia in ["2026-12-24", "2026-12-25"] {
        d.p.es(dia);
        a.escribir(|tx| hoy::ajustar(tx, "x", Some(dia))).unwrap();
        assert!(d.p.copias().contains(&format!("diaria-{dia}.db")));
        s.poner_al_dia();
        assert_eq!(clase_de(&s), Clase::NoDisponible);
    }
    // En la carpeta vacía donde se monta no se escribe nada.
    assert!(d.alli().is_empty() && !d.usb.join("lumbre-copias.txt").exists());
    d.poner();
    assert!(s.poner_al_dia());
    assert_eq!(d.alli(), d.p.copias());
    assert_eq!(clase_de(&s), Clase::AlDia);
}

#[test]
fn la_segunda_conserva_las_14_ultimas_y_solo_borra_lo_suyo() {
    let (d, mut a, s) = DosCarpetas::nuevas();
    // De otro ordenador, del usuario, y a medias de un apagón nuestro.
    fs::write(d.usb.join("diaria-2020-01-01.db"), "de otro sitio").unwrap();
    fs::write(d.usb.join("diaria-2026-12-24.db"), "de otro ordenador").unwrap();
    fs::write(d.usb.join("diario.db"), "mis cosas").unwrap();
    fs::write(d.usb.join("diaria-2026-12-01.db.tmp"), "a medias").unwrap();
    fs::write(d.usb.join("foto.tmp"), "mía").unwrap();
    for i in 0..20 {
        d.p.es(&format!("2027-01-{:02}", i + 1));
        if i == 0 {
            d.p.es("2026-12-24");
        }
        a.escribir(|tx| hoy::ajustar(tx, "x", Some(&i.to_string())))
            .unwrap();
        s.poner_al_dia();
    }
    let ajenas = [
        "diaria-2020-01-01.db",
        "diaria-2026-12-24.db",
        "diario.db",
        "foto.tmp",
    ];
    for ajena in ajenas {
        assert!(d.alli().contains(&ajena.to_string()), "{ajena}");
    }
    assert_eq!(
        fs::read_to_string(d.usb.join("diaria-2026-12-24.db")).unwrap(),
        "de otro ordenador"
    );
    let nuestras: Vec<String> = d
        .alli()
        .into_iter()
        .filter(|n| !ajenas.contains(&n.as_str()))
        .collect();
    assert_eq!(nuestras, d.p.copias());
    assert_eq!(nuestras.len(), 14);

    // Las hechas a mano siguen la misma cuenta, sin quitarle sitio a las diarias.
    for i in 0..16 {
        *d.p.ahora.lock().unwrap() = format!("2027-01-20T11-00-{i:02}");
        a.copia_a_mano().unwrap();
        s.poner_al_dia();
    }
    let a_mano = |l: Vec<String>| l.iter().filter(|n| n.starts_with("a-mano")).count();
    assert_eq!((a_mano(d.alli()), a_mano(d.p.copias())), (14, 14));
}

#[test]
fn una_copia_mala_no_llega_y_no_impide_las_demas() {
    let (d, a, s) = DosCarpetas::nuevas();
    fs::write(d.p.carpeta.join("copias/diaria-2026-12-20.db"), "rota").unwrap();
    a.copia_a_mano().unwrap();
    s.poner_al_dia();
    assert_eq!(clase_de(&s), Clase::Fallo);
    assert_eq!(d.alli().len(), 2);
    assert!(d
        .alli()
        .iter()
        .all(|n| !n.contains("12-20") && n.ends_with(".db")));
}

#[test]
fn no_deja_elegir_la_principal() {
    let (d, _a, s) = DosCarpetas::nuevas();
    let otra = Prueba::nueva();
    let _b = otra.abrir();
    let dentro = d.p.carpeta.join("copias/dentro");
    fs::create_dir(&dentro).unwrap();
    let mut malas = vec![
        d.p.carpeta.clone(),
        d.p.carpeta.join("copias"),
        dentro,
        otra.carpeta.join("copias"),
        otra.carpeta.clone(),
    ];
    // En Windows, crear un enlace pide permisos de administrador.
    if cfg!(unix) {
        malas.push(d.usb.join("enlace"));
        #[cfg(unix)]
        std::os::unix::fs::symlink(d.p.carpeta.join("copias"), d.usb.join("enlace")).unwrap();
    }
    for mala in malas {
        assert!(error(s.usar(&mala)).contains("Ahí ya están"), "{mala:?}");
    }
    assert!(s.usar(Path::new("/no/existe")).is_err());
    s.poner_al_dia();
    assert_eq!(clase_de(&s), Clase::AlDia);
}

#[test]
fn se_restaura_desde_la_segunda_aunque_la_principal_no_este() {
    let (d, mut a, s) = DosCarpetas::nuevas();
    let buena = todo(&a);
    let nombre = a.copia_a_mano().unwrap();
    s.poner_al_dia();
    a.escribir(|tx| habitos::borrar(tx, 1)).unwrap();
    let cambiada = todo(&a);
    fs::remove_file(d.p.carpeta.join("copias").join(&nombre)).unwrap();
    assert!(s.listar().unwrap().iter().any(|c| c.nombre == nombre));
    a.restaurar_bytes(&s.leer(&nombre).unwrap()).unwrap();
    assert_eq!(todo(&a), buena);
    // Antes ha guardado lo que había.
    let previa =
        d.p.copias()
            .into_iter()
            .find(|n| n.starts_with("antes-de-restaurar"))
            .unwrap();
    a.restaurar(&previa).unwrap();
    assert_eq!(todo(&a), cambiada);

    // Nada que no sea una copia de esa carpeta, y una rota no cambia nada.
    for mal in ["../lumbre.db", "lumbre-copias.txt", "diaria-1999-01-01.db"] {
        assert!(s.leer(mal).is_err(), "{mal}");
    }
    assert!(a.restaurar_bytes(b"rota").is_err());
    assert_eq!(todo(&a), cambiada);
}

#[test]
fn dejar_de_usarla_no_borra_nada_y_volver_a_elegirla_no_repite() {
    let (d, _a, s) = DosCarpetas::nuevas();
    s.poner_al_dia();
    let habia = d.alli();
    s.dejar().unwrap();
    assert_eq!(clase_de(&s), Clase::SinElegir);
    assert_eq!(d.alli(), habia);
    s.usar(&d.usb).unwrap();
    s.poner_al_dia();
    assert_eq!(d.alli(), habia);
    // Si se pierde lo anotado, se dice: callarlo sería dejar de hacer copias.
    fs::write(d.p.carpeta.join("segunda.json"), "{roto").unwrap();
    assert_eq!(clase_de(&Segunda::abrir(&d.p.carpeta, false)), Clase::Fallo);
}
