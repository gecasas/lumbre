//! La descarga. En Linux, con la misma biblioteca de red que ya usa la ventana; en Windows, con el `curl` del sistema.
//! Ningún error dice adónde se pedía.

use std::time::Duration;

#[derive(Debug, Clone, Copy, PartialEq)]
pub enum FalloRed {
    /// Sin conexión, o el servidor no responde ahora. Se vuelve a intentar.
    Red,
    /// Google contesta que esa dirección no existe: se ha cambiado o se ha borrado el calendario.
    NoVale,
    /// Ha llegado algo que no es un calendario entero.
    Raro,
}

/// Un calendario de miles de eventos ocupa unos pocos megas.
const MAXIMO: usize = 64 * 1024 * 1024;
const TOPE: Duration = Duration::from_secs(90);
const AGENTE: &str = "Lumbre";

pub fn descargar(direccion: &str) -> Result<Vec<u8>, FalloRed> {
    let (estado, cuerpo) = pedir(direccion)?;
    interpretar(estado, cuerpo)
}

fn interpretar(estado: u32, cuerpo: Vec<u8>) -> Result<Vec<u8>, FalloRed> {
    match estado {
        200 if entero(&cuerpo) => Ok(cuerpo),
        200 => Err(FalloRed::Raro),
        400 | 401 | 403 | 404 | 410 => Err(FalloRed::NoVale),
        // Una página de entrada, como la de un hotel, contesta con una redirección: no es Google.
        300..=399 => Err(FalloRed::Raro),
        _ => Err(FalloRed::Red),
    }
}

/// Empieza y acaba como un calendario. Uno cortado a medias no puede sustituir a lo que ya había.
fn entero(cuerpo: &[u8]) -> bool {
    let cuerpo = cuerpo.strip_prefix(b"\xEF\xBB\xBF").unwrap_or(cuerpo);
    cuerpo.starts_with(b"BEGIN:VCALENDAR")
        && cuerpo.trim_ascii_end().ends_with(b"END:VCALENDAR")
        && cuerpo.len() <= MAXIMO
}

#[cfg(target_os = "linux")]
fn pedir(direccion: &str) -> Result<(u32, Vec<u8>), FalloRed> {
    use soup::{gio, glib, prelude::*};
    use std::time::Instant;

    glib::MainContext::new()
        .with_thread_default(|| {
            let sesion = soup::Session::builder()
                .user_agent(AGENTE)
                .timeout(20)
                .build();
            let mensaje = soup::Message::new("GET", direccion).map_err(|_| FalloRed::Raro)?;
            mensaje.add_flags(soup::MessageFlags::NO_REDIRECT);
            let nada = gio::Cancellable::NONE;
            let cuerpo = sesion.send(&mensaje, nada).map_err(|_| FalloRed::Red)?;
            let empieza = Instant::now();
            let mut todo = vec![];
            loop {
                let trozo = cuerpo
                    .read_bytes(256 * 1024, nada)
                    .map_err(|_| FalloRed::Red)?;
                if trozo.is_empty() {
                    break;
                }
                todo.extend_from_slice(&trozo);
                if todo.len() > MAXIMO {
                    return Err(FalloRed::Raro);
                }
                if empieza.elapsed() > TOPE {
                    return Err(FalloRed::Red);
                }
            }
            Ok((mensaje.status_code(), todo))
        })
        .map_err(|_| FalloRed::Red)?
}

#[cfg(windows)]
fn pedir(direccion: &str) -> Result<(u32, Vec<u8>), FalloRed> {
    // El de Windows, con su ruta entera: uno puesto en otra carpeta no puede hacerse pasar por él.
    let raiz = std::env::var("SystemRoot").unwrap_or_else(|_| "C:\\Windows".into());
    con_curl(&format!("{raiz}\\System32\\curl.exe"), direccion)
}

/// La dirección va por la entrada, no como argumento: los argumentos los puede leer cualquier programa. Ya está
/// revisada, letra a letra, en `enlace.rs`.
#[cfg(any(windows, test))]
fn con_curl(programa: &str, direccion: &str) -> Result<(u32, Vec<u8>), FalloRed> {
    use std::{io::Write, process::Stdio};
    let mut orden = crate::procesos::orden(programa).map_err(|_| FalloRed::Red)?;
    orden
        .args(["--disable", "--config", "-"])
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::null());
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        const SIN_VENTANA: u32 = 0x0800_0000;
        orden.creation_flags(SIN_VENTANA);
    }
    let mut hijo = orden.spawn().map_err(|_| FalloRed::Red)?;
    let protocolo = direccion.split(':').next().unwrap_or("https");
    let ajustes = format!(
        "url = \"{direccion}\"\nproto = \"={protocolo}\"\nuser-agent = \"{AGENTE}\"\nsilent\nmax-time = {}\nconnect-timeout = 20\nmax-filesize = {MAXIMO}\nwrite-out = \"%{{http_code}}\"\n",
        TOPE.as_secs()
    );
    let escrito = hijo
        .stdin
        .take()
        .map(|mut entrada| entrada.write_all(ajustes.as_bytes()));
    let salida = hijo.wait_with_output().map_err(|_| FalloRed::Red)?;
    if !matches!(escrito, Some(Ok(()))) || !salida.status.success() {
        return Err(FalloRed::Red);
    }
    // El estado son las tres últimas cifras, detrás del cuerpo.
    let mut cuerpo = salida.stdout;
    let cifras = cuerpo.split_off(cuerpo.len().saturating_sub(3));
    let estado = std::str::from_utf8(&cifras)
        .ok()
        .and_then(|c| c.parse().ok());
    Ok((estado.ok_or(FalloRed::Raro)?, cuerpo))
}

#[cfg(test)]
pub mod pruebas {
    use super::*;
    use std::{
        io::{Read, Write},
        net::TcpListener,
        path::Path,
    };

    /// Contesta una vez a cada una y se va. Devuelve su dirección.
    pub fn servidor(respuestas: Vec<(&'static str, Vec<u8>)>) -> String {
        let escucha = TcpListener::bind("127.0.0.1:0").unwrap();
        let direccion = format!("http://{}", escucha.local_addr().unwrap());
        std::thread::spawn(move || {
            for (estado, cuerpo) in respuestas {
                let (mut c, _) = escucha.accept().unwrap();
                let mut pedido = [0; 4096];
                let _ = c.read(&mut pedido).unwrap();
                let _ = write!(
                    c,
                    "HTTP/1.1 {estado}\r\nContent-Length: {}\r\nLocation: http://127.0.0.1:1/\r\nConnection: close\r\n\r\n",
                    cuerpo.len()
                );
                let _ = c.write_all(&cuerpo);
            }
        });
        direccion
    }

    const BUENO: &[u8] = b"BEGIN:VCALENDAR\r\nEND:VCALENDAR\r\n";

    fn todas(pedir: impl Fn(&str) -> Result<(u32, Vec<u8>), FalloRed>) {
        type Caso = (&'static str, &'static [u8], Result<Vec<u8>, FalloRed>);
        let casos: Vec<Caso> = vec![
            ("200 OK", BUENO, Ok(BUENO.to_vec())),
            (
                "200 OK",
                b"BEGIN:VCALENDAR\r\nBEGIN:VEV",
                Err(FalloRed::Raro),
            ),
            ("200 OK", b"<html>Entra en la wifi", Err(FalloRed::Raro)),
            ("404 Not Found", b"<html>", Err(FalloRed::NoVale)),
            ("302 Found", b"", Err(FalloRed::Raro)),
            ("429 Too Many Requests", b"", Err(FalloRed::Red)),
            ("503 Unavailable", b"", Err(FalloRed::Red)),
        ];
        let base = servidor(casos.iter().map(|c| (c.0, c.1.to_vec())).collect());
        for (estado, _, esperado) in casos {
            let leido = pedir(&format!("{base}/x")).and_then(|(e, c)| interpretar(e, c));
            assert_eq!(leido, esperado, "{estado}");
        }
        // Nadie escucha: es como no tener conexión.
        assert_eq!(pedir("http://127.0.0.1:1/x"), Err(FalloRed::Red));
    }

    #[cfg(target_os = "linux")]
    #[test]
    fn se_distingue_un_enlace_que_no_vale_de_no_tener_conexion() {
        todas(super::pedir);
    }

    #[test]
    fn con_el_curl_de_windows_pasa_lo_mismo() {
        if Path::new("/usr/bin/curl").exists() {
            todas(|d| con_curl("/usr/bin/curl", d));
        }
        assert_eq!(con_curl("no-existe", "http://a"), Err(FalloRed::Red));
    }
}
