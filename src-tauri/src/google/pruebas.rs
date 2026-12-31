//! Con un llavero de mentira y un servidor de este ordenador. Ni el llavero de verdad ni Google.

use super::*;
use std::{collections::HashMap, env, process, sync::Arc};

const SECRETO: &str = "0123456789abcdef0123456789abcdef";
const ICS: &[u8] = b"BEGIN:VCALENDAR\r\nX-WR-CALNAME:Inventado\r\nEND:VCALENDAR\r\n";

fn enlace(quien: &str) -> String {
    format!("https://calendar.google.com/calendar/ical/{quien}%40example.com/private-{SECRETO}/basic.ics")
}

#[derive(Default, Clone)]
struct DeMentira {
    dentro: Arc<Mutex<HashMap<String, Enlace>>>,
    roto: Arc<Mutex<bool>>,
}
impl DeMentira {
    fn mirar(&self) -> Result<(), FalloLlavero> {
        if *self.roto.lock().unwrap() {
            return Err(FalloLlavero::SinLlavero);
        }
        Ok(())
    }
    fn cuantos(&self) -> usize {
        self.dentro.lock().unwrap().len()
    }
}
impl Llavero for DeMentira {
    fn guardar(&self, clave: &str, enlace: &Enlace) -> Result<(), FalloLlavero> {
        self.mirar()?;
        self.dentro
            .lock()
            .unwrap()
            .insert(clave.into(), enlace.clone());
        Ok(())
    }
    fn leer(&self, clave: &str) -> Result<Enlace, FalloLlavero> {
        self.mirar()?;
        let dentro = self.dentro.lock().unwrap();
        dentro.get(clave).cloned().ok_or(FalloLlavero::NoEsta)
    }
    fn borrar(&self, clave: &str) -> Result<(), FalloLlavero> {
        self.mirar()?;
        self.dentro.lock().unwrap().remove(clave);
        Ok(())
    }
}

struct Prueba {
    carpeta: PathBuf,
    llavero: DeMentira,
    almacen: Mutex<Almacen>,
}
impl Prueba {
    fn nueva() -> Self {
        crate::procesos::copias::ocupar();
        static N: AtomicU32 = AtomicU32::new(0);
        let n = N.fetch_add(1, Ordering::Relaxed);
        let carpeta = env::temp_dir().join(format!("lumbre-google-{}-{n}", process::id()));
        fs::create_dir_all(&carpeta).unwrap();
        let almacen = Mutex::new(Almacen::abrir(&carpeta, None, "1.0.0", false));
        Prueba {
            carpeta,
            llavero: DeMentira::default(),
            almacen,
        }
    }
    /// Con un servidor que contesta eso, por orden.
    fn google(&self, respuestas: Vec<(&'static str, &[u8])>) -> Google {
        let respuestas = respuestas.into_iter().map(|(e, c)| (e, c.to_vec()));
        let servidor = red::pruebas::servidor(respuestas.collect());
        Google::con(
            &self.carpeta,
            Box::new(self.llavero.clone()),
            Some(servidor),
        )
    }
    fn descargados(&self) -> usize {
        archivos(&self.carpeta.join("google")).count()
    }
    fn hay(&self) -> Vec<Calendario> {
        calendarios(&self.almacen).unwrap()
    }
}
impl Drop for Prueba {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(&self.carpeta);
    }
}

/// Todos los archivos de la carpeta de los datos, con lo que llevan dentro.
fn todo_lo_escrito(carpeta: &Path) -> Vec<(PathBuf, Vec<u8>)> {
    archivos(carpeta)
        .flat_map(|a| match a.is_dir() {
            true => todo_lo_escrito(&a),
            // Con la base abierta, Windows no deja leer el cerrojo. Está vacío.
            false if a.ends_with("lumbre.lock") => {
                assert_eq!(fs::metadata(&a).unwrap().len(), 0);
                vec![]
            }
            false => vec![(a.clone(), fs::read(&a).unwrap())],
        })
        .collect()
}

#[test]
fn el_enlace_solo_esta_en_el_llavero() {
    let p = Prueba::nueva();
    let g = p.google(vec![("200 OK", ICS); 3]);
    let id = g
        .conectar(&p.almacen, &enlace("ana"), "Personal", "cielo")
        .unwrap();
    g.actualizar(&p.almacen, id).unwrap();
    g.cambiar_enlace(&p.almacen, id, &enlace("eva")).unwrap();
    assert_eq!(p.llavero.cuantos(), 1);
    {
        let almacen = p.almacen.lock().unwrap();
        almacen.exportar(&p.carpeta.join("exportaciones")).unwrap();
        almacen.copia_a_mano().unwrap();
    }
    let escrito = todo_lo_escrito(&p.carpeta);
    let nombres = |que: &str| {
        escrito
            .iter()
            .filter(|(a, _)| a.to_string_lossy().contains(que))
            .count()
    };
    assert!(nombres("lumbre.db") > 0 && nombres("copias") > 1 && nombres("exportaciones") == 1);
    for (archivo, dentro) in &escrito {
        for secreto in [SECRETO, "private-", "%40example.com"] {
            let esta = dentro
                .windows(secreto.len())
                .any(|t| t == secreto.as_bytes());
            assert!(!esta, "«{secreto}» en {}", archivo.display());
        }
    }
    // Lo descargado no entra ni en la base ni en lo exportado.
    let con_eventos: Vec<_> = escrito
        .iter()
        .filter(|(_, d)| d.windows(9).any(|t| t == b"Inventado"))
        .collect();
    assert_eq!(con_eventos.len(), 1);
    assert!(con_eventos[0].0.starts_with(p.carpeta.join("google")));
}

#[test]
fn si_algo_falla_al_conectar_no_queda_nada() {
    let p = Prueba::nueva();
    let g = p.google(vec![
        ("404 Not Found", b""),
        ("200 OK", b"<html>"),
        ("200 OK", ICS),
        ("200 OK", ICS),
    ]);
    let conectar = |texto: &str, nombre: &str| g.conectar(&p.almacen, texto, nombre, "cielo");
    let mal = |r: Res<i64>| r.unwrap_err().to_string();
    assert!(mal(conectar("https://malo.es", "x")).contains("no es el enlace"));
    assert!(mal(conectar(&enlace("ana"), "x")).contains("no existe"));
    assert!(mal(conectar(&enlace("ana"), "x")).contains("no es un calendario"));
    // Sin llavero se avisa, y no se guarda de otra forma.
    *p.llavero.roto.lock().unwrap() = true;
    assert_eq!(mal(conectar(&enlace("ana"), "x")), SinLlavero.to_string());
    *p.llavero.roto.lock().unwrap() = false;
    // Si la base no lo acepta, el enlace tampoco se queda.
    assert!(conectar(&enlace("ana"), " ").is_err());
    assert_eq!(
        (p.hay().len(), p.llavero.cuantos(), p.descargados()),
        (0, 0, 0)
    );
    // El servidor ya se ha ido: es como estar sin conexión.
    assert!(mal(conectar(&enlace("ana"), "x")).contains("internet"));
    for texto in [
        mal(conectar("https://malo.es/abc", "x")),
        mal(conectar(&enlace("ana"), "x")),
    ] {
        assert!(!texto.contains("malo.es") && !texto.contains("private-"));
    }
}

#[test]
fn un_fallo_al_actualizar_no_borra_lo_que_habia() {
    let p = Prueba::nueva();
    let g = p.google(vec![
        ("200 OK", ICS),
        ("503 No", b""),
        ("200 OK", b"BEGIN:VCALENDAR cortado"),
        ("404 No", b""),
    ]);
    let id = g
        .conectar(&p.almacen, &enlace("ana"), "x", "cielo")
        .unwrap();
    let clave = p.hay()[0].clave.clone();
    for motivo in [Motivo::Red, Motivo::Raro, Motivo::Enlace, Motivo::Red] {
        assert_eq!(g.actualizar(&p.almacen, id), Err(motivo));
        assert_eq!(fs::read(g.archivo(&clave)).unwrap(), ICS);
    }
    *p.llavero.roto.lock().unwrap() = true;
    assert_eq!(g.actualizar(&p.almacen, id), Err(Motivo::Llavero));
    assert!(g.actualizado(&clave).is_some());
}

#[test]
fn al_quitarlo_se_van_su_enlace_sus_eventos_y_sus_ocultos() {
    let p = Prueba::nueva();
    let g = p.google(vec![("200 OK", ICS); 2]);
    let id = g
        .conectar(&p.almacen, &enlace("ana"), "Uno", "cielo")
        .unwrap();
    assert!(g
        .conectar(&p.almacen, &enlace("ana"), "Otra vez", "cielo")
        .unwrap_err()
        .to_string()
        .contains("«Uno»"));
    let otro = g
        .conectar(&p.almacen, &enlace("eva"), "Dos", "menta")
        .unwrap();
    let oculto = |calendario_id| Oculto {
        id: None,
        calendario_id,
        uid: "a@google.com".into(),
        ocurrencia: None,
        titulo: "x".into(),
        fecha: "2026-12-30".into(),
    };
    p.almacen
        .lock()
        .unwrap()
        .escribir(|tx| {
            tabla::ocultar(tx, &oculto(id))?;
            tabla::ocultar(tx, &oculto(otro))
        })
        .unwrap();
    // Con el llavero cerrado no se quita a medias, salvo que se pida.
    *p.llavero.roto.lock().unwrap() = true;
    assert!(g.quitar(&p.almacen, id, false).is_err());
    assert_eq!((p.hay().len(), p.descargados()), (2, 2));
    *p.llavero.roto.lock().unwrap() = false;
    g.quitar(&p.almacen, id, false).unwrap();
    assert_eq!(
        (p.hay().len(), p.llavero.cuantos(), p.descargados()),
        (1, 1, 1)
    );
    let quedan = tabla::leer_ocultos(p.almacen.lock().unwrap().base().unwrap()).unwrap();
    assert_eq!(quedan.len(), 1);
    *p.llavero.roto.lock().unwrap() = true;
    g.quitar(&p.almacen, otro, true).unwrap();
    assert_eq!((p.hay().len(), p.descargados()), (0, 0));
}

#[test]
fn restaurar_conserva_el_enlace_del_que_sigue_y_olvida_el_del_que_no() {
    let p = Prueba::nueva();
    let g = p.google(vec![("200 OK", ICS); 2]);
    g.conectar(&p.almacen, &enlace("ana"), "Uno", "cielo")
        .unwrap();
    let copia = p.almacen.lock().unwrap().copia_a_mano().unwrap();
    g.conectar(&p.almacen, &enlace("eva"), "Dos", "menta")
        .unwrap();
    g.tras_sustituir(&p.almacen, |a| a.restaurar(&copia))
        .unwrap();
    assert_eq!(p.hay().len(), 1);
    assert_eq!((p.llavero.cuantos(), p.descargados()), (1, 1));
    assert!(p.llavero.leer(&p.hay()[0].clave).is_ok());
}

#[test]
fn antes_de_restaurar_se_sabe_cuales_hay_que_volver_a_conectar() {
    let p = Prueba::nueva();
    let g = p.google(vec![("200 OK", ICS); 4]);
    let conectar = |quien: &str, nombre: &str| {
        g.conectar(&p.almacen, &enlace(quien), nombre, "cielo")
            .unwrap()
    };
    let copiar = || p.almacen.lock().unwrap().copia_a_mano().unwrap();
    let avisa = |copia: &str| {
        let nueva = p.almacen.lock().unwrap().leer_copia(copia).unwrap();
        let r = g.por_reconectar(&p.almacen, &nueva).unwrap();
        (r.nombres, r.sin_nombre)
    };
    let son = |nombres: &[&str]| (nombres.iter().map(|n| n.to_string()).collect(), 0);
    let vacia = copiar();
    let uno = conectar("ana", "Uno");
    let con_uno = copiar();
    conectar("eva", "Dos");
    let con_dos = copiar();
    // Los que siguen no se nombran; los que se van, sí.
    assert_eq!(avisa(&con_dos), son(&[]));
    assert_eq!(avisa(&con_uno), son(&["Dos"]));
    assert_eq!(avisa(&vacia), son(&["Uno", "Dos"]));
    // Uno que se quitó vuelve sin su enlace.
    g.quitar(&p.almacen, uno, false).unwrap();
    assert_eq!(avisa(&con_dos), son(&["Uno"]));
    assert_eq!(avisa(&con_uno), son(&["Dos", "Uno"]));
    // Y si se volvió a conectar, se dice una sola vez.
    conectar("ana", "Uno");
    assert_eq!(avisa(&con_dos), son(&["Uno"]));
    // Mirarlo no cambia nada.
    assert_eq!((p.hay().len(), p.llavero.cuantos()), (2, 2));
    // Lo avisado es lo que pasa.
    g.tras_sustituir(&p.almacen, |a| a.restaurar(&con_dos))
        .unwrap();
    let sin_enlace: Vec<_> = p
        .hay()
        .into_iter()
        .filter(|c| p.llavero.leer(&c.clave).is_err())
        .map(|c| c.nombre)
        .collect();
    assert_eq!(sin_enlace, ["Uno"]);
}

#[test]
fn con_la_base_danada_se_dice_cuantos_aunque_no_su_nombre() {
    let mut p = Prueba::nueva();
    let vacia = p.almacen.lock().unwrap().copia_a_mano().unwrap();
    let g = p.google(vec![("200 OK", ICS)]);
    g.conectar(&p.almacen, &enlace("ana"), "Uno", "cielo")
        .unwrap();
    let con_uno = p.almacen.lock().unwrap().copia_a_mano().unwrap();
    // Cerrarla primero: si no, el cerrojo no deja abrirla otra vez.
    p.almacen = Mutex::new(Almacen::abrir(
        &p.carpeta.join("otra"),
        None,
        "1.0.0",
        false,
    ));
    fs::write(p.carpeta.join("lumbre.db"), b"esto no es una base").unwrap();
    p.almacen = Mutex::new(Almacen::abrir(&p.carpeta, None, "1.0.0", false));
    assert!(calendarios(&p.almacen).is_err());
    let avisa = |copia: &str| {
        let nueva = p.almacen.lock().unwrap().leer_copia(copia).unwrap();
        g.por_reconectar(&p.almacen, &nueva).unwrap()
    };
    let son = |sin_nombre| PorReconectar {
        nombres: vec![],
        sin_nombre,
    };
    assert_eq!((avisa(&vacia), avisa(&con_uno)), (son(1), son(0)));
}

#[test]
fn la_app_de_prueba_no_usa_las_entradas_de_la_real() {
    // Crear el objeto no abre el llavero.
    let servidor = Some("http://127.0.0.1:9".to_string());
    let real = Google::nuevo(Path::new("/no-existe"), true, false, servidor.clone());
    let tienda = Google::nuevo(Path::new("/no-existe"), true, true, servidor.clone());
    let prueba = Google::nuevo(Path::new("/no-existe"), false, true, servidor.clone());
    // Y la real no se puede desviar de Google.
    assert_eq!((real.de_prueba, tienda.de_prueba), (None, None));
    assert_eq!(prueba.de_prueba, servidor);
}
