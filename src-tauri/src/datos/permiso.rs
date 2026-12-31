//! El sí de quien usa la versión de la Microsoft Store, que obliga a pedirlo antes de guardar datos de salud o de dinero
//! (norma 10.5.5). Mientras falta, Lumbre no crea ni su carpeta. Va en un archivo suyo: restaurar o importar no lo tocan,
//! y se retira borrando los datos.

use super::base::{asentar, carpeta_privada, Fallo, Res};
use crate::textos::Texto::Archivo;
use serde::{Deserialize, Serialize};
use std::{fs, path::Path};

/// El texto que se enseña ahora: `permiso` en `src/idioma/es.ts` y `en.ts`. Si cambia lo que dice, súbelo: se vuelve a preguntar.
const TEXTO: u32 = 1;
const ARCHIVO: &str = "consentimiento.json";

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Permiso {
    /// La versión del texto que se aceptó.
    texto: u32,
    /// `AAAA-MM-DDThh-mm-ss`, en hora local.
    fecha: String,
}

/// El que vale. Uno que no se lee o es de un texto anterior es como si no estuviera.
pub fn leer(datos: &Path) -> Option<Permiso> {
    let p: Permiso = serde_json::from_slice(&fs::read(datos.join(ARCHIVO)).ok()?).ok()?;
    (p.texto >= TEXTO).then_some(p)
}

/// Es lo primero que se escribe en la carpeta.
pub fn guardar(datos: &Path, fecha: String) -> Res<()> {
    carpeta_privada(datos)?;
    let permiso = Permiso {
        texto: TEXTO,
        fecha,
    };
    let texto = serde_json::to_vec_pretty(&permiso).map_err(|e| Fallo(Archivo(e.to_string())))?;
    let provisional = datos.join("consentimiento.tmp");
    fs::write(&provisional, texto)?;
    asentar(&provisional, &datos.join(ARCHIVO))
}
