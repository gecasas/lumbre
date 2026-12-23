//! Movimientos, categorías y límite de gasto. Aquí tampoco hay reglas.

use super::base::{fallo, Res};
use rusqlite::{params, Connection, Transaction};
use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Categoria {
    /// Vacío en una nueva.
    pub id: Option<i64>,
    pub nombre: String,
    pub color: String,
    pub archivada: bool,
}

#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Movimiento {
    /// Vacío en uno nuevo.
    pub id: Option<i64>,
    pub fecha: String,
    pub concepto: String,
    pub centimos: i64,
    pub categoria_id: Option<i64>,
}

#[derive(Debug, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Limite {
    /// El primer día del mes.
    pub desde: String,
    /// Vacío: desde ese mes, sin límite.
    pub centimos: Option<i64>,
}

#[derive(Serialize)]
pub struct Dinero {
    movimientos: Vec<Movimiento>,
    categorias: Vec<Categoria>,
    limites: Vec<Limite>,
}

pub fn leer(base: &Connection) -> Res<Dinero> {
    let movimientos = base
        .prepare(
            "SELECT id, fecha, concepto, centimos, categoria_id FROM movimiento ORDER BY fecha, id",
        )?
        .query_map([], |f| {
            Ok(Movimiento {
                id: f.get(0)?,
                fecha: f.get(1)?,
                concepto: f.get(2)?,
                centimos: f.get(3)?,
                categoria_id: f.get(4)?,
            })
        })?
        .collect::<Result<_, _>>()?;
    let categorias = base
        .prepare("SELECT id, nombre, color, archivada FROM categoria ORDER BY id")?
        .query_map([], |f| {
            Ok(Categoria {
                id: f.get(0)?,
                nombre: f.get(1)?,
                color: f.get(2)?,
                archivada: f.get(3)?,
            })
        })?
        .collect::<Result<_, _>>()?;
    let limites = base
        .prepare("SELECT desde, centimos FROM limite ORDER BY desde")?
        .query_map([], |f| {
            Ok(Limite {
                desde: f.get(0)?,
                centimos: f.get(1)?,
            })
        })?
        .collect::<Result<_, _>>()?;
    Ok(Dinero {
        movimientos,
        categorias,
        limites,
    })
}

pub fn guardar_movimiento(tx: &Transaction, m: &Movimiento) -> Res<i64> {
    let Some(id) = m.id else {
        tx.execute(
            "INSERT INTO movimiento (fecha, concepto, centimos, categoria_id) VALUES (?1, ?2, ?3, ?4)",
            params![m.fecha, m.concepto, m.centimos, m.categoria_id],
        )?;
        return Ok(tx.last_insert_rowid());
    };
    let filas = tx.execute(
        "UPDATE movimiento SET fecha = ?2, concepto = ?3, centimos = ?4, categoria_id = ?5 WHERE id = ?1",
        params![id, m.fecha, m.concepto, m.centimos, m.categoria_id],
    )?;
    if filas != 1 {
        return fallo("Ese movimiento ya no existe.");
    }
    Ok(id)
}

pub fn borrar_movimiento(tx: &Transaction, id: i64) -> Res<()> {
    tx.execute("DELETE FROM movimiento WHERE id = ?1", [id])?;
    Ok(())
}

pub fn guardar_categoria(tx: &Transaction, c: &Categoria) -> Res<i64> {
    let repetida: bool = tx.query_row(
        "SELECT EXISTS (SELECT 1 FROM categoria WHERE nombre = ?1 AND id IS NOT ?2)",
        params![c.nombre, c.id],
        |f| f.get(0),
    )?;
    if repetida {
        return fallo(format!("Ya hay una categoría «{}».", c.nombre));
    }
    let Some(id) = c.id else {
        tx.execute(
            "INSERT INTO categoria (nombre, color, archivada) VALUES (?1, ?2, ?3)",
            params![c.nombre, c.color, c.archivada],
        )?;
        return Ok(tx.last_insert_rowid());
    };
    let filas = tx.execute(
        "UPDATE categoria SET nombre = ?2, color = ?3, archivada = ?4 WHERE id = ?1",
        params![id, c.nombre, c.color, c.archivada],
    )?;
    if filas != 1 {
        return fallo("Esa categoría ya no existe.");
    }
    Ok(id)
}

pub fn borrar_categoria(tx: &Transaction, id: i64) -> Res<()> {
    tx.execute("DELETE FROM categoria WHERE id = ?1", [id])?;
    Ok(())
}

pub fn poner_limite(tx: &Transaction, l: &Limite) -> Res<()> {
    tx.execute(
        "INSERT INTO limite (desde, centimos) VALUES (?1, ?2) ON CONFLICT (desde) DO UPDATE SET centimos = excluded.centimos",
        params![l.desde, l.centimos],
    )?;
    Ok(())
}
