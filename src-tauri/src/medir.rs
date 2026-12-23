//! Apoyo para medir: escribe en la salida lo que anota la página y maneja la ventana.

use std::{env, thread, time::Duration};
use tauri::{Manager, Runtime};

#[tauri::command]
pub fn escena() -> String {
    env::var("LUMBRE_ESCENA").unwrap_or_default()
}

#[tauri::command]
pub fn anotar(linea: String) {
    println!("{linea}");
}

/// `LUMBRE_MAXIMIZAR=1` maximiza al abrir. `LUMBRE_MINIMIZAR=8,10` minimiza a los 8 segundos y restaura 10 después.
pub fn preparar_ventana<R: Runtime>(app: &tauri::App<R>) {
    let Some(ventana) = app.get_webview_window("main") else {
        return;
    };
    if env::var("LUMBRE_MAXIMIZAR").is_ok() {
        println!("{{\"maximizar\":{}}}", ventana.maximize().is_ok());
    }
    let orden = env::var("LUMBRE_MINIMIZAR").unwrap_or_default();
    let tiempos: Vec<u64> = orden.split(',').filter_map(|n| n.parse().ok()).collect();
    let [espera, dura] = tiempos[..] else {
        return;
    };
    thread::spawn(move || {
        thread::sleep(Duration::from_secs(espera));
        println!("{{\"minimizar\":{}}}", ventana.minimize().is_ok());
        thread::sleep(Duration::from_secs(dura));
        println!("{{\"restaurar\":{}}}", ventana.unminimize().is_ok());
    });
}
