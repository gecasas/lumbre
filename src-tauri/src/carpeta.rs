//! La ventana del sistema para elegir una carpeta. La página no puede: el navegador no dice dónde están las cosas.

use crate::datos::base::{fallo, Res};
use std::path::PathBuf;
use tauri::AppHandle;

const TITULO: &str = "Elige la segunda carpeta para las copias";

/// Espera a que se elija. Vacío si se cancela. No se puede llamar desde el hilo de la ventana.
#[cfg(target_os = "linux")]
pub fn elegir(app: &AppHandle) -> Res<Option<PathBuf>> {
    use gtk::prelude::*;
    use std::sync::mpsc;
    use tauri::Manager;

    let (decir, dicho) = mpsc::channel();
    let otra = app.clone();
    let lanzado = app.run_on_main_thread(move || {
        let ventana = otra
            .webview_windows()
            .into_values()
            .next()
            .and_then(|v| v.gtk_window().ok());
        let dialogo = gtk::FileChooserNative::new(
            Some(TITULO),
            ventana.as_ref(),
            gtk::FileChooserAction::SelectFolder,
            Some("Elegir"),
            Some("Cancelar"),
        );
        dialogo.set_modal(true);
        dialogo.set_create_folders(true);
        // Si no, GTK empieza en «Recientes», casi siempre vacío.
        dialogo.set_current_folder(gtk::glib::home_dir());
        let elegida = match dialogo.run() {
            gtk::ResponseType::Accept => dialogo.filename(),
            _ => None,
        };
        dialogo.destroy();
        let _ = decir.send(elegida);
    });
    match (lanzado, dicho.recv()) {
        (Ok(()), Ok(elegida)) => Ok(elegida),
        _ => fallo("No he podido abrir la ventana para elegir la carpeta."),
    }
}

#[cfg(windows)]
pub fn elegir(app: &AppHandle) -> Res<Option<PathBuf>> {
    use tauri::Manager;
    use windows::{
        core::HSTRING,
        Win32::{
            Foundation::HWND,
            System::Com::{
                CoCreateInstance, CoInitializeEx, CoTaskMemFree, CLSCTX_INPROC_SERVER,
                COINIT_APARTMENTTHREADED,
            },
            UI::Shell::{
                FileOpenDialog, IFileOpenDialog, FOS_FORCEFILESYSTEM, FOS_PICKFOLDERS,
                SIGDN_FILESYSPATH,
            },
        },
    };

    let ventana = app.webview_windows().into_values().next();
    let suya = ventana.and_then(|v| v.hwnd().ok()).map(|h| h.0 as isize);
    // La ventana de Windows necesita un hilo preparado para ella, y este puede haberse usado para otra cosa.
    let hilo = std::thread::spawn(move || unsafe {
        let _ = CoInitializeEx(None, COINIT_APARTMENTTHREADED);
        let dialogo: IFileOpenDialog =
            CoCreateInstance(&FileOpenDialog, None, CLSCTX_INPROC_SERVER)?;
        dialogo.SetOptions(dialogo.GetOptions()? | FOS_PICKFOLDERS | FOS_FORCEFILESYSTEM)?;
        dialogo.SetTitle(&HSTRING::from(TITULO))?;
        // Cancelar también llega como un error.
        if dialogo.Show(suya.map(|h| HWND(h as *mut _))).is_err() {
            return windows::core::Result::Ok(None);
        }
        let texto = dialogo.GetResult()?.GetDisplayName(SIGDN_FILESYSPATH)?;
        let ruta = PathBuf::from(String::from_utf16_lossy(texto.as_wide()));
        CoTaskMemFree(Some(texto.0 as *const _));
        Ok(Some(ruta))
    });
    match hilo.join() {
        Ok(Ok(elegida)) => Ok(elegida),
        _ => fallo("No he podido abrir la ventana para elegir la carpeta."),
    }
}
