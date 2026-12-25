//! Eventos y vacaciones. Aquí tampoco hay reglas.

use super::{
    base::{fallo, Res},
    hoy::{guardar_pendientes, Pendiente},
};
use rusqlite::{params, Connection, Transaction};
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Evento {
    /// Vacío en uno nuevo.
    pub id: Option<i64>,
    pub titulo: String,
    pub clase: String,
    pub fecha: String,
    pub hora: Option<String>,
    pub minutos: Option<i64>,
    pub nota: String,
    /// `pendiente` o `hecha` si viene de Cuando pueda. Vacío en los demás.
    pub tarea: Option<String>,
}

pub fn leer(base: &Connection) -> Res<Vec<Evento>> {
    let eventos = base
        .prepare("SELECT id, titulo, clase, fecha, hora, minutos, nota, tarea FROM evento ORDER BY fecha, hora, id")?
        .query_map([], |f| {
            Ok(Evento {
                id: f.get(0)?,
                titulo: f.get(1)?,
                clase: f.get(2)?,
                fecha: f.get(3)?,
                hora: f.get(4)?,
                minutos: f.get(5)?,
                nota: f.get(6)?,
                tarea: f.get(7)?,
            })
        })?
        .collect::<Result<_, _>>()?;
    Ok(eventos)
}

pub fn guardar(tx: &Transaction, e: &Evento) -> Res<i64> {
    let Some(id) = e.id else {
        tx.execute(
            "INSERT INTO evento (titulo, clase, fecha, hora, minutos, nota, tarea) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
            params![e.titulo, e.clase, e.fecha, e.hora, e.minutos, e.nota, e.tarea],
        )?;
        return Ok(tx.last_insert_rowid());
    };
    let filas = tx.execute(
        "UPDATE evento SET titulo = ?2, clase = ?3, fecha = ?4, hora = ?5, minutos = ?6, nota = ?7, tarea = ?8 WHERE id = ?1",
        params![id, e.titulo, e.clase, e.fecha, e.hora, e.minutos, e.nota, e.tarea],
    )?;
    if filas != 1 {
        return fallo("Ese evento ya no existe.");
    }
    Ok(id)
}

pub fn borrar(tx: &Transaction, id: i64) -> Res<()> {
    tx.execute("DELETE FROM evento WHERE id = ?1", [id])?;
    Ok(())
}

/// Algo de Cuando pueda que tenía fecha pasa a ser un evento. Los dos cambios van juntos: ni se pierde ni se duplica.
pub fn desde_pendiente(tx: &Transaction, pendiente: i64, e: &Evento) -> Res<i64> {
    if tx.execute("DELETE FROM pendiente WHERE id = ?1", [pendiente])? != 1 {
        return fallo("Eso ya no está en la lista.");
    }
    guardar(
        tx,
        &Evento {
            id: None,
            ..e.clone()
        },
    )
}

/// Para deshacer lo anterior. También los dos cambios o ninguno.
pub fn volver_a_pendiente(tx: &Transaction, evento: i64, p: Pendiente) -> Res<()> {
    if tx.execute("DELETE FROM evento WHERE id = ?1", [evento])? != 1 {
        return fallo("Ese evento ya no existe.");
    }
    guardar_pendientes(tx, &[Pendiente { id: None, ..p }])
}

/// Un periodo con nombre. Solo se ve en el calendario: no tiene nada que ver con las pausas.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Vacaciones {
    /// Vacío en unas nuevas.
    pub id: Option<i64>,
    pub nombre: String,
    pub desde: String,
    /// El último día, incluido.
    pub hasta: String,
}

pub fn leer_vacaciones(base: &Connection) -> Res<Vec<Vacaciones>> {
    let vacaciones = base
        .prepare("SELECT id, nombre, desde, hasta FROM vacaciones ORDER BY desde, id")?
        .query_map([], |f| {
            Ok(Vacaciones {
                id: f.get(0)?,
                nombre: f.get(1)?,
                desde: f.get(2)?,
                hasta: f.get(3)?,
            })
        })?
        .collect::<Result<_, _>>()?;
    Ok(vacaciones)
}

pub fn guardar_vacaciones(tx: &Transaction, v: &Vacaciones) -> Res<i64> {
    let Some(id) = v.id else {
        tx.execute(
            "INSERT INTO vacaciones (nombre, desde, hasta) VALUES (?1, ?2, ?3)",
            params![v.nombre, v.desde, v.hasta],
        )?;
        return Ok(tx.last_insert_rowid());
    };
    let filas = tx.execute(
        "UPDATE vacaciones SET nombre = ?2, desde = ?3, hasta = ?4 WHERE id = ?1",
        params![id, v.nombre, v.desde, v.hasta],
    )?;
    if filas != 1 {
        return fallo("Esas vacaciones ya no existen.");
    }
    Ok(id)
}

pub fn borrar_vacaciones(tx: &Transaction, id: i64) -> Res<()> {
    tx.execute("DELETE FROM vacaciones WHERE id = ?1", [id])?;
    Ok(())
}
