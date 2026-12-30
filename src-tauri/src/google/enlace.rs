//! El enlace secreto de un calendario. Vale como una contraseña: quien lo tenga lee el calendario entero.

use std::fmt;

/// Solo sale de aquí hacia el llavero y hacia la descarga. No se puede escribir en ningún mensaje ni registro.
#[derive(Clone, PartialEq)]
pub struct Enlace(String);

impl fmt::Debug for Enlace {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        f.write_str("Enlace(secreto)")
    }
}

const SITIO: &str = "https://calendar.google.com";

impl Enlace {
    /// Solo `https://calendar.google.com/calendar/ical/<calendario>/private-<secreto>/basic.ics`, y nada más. La
    /// explicación de cuál es el bueno la da la interfaz, en `src/google/enlace.ts`.
    pub fn leer(texto: &str) -> Option<Enlace> {
        let texto = texto.trim();
        let resto = texto.strip_prefix(SITIO)?.strip_prefix("/calendar/ical/")?;
        let (calendario, resto) = resto.split_once('/')?;
        let secreto = resto.strip_prefix("private-")?.strip_suffix("/basic.ics")?;
        let solo = |t: &str, mas: &str, largo| {
            (1..=largo).contains(&t.len())
                && t.chars()
                    .all(|c| c.is_ascii_alphanumeric() || mas.contains(c))
        };
        (solo(calendario, "._%+@-", 400) && secreto.len() >= 8 && solo(secreto, "_-", 200))
            .then(|| Enlace(texto.to_string()))
    }

    pub fn secreto(&self) -> &str {
        &self.0
    }

    /// Adónde se pide. En las pruebas, el mismo camino en un servidor de este ordenador.
    pub fn direccion(&self, de_prueba: Option<&str>) -> String {
        match de_prueba {
            Some(servidor) => self.0.replacen(SITIO, servidor, 1),
            None => self.0.clone(),
        }
    }
}

/// El servidor de prueba solo puede estar en este ordenador.
pub fn es_de_prueba(servidor: &str) -> bool {
    servidor
        .strip_prefix("http://127.0.0.1:")
        .is_some_and(|puerto| puerto.parse::<u16>().is_ok())
}

#[cfg(test)]
mod pruebas {
    use super::*;

    const BUENO: &str = "https://calendar.google.com/calendar/ical/alguien%40example.com/private-0123456789abcdef0123456789abcdef/basic.ics";

    #[test]
    fn solo_vale_el_secreto_de_google() {
        assert!(Enlace::leer(BUENO).is_some());
        assert!(Enlace::leer(&format!("  {BUENO}\n")).is_some());
        for malo in [
            "",
            "https://calendar.google.com/calendar/ical/alguien%40example.com/public/basic.ics",
            "https://calendar.google.com/calendar/u/0/r",
            "https://calendar.google.com/calendar/embed?src=alguien%40example.com",
            &BUENO.replace("https", "http"),
            &BUENO.replace("https", "webcal"),
            &BUENO.replace("calendar.google.com", "calendar.google.com.malo.es"),
            &BUENO.replace("calendar.google.com", "alguien@malo.es"),
            &BUENO.replace("calendar.google.com", "calendar.google.com:8080"),
            &BUENO.replace("/calendar/ical/", "/calendar/ical/../"),
            &format!("{BUENO}?a=1"),
            &format!("{BUENO}\"\noutput = \"/tmp/x"),
            &BUENO.replace("0123456789abcdef0123456789abcdef", "0123"),
            &BUENO.replace("alguien", "algu\"ien"),
        ] {
            assert!(Enlace::leer(malo).is_none(), "{malo}");
        }
    }

    #[test]
    fn no_se_escribe_en_ningun_sitio() {
        let e = Enlace::leer(BUENO).unwrap();
        assert_eq!(format!("{e:?}"), "Enlace(secreto)");
    }

    #[test]
    fn el_de_prueba_solo_cambia_el_servidor() {
        let e = Enlace::leer(BUENO).unwrap();
        assert_eq!(e.direccion(None), BUENO);
        assert_eq!(
            e.direccion(Some("http://127.0.0.1:9")),
            BUENO.replace("https://calendar.google.com", "http://127.0.0.1:9")
        );
        assert!(es_de_prueba("http://127.0.0.1:8123"));
        for malo in [
            "http://127.0.0.1",
            "http://127.0.0.1:80@malo.es",
            "https://malo.es",
            "http://192.168.1.2:80",
        ] {
            assert!(!es_de_prueba(malo), "{malo}");
        }
    }
}
