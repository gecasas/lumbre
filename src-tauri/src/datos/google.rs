//! Los calendarios de Google elegidos y lo que se ha ocultado de ellos. Ni enlaces ni eventos: eso está en
//! `src/google`, fuera de la base de datos.

use super::base::{fallo, Res};
use crate::textos::Texto::*;
use rusqlite::{params, Connection, OptionalExtension, Transaction};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Calendario {
    pub id: i64,
    pub clave: String,
    pub nombre: String,
    pub color: String,
    pub visible: bool,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Oculto {
    /// Vacío en uno nuevo.
    pub id: Option<i64>,
    pub calendario_id: i64,
    pub uid: String,
    /// Vacío si es la serie entera.
    pub ocurrencia: Option<String>,
    pub titulo: String,
    pub fecha: String,
}

pub fn leer(base: &Connection) -> Res<Vec<Calendario>> {
    let calendarios = base
        .prepare("SELECT id, clave, nombre, color, visible FROM calendario_google ORDER BY id")?
        .query_map([], |f| {
            Ok(Calendario {
                id: f.get(0)?,
                clave: f.get(1)?,
                nombre: f.get(2)?,
                color: f.get(3)?,
                visible: f.get(4)?,
            })
        })?
        .collect::<Result<_, _>>()?;
    Ok(calendarios)
}

pub fn leer_ocultos(base: &Connection) -> Res<Vec<Oculto>> {
    let ocultos = base
        .prepare("SELECT id, calendario_id, uid, ocurrencia, titulo, fecha FROM oculto_google ORDER BY id DESC")?
        .query_map([], |f| {
            Ok(Oculto {
                id: f.get(0)?,
                calendario_id: f.get(1)?,
                uid: f.get(2)?,
                ocurrencia: f.get(3)?,
                titulo: f.get(4)?,
                fecha: f.get(5)?,
            })
        })?
        .collect::<Result<_, _>>()?;
    Ok(ocultos)
}

pub fn clave_de(base: &Connection, id: i64) -> Res<String> {
    let clave = base
        .query_row(
            "SELECT clave FROM calendario_google WHERE id = ?1",
            [id],
            |f| f.get(0),
        )
        .optional()?;
    match clave {
        Some(clave) => Ok(clave),
        None => fallo(CalendarioNoEsta),
    }
}

pub fn crear(tx: &Transaction, clave: &str, nombre: &str, color: &str) -> Res<i64> {
    tx.execute(
        "INSERT INTO calendario_google (clave, nombre, color) VALUES (?1, ?2, ?3)",
        params![clave, nombre, color],
    )?;
    Ok(tx.last_insert_rowid())
}

/// El nombre, el color y si se ve. La clave no cambia nunca.
pub fn editar(tx: &Transaction, c: &Calendario) -> Res<()> {
    let filas = tx.execute(
        "UPDATE calendario_google SET nombre = ?2, color = ?3, visible = ?4 WHERE id = ?1",
        params![c.id, c.nombre, c.color, c.visible],
    )?;
    if filas != 1 {
        return fallo(CalendarioNoEsta);
    }
    Ok(())
}

/// Con sus ocultos.
pub fn borrar(tx: &Transaction, id: i64) -> Res<()> {
    tx.execute("DELETE FROM calendario_google WHERE id = ?1", [id])?;
    Ok(())
}

/// Ocultar dos veces lo mismo es ocultarlo una.
pub fn ocultar(tx: &Transaction, o: &Oculto) -> Res<i64> {
    tx.execute(
        "INSERT INTO oculto_google (calendario_id, uid, ocurrencia, titulo, fecha) VALUES (?1, ?2, ?3, ?4, ?5)
         ON CONFLICT DO UPDATE SET titulo = excluded.titulo, fecha = excluded.fecha",
        params![o.calendario_id, o.uid, o.ocurrencia, o.titulo, o.fecha],
    )?;
    Ok(tx.query_row(
        "SELECT id FROM oculto_google WHERE calendario_id = ?1 AND uid = ?2 AND ocurrencia IS ?3",
        params![o.calendario_id, o.uid, o.ocurrencia],
        |f| f.get(0),
    )?)
}

pub fn recuperar(tx: &Transaction, id: i64) -> Res<()> {
    tx.execute("DELETE FROM oculto_google WHERE id = ?1", [id])?;
    Ok(())
}
