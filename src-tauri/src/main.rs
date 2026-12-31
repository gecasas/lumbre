#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod carpeta;
mod datos;
mod google;
#[cfg(feature = "medir")]
mod medir;
mod procesos;
mod textos;

use crate::textos::Texto::*;
use datos::{
    base::{fallo, Fallo, Res},
    ordenes,
};
use std::{
    path::Path,
    process::{Command, Stdio},
    sync::mpsc,
    time::Duration,
};

/// Las variables que la app se pone a sí misma. Los programas que abre no deben heredarlas.
#[cfg(target_os = "linux")]
static PUESTAS: std::sync::OnceLock<Vec<&str>> = std::sync::OnceLock::new();

/// Se respeta lo que alguien haya fijado a mano.
#[cfg(target_os = "linux")]
fn preparar_entorno() {
    use std::env;
    let mut puestas = Vec::new();
    let mut poner = |nombre, valor| {
        if env::var_os(nombre).is_none() {
            env::set_var(nombre, valor);
            puestas.push(nombre);
        }
    };
    // En Wayland, GTK 3 no se entera de que la ventana está minimizada y el paisaje seguiría gastando CPU sin que
    // nadie lo vea. A través de XWayland sí lo sabe y `document.hidden` funciona.
    if env::var_os("DISPLAY").is_some() {
        poner("GDK_BACKEND", "x11");
    }
    // Después de cada pulsación, WebKit pasa varios segundos recolectando memoria en cada fotograma, aunque no haya
    // nada que recoger, y despierta a varios hilos para repartirlo. Con uno solo cuesta la mitad.
    poner("JSC_numberOfGCMarkers", "1");
    let _ = PUESTAS.set(puestas);
}

/// Lanza el programa y dice si ha fallado. Uno que sigue en marcha pasado ese tiempo va bien: donde no hay
/// escritorio, `xdg-open` es el propio navegador y no acaba hasta que se cierra.
fn lanzar(mut orden: Command, espera: Duration) -> Res<()> {
    let mut hijo = orden
        .stdin(Stdio::null())
        .spawn()
        .map_err(|_| Fallo(NavegadorNoSeAbre))?;
    let (avisar, aviso) = mpsc::channel();
    std::thread::spawn(move || avisar.send(hijo.wait()));
    match aviso.recv_timeout(espera) {
        // En Windows, ni `rundll32` ni `explorer` dicen cómo ha ido.
        Ok(Ok(fin)) if !fin.success() && !cfg!(windows) => fallo(NavegadorNoSeAbre),
        Ok(Err(_)) => fallo(NavegadorNoSeAbre),
        _ => Ok(()),
    }
}

/// Abre una dirección en el navegador de siempre. La ventana de la app no navega.
fn en_el_navegador(direccion: &str) -> Res<()> {
    let mut orden = if cfg!(windows) {
        let mut orden = procesos::orden("rundll32")?;
        orden.arg("url.dll,FileProtocolHandler");
        orden
    } else {
        procesos::orden("xdg-open")?
    };
    orden.arg(direccion);
    lanzar_fuera(orden)
}

/// Abre una carpeta con el programa de siempre.
pub(crate) fn en_el_explorador(carpeta: &Path) -> Res<()> {
    let mut orden = procesos::orden(if cfg!(windows) {
        "explorer"
    } else {
        "xdg-open"
    })?;
    orden.arg(carpeta);
    lanzar_fuera(orden).map_err(|_| Fallo(ExploradorNoSeAbre))
}

fn lanzar_fuera(#[allow(unused_mut)] mut orden: Command) -> Res<()> {
    #[cfg(target_os = "linux")]
    for nombre in PUESTAS.get().into_iter().flatten() {
        orden.env_remove(nombre);
    }
    lanzar(orden, Duration::from_secs(3))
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

/// Un enlace de una lista, la búsqueda en el mapa o la página de Open-Meteo. Solo al pulsarlo.
#[tauri::command(async)]
fn abrir_enlace(direccion: String) -> Res<()> {
    if !es_pagina(&direccion) {
        return fallo(SoloEnlacesWeb);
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

/// El instalador de la web lo trae dentro; un paquete de la tienda no puede. Sin él no hay ventana donde decirlo, y
/// tampoco se sabe el idioma.
#[cfg(all(windows, feature = "tienda"))]
fn avisar_sin_webview() {
    use textos::Idioma::{En, Es};
    use windows::{
        core::{w, HSTRING},
        Win32::UI::WindowsAndMessaging::{MessageBoxW, IDOK, MB_ICONINFORMATION, MB_OKCANCEL},
    };
    let texto = format!("{}\n\n{}", FaltaWebView.en(En), FaltaWebView.en(Es));
    let respuesta = unsafe {
        MessageBoxW(
            None,
            &HSTRING::from(texto),
            w!("Lumbre"),
            MB_OKCANCEL | MB_ICONINFORMATION,
        )
    };
    if respuesta == IDOK {
        let _ =
            en_el_navegador("https://developer.microsoft.com/microsoft-edge/webview2/consumer/");
    }
}

fn main() {
    #[cfg(target_os = "linux")]
    preparar_entorno();

    #[cfg(all(windows, feature = "tienda"))]
    if tauri::webview_version().is_err() {
        return avisar_sin_webview();
    }

    let app = tauri::Builder::default();
    #[cfg(windows)]
    let app = app.on_window_event(parar_al_minimizar);
    app.invoke_handler(tauri::generate_handler![
        ordenes::cargar,
        ordenes::de_la_tienda,
        ordenes::mudanza_vista,
        ordenes::reintentar,
        ordenes::aceptar,
        ordenes::salir,
        ordenes::abrir_carpeta,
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
        ordenes::estado_copias,
        ordenes::copiar_ahora,
        ordenes::elegir_segunda,
        ordenes::usar_segunda,
        ordenes::listar_copias,
        ordenes::listar_segunda,
        ordenes::por_reconectar,
        ordenes::restaurar_copia,
        ordenes::exportar,
        ordenes::importar,
        ordenes::empezar_de_cero,
        google::conectar_google,
        google::cambiar_enlace_google,
        google::quitar_google,
        google::actualizar_google,
        google::leer_google,
        google::estado_google,
        google::editar_google,
        google::ocultar_google,
        google::recuperar_google,
        abrir_enlace,
        textos::hablar,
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
    use super::{es_pagina, lanzar, procesos};
    use std::time::Duration;

    #[cfg(unix)]
    #[test]
    fn se_sabe_si_el_navegador_no_se_abre() {
        let espera = Duration::from_millis(400);
        let orden = |programa: &str, argumento: &str| {
            let mut orden = procesos::orden(programa).unwrap();
            orden.arg(argumento);
            orden
        };
        assert!(lanzar(orden("true", ""), espera).is_ok());
        assert!(lanzar(orden("sleep", "2"), espera).is_ok());
        assert!(lanzar(orden("false", ""), espera).is_err());
        assert!(lanzar(orden("programa-que-no-existe", ""), espera).is_err());
    }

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
