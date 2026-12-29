//! El llavero del sistema: el Servicio de secretos en Linux (KWallet, GNOME) y el Administrador de credenciales en
//! Windows. Si no está, no hay plan B: el enlace no se guarda en ningún otro sitio.

use super::enlace::Enlace;
use keyring::{Entry, Error};

#[derive(Debug, Clone, Copy, PartialEq)]
pub enum FalloLlavero {
    /// No hay llavero, está cerrado o no ha dejado usarlo.
    SinLlavero,
    /// Hay llavero, pero no tiene ese enlace.
    NoEsta,
}

/// Los tests usan uno de mentira: ninguno toca el de verdad.
pub trait Llavero: Send + Sync {
    fn guardar(&self, clave: &str, enlace: &Enlace) -> Result<(), FalloLlavero>;
    fn leer(&self, clave: &str) -> Result<Enlace, FalloLlavero>;
    /// Que ya no esté también vale.
    fn borrar(&self, clave: &str) -> Result<(), FalloLlavero>;
}

/// El del sistema. El servicio separa las entradas de la app de diario y las de las pruebas.
pub struct DelSistema {
    pub servicio: String,
}

impl DelSistema {
    fn entrada(&self, clave: &str) -> Result<Entry, FalloLlavero> {
        Entry::new(&self.servicio, clave).map_err(clasificar)
    }
}

// Lo que diga el error no se enseña ni se guarda: podría llevar dentro lo que se estaba guardando.
fn clasificar(e: Error) -> FalloLlavero {
    match e {
        Error::NoEntry => FalloLlavero::NoEsta,
        _ => FalloLlavero::SinLlavero,
    }
}

impl Llavero for DelSistema {
    fn guardar(&self, clave: &str, enlace: &Enlace) -> Result<(), FalloLlavero> {
        let entrada = self.entrada(clave)?;
        entrada.set_password(enlace.secreto()).map_err(clasificar)?;
        // Un llavero que dice que sí y no guarda dejaría un calendario sin enlace.
        match entrada.get_password() {
            Ok(guardado) if guardado == enlace.secreto() => Ok(()),
            _ => Err(FalloLlavero::SinLlavero),
        }
    }

    fn leer(&self, clave: &str) -> Result<Enlace, FalloLlavero> {
        let guardado = self.entrada(clave)?.get_password().map_err(clasificar)?;
        Enlace::leer(&guardado).ok_or(FalloLlavero::NoEsta)
    }

    fn borrar(&self, clave: &str) -> Result<(), FalloLlavero> {
        match self.entrada(clave)?.delete_credential().map_err(clasificar) {
            Err(FalloLlavero::NoEsta) => Ok(()),
            otro => otro,
        }
    }
}
