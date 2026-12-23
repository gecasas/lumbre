#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

#[cfg(feature = "medir")]
mod medir;

/// En Wayland, GTK 3 no se entera de que la ventana está minimizada y el paisaje seguiría gastando
/// CPU sin que nadie lo vea. A través de XWayland sí lo sabe y `document.hidden` funciona.
/// Se respeta `GDK_BACKEND` si alguien lo fija a mano.
#[cfg(target_os = "linux")]
fn elegir_entorno_grafico() {
    use std::env;
    if env::var_os("GDK_BACKEND").is_none() && env::var_os("DISPLAY").is_some() {
        env::set_var("GDK_BACKEND", "x11");
    }
}

fn main() {
    #[cfg(target_os = "linux")]
    elegir_entorno_grafico();

    let app = tauri::Builder::default();

    #[cfg(feature = "medir")]
    let app = app
        .invoke_handler(tauri::generate_handler![medir::escena, medir::anotar])
        .setup(|app| {
            medir::preparar_ventana(app);
            Ok(())
        });

    app.run(tauri::generate_context!())
        .expect("no se pudo arrancar Lumbre");
}
