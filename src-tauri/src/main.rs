#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod datos;
#[cfg(feature = "medir")]
mod medir;

use datos::ordenes;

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

/// Después de cada pulsación, WebKit pasa varios segundos recolectando memoria en cada fotograma, aunque
/// no haya nada que recoger, y despierta a varios hilos para repartirlo. Con uno solo cuesta la mitad.
#[cfg(target_os = "linux")]
fn recolectar_con_un_hilo() {
    use std::env;
    if env::var_os("JSC_numberOfGCMarkers").is_none() {
        env::set_var("JSC_numberOfGCMarkers", "1");
    }
}

/// Abre una dirección en el navegador de siempre. La ventana de la app no navega.
fn en_el_navegador(direccion: &str) -> Result<(), String> {
    let (programa, antes): (&str, &[&str]) = if cfg!(windows) {
        ("rundll32", &["url.dll,FileProtocolHandler"])
    } else {
        ("xdg-open", &[])
    };
    std::process::Command::new(programa)
        .args(antes)
        .arg(direccion)
        .status()
        .map(|_| ())
        .map_err(|e| e.to_string())
}

/// El enlace a la fuente del tiempo.
#[tauri::command(async)]
fn abrir_open_meteo() -> Result<(), String> {
    en_el_navegador("https://open-meteo.com/")
}

/// Solo páginas de internet, y ya codificadas: nada que abra un archivo, un programa o lleve órdenes dentro.
fn es_pagina(direccion: &str) -> bool {
    let sitio = direccion
        .strip_prefix("https://")
        .or_else(|| direccion.strip_prefix("http://"));
    sitio.is_some_and(|s| s.starts_with(|c: char| c.is_ascii_alphanumeric() || c == '['))
        && direccion.len() <= 6000
        && direccion
            .chars()
            .all(|c| c.is_ascii_graphic() && !"\"<>\\^`{|}".contains(c))
}

/// Un enlace de una lista, o la búsqueda de una ubicación en el mapa. Solo al pulsarlo.
#[tauri::command(async)]
fn abrir_enlace(direccion: String) -> Result<(), String> {
    if !es_pagina(&direccion) {
        return Err("Solo se abren enlaces que empiezan por http o https.".into());
    }
    en_el_navegador(&direccion)
}

/// En Windows, la página no se entera de que la ventana está minimizada, y el paisaje seguiría gastando.
/// Al avisar a WebView2, `document.hidden` pasa a ser cierto, como en Linux.
#[cfg(windows)]
fn parar_al_minimizar(ventana: &tauri::Window, evento: &tauri::WindowEvent) {
    use std::sync::atomic::{AtomicBool, Ordering::SeqCst};
    use tauri::Manager;
    static MINIMIZADA: AtomicBool = AtomicBool::new(false);

    let tauri::WindowEvent::Resized(tamano) = evento else {
        return;
    };
    // Minimizada, la ventana dice que mide 0.
    let minimizada = tamano.width == 0;
    if MINIMIZADA.swap(minimizada, SeqCst) == minimizada {
        return;
    }
    let Some(pagina) = ventana.get_webview_window(ventana.label()) else {
        return;
    };
    // Desde otro hilo, para que espere su turno: en mitad de este aviso, la ventana se queda colgada.
    // Si algo falla, solo se gasta un poco más.
    std::thread::spawn(move || {
        pagina.with_webview(|vista| {
            let _ = unsafe { vista.controller().SetIsVisible(!MINIMIZADA.load(SeqCst)) };
        })
    });
}

fn main() {
    #[cfg(target_os = "linux")]
    {
        elegir_entorno_grafico();
        recolectar_con_un_hilo();
    }

    let app = tauri::Builder::default();
    #[cfg(windows)]
    let app = app.on_window_event(parar_al_minimizar);
    app.invoke_handler(tauri::generate_handler![
        ordenes::cargar,
        ordenes::crear_habito,
        ordenes::crear_varios,
        ordenes::editar_habito,
        ordenes::borrar_habito,
        ordenes::marcar,
        ordenes::no_hecho,
        ordenes::cambiar_pausas,
        ordenes::crear_tarjeta,
        ordenes::editar_tarjeta,
        ordenes::borrar_tarjeta,
        ordenes::apuntar,
        ordenes::ordenar_tarjetas,
        ordenes::guardar_animo,
        ordenes::guardar_pendientes,
        ordenes::borrar_pendiente,
        ordenes::ajustar,
        ordenes::guardar_evento,
        ordenes::borrar_evento,
        ordenes::guardar_vacaciones,
        ordenes::borrar_vacaciones,
        ordenes::pasar_a_calendario,
        ordenes::volver_a_pendiente,
        ordenes::guardar_movimiento,
        ordenes::borrar_movimiento,
        ordenes::guardar_categoria,
        ordenes::borrar_categoria,
        ordenes::poner_limite,
        ordenes::guardar_objetivo,
        ordenes::borrar_objetivo,
        ordenes::ordenar_objetivos,
        ordenes::marcar_paso,
        ordenes::guardar_lista,
        ordenes::borrar_lista,
        ordenes::ordenar_listas,
        ordenes::duplicar_lista,
        ordenes::guardar_elementos,
        ordenes::borrar_elementos,
        ordenes::ordenar_elementos,
        ordenes::reponer,
        ordenes::exportar_csv,
        ordenes::listar_copias,
        ordenes::restaurar_copia,
        ordenes::exportar,
        ordenes::importar,
        ordenes::empezar_de_cero,
        abrir_open_meteo,
        abrir_enlace,
        #[cfg(feature = "medir")]
        medir::escena,
        #[cfg(feature = "medir")]
        medir::anotar,
    ])
    .setup(|app| {
        ordenes::preparar(app)?;
        #[cfg(feature = "medir")]
        medir::preparar_ventana(app);
        Ok(())
    })
    .run(tauri::generate_context!())
    .expect("no se pudo arrancar Lumbre");
}

#[cfg(test)]
mod pruebas {
    use super::es_pagina;

    #[test]
    fn solo_se_abren_paginas() {
        for buena in [
            "https://www.filmaffinity.com/es/film1.html?a=1&b=2#x",
            "http://a.es",
            "https://xn--caf-dma.es/%C3%B1",
        ] {
            assert!(es_pagina(buena), "{buena}");
        }
        for mala in [
            "",
            "https://",
            "file:///etc/passwd",
            "javascript:alert(1)",
            "HTTPS://a.es",
            "ftp://a.es",
            "--help",
            "https://-a",
            "https://a.es/ b",
            "https://a.es/\"&calc",
            "https://a.es/ñ",
            "https://a.es/\n",
            "\\\\servidor\\carpeta",
        ] {
            assert!(!es_pagina(mala), "{mala}");
        }
    }
}
