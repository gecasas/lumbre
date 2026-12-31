//! La versión de la tienda no guarda nada hasta que se acepta.

use super::super::{mudanza::nota, permiso};
use super::mudanza::{foto, Paso};
use super::*;

/// Como la deja una instalación nueva: sin carpeta.
fn estrenar(p: &Paso) {
    fs::remove_dir_all(&p.nueva.carpeta).unwrap();
}

#[test]
fn sin_permiso_no_crea_ni_la_carpeta_y_vuelve_a_preguntar() {
    let (p, _) = Paso::con_datos();
    let original = foto(&p.vieja.carpeta);
    estrenar(&p);
    // Salir es cerrarla: las veces que haga falta.
    for _ in 0..3 {
        let mut a = p.abrir_pidiendo();
        assert!(a.falta_permiso() && a.hay_que_traer());
        // Aunque se le pidiera, no guarda.
        a.reintentar("1.0.0");
        assert!(a.empezar_de_cero().is_err());
        assert!(a.importar("{}").is_err());
        assert!(a.escribir(|tx| borrar(tx, 1)).is_err());
        assert!(a.copia_a_mano().is_err());
        assert!(!p.nueva.carpeta.exists());
    }
    assert_eq!(foto(&p.vieja.carpeta), original);
}

#[test]
fn al_aceptar_lo_anota_y_trae_lo_de_la_otra() {
    let (p, antes) = Paso::con_datos();
    let original = foto(&p.vieja.carpeta);
    estrenar(&p);
    let mut a = p.abrir_pidiendo();
    a.aceptar("1.0.0").unwrap();
    assert!(!a.falta_permiso() && !a.hay_que_traer());
    assert_eq!(todo(&a), antes);
    assert!(nota(&p.nueva.carpeta).is_some());
    assert_eq!(foto(&p.vieja.carpeta), original);
    let anotado = permiso::leer(&p.nueva.carpeta).unwrap();
    assert_eq!(
        serde_json::to_string(&anotado).unwrap(),
        r#"{"texto":1,"fecha":"2026-12-23T10-00-00"}"#
    );

    // No se vuelve a preguntar, y la fecha es la de entonces.
    p.nueva.es("2026-12-30");
    a.aceptar("1.0.0").unwrap();
    drop(a);
    let mut a = p.abrir_pidiendo();
    assert!(!a.falta_permiso());
    assert_eq!(todo(&a), antes);
    // Sustituir los datos no lo toca.
    let copia = a.copia_a_mano().unwrap();
    a.restaurar(&copia).unwrap();
    assert_eq!(permiso::leer(&p.nueva.carpeta), Some(anotado));
}

#[test]
fn con_la_otra_abierta_el_permiso_queda_anotado_y_luego_sigue() {
    let (p, antes) = Paso::con_datos();
    estrenar(&p);
    let otra = p.vieja.abrir();
    let mut a = p.abrir_pidiendo();
    a.aceptar("1.0.0").unwrap();
    assert_eq!(clase(&a), Some(OtraAbierta));
    assert!(!a.falta_permiso() && !p.nueva.db().exists());
    drop(otra);
    a.reintentar("1.0.0");
    assert_eq!(todo(&a), antes);
}

#[test]
fn sin_nada_que_traer_empieza_vacia_al_aceptar() {
    let (p, _) = Paso::con_datos();
    estrenar(&p);
    fs::remove_dir_all(&p.vieja.carpeta).unwrap();
    let mut a = p.abrir_pidiendo();
    assert!(a.falta_permiso() && !a.hay_que_traer());
    a.aceptar("1.0.0").unwrap();
    assert_eq!(clase(&a), None);
}

#[test]
fn un_permiso_viejo_o_roto_no_vale_y_no_se_pierde_nada() {
    let (p, antes) = Paso::con_datos();
    p.abrir_pidiendo().aceptar("1.0.0").unwrap();
    let archivo = p.nueva.carpeta.join("consentimiento.json");
    for malo in [r#"{"texto":0,"fecha":"2026-01-01T10-00-00"}"#, "", "{}"] {
        fs::write(&archivo, malo).unwrap();
        let guardado = foto(&p.nueva.carpeta);
        let mut a = p.abrir_pidiendo();
        assert!(a.falta_permiso() && !a.hay_que_traer(), "{malo}");
        assert_eq!(foto(&p.nueva.carpeta), guardado, "{malo}");
        a.aceptar("1.0.0").unwrap();
        assert_eq!(todo(&a), antes);
    }
    // Si el archivo falta con los datos ya abiertos, se sigue: se pregunta al abrir otra vez.
    let a = p.abrir_pidiendo();
    fs::remove_file(&archivo).unwrap();
    assert!(!a.falta_permiso());
    drop(a);
    assert!(p.abrir_pidiendo().falta_permiso());
    // Uno de una versión posterior de Lumbre sí vale.
    fs::write(&archivo, r#"{"texto":99,"fecha":"2027-01-01T10-00-00"}"#).unwrap();
    assert!(!p.abrir_pidiendo().falta_permiso());
}

#[test]
fn si_no_se_puede_anotar_no_guarda_nada() {
    let (p, _) = Paso::con_datos();
    estrenar(&p);
    // Donde iría la carpeta hay un archivo.
    fs::write(&p.nueva.carpeta, "otra cosa").unwrap();
    let mut a = p.abrir_pidiendo();
    assert!(a.aceptar("1.0.0").is_err());
    assert!(a.falta_permiso() && a.conexion.is_err());
    fs::remove_file(&p.nueva.carpeta).unwrap();
    a.aceptar("1.0.0").unwrap();
    assert_eq!(clase(&a), None);
}

#[test]
fn la_de_la_web_no_pregunta() {
    let p = Prueba::nueva();
    let a = p.abrir();
    assert!(!a.falta_permiso());
    assert_eq!(clase(&a), None);
    assert!(!p.carpeta.join("consentimiento.json").exists());
}
