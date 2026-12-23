//! Objetivos y sus pasos. Aquí tampoco hay reglas.

use super::base::{fallo, Res};
use rusqlite::{params, Connection, Transaction};
use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Paso {
    /// Vacío en uno nuevo.
    pub id: Option<i64>,
    pub texto: String,
    pub hecho: Option<String>,
}

#[derive(Debug, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Objetivo {
    /// Vacío en uno nuevo.
    pub id: Option<i64>,
    pub nombre: String,
    pub color: String,
    pub nota: String,
    pub archivado: bool,
    /// En su orden.
    pub pasos: Vec<Paso>,
}

pub fn leer(base: &Connection) -> Res<Vec<Objetivo>> {
    let mut objetivos = base
        .prepare("SELECT id, nombre, color, nota, archivado FROM objetivo ORDER BY orden, id")?
        .query_map([], |f| {
            Ok(Objetivo {
                id: f.get(0)?,
                nombre: f.get(1)?,
                color: f.get(2)?,
                nota: f.get(3)?,
                archivado: f.get(4)?,
                pasos: vec![],
            })
        })?
        .collect::<Result<Vec<_>, _>>()?;
    let mut consulta = base
        .prepare("SELECT id, texto, hecho FROM paso WHERE objetivo_id = ?1 ORDER BY orden, id")?;
    for o in &mut objetivos {
        o.pasos = consulta
            .query_map([o.id], |f| {
                Ok(Paso {
                    id: f.get(0)?,
                    texto: f.get(1)?,
                    hecho: f.get(2)?,
                })
            })?
            .collect::<Result<_, _>>()?;
    }
    Ok(objetivos)
}

/// Guarda el objetivo tal como llega: los pasos que ya no están en la lista se borran.
pub fn guardar(tx: &Transaction, o: &Objetivo) -> Res<i64> {
    let id = match o.id {
        None => {
            tx.execute(
                "INSERT INTO objetivo (nombre, color, nota, archivado, orden)
                 VALUES (?1, ?2, ?3, ?4, (SELECT coalesce(max(orden), 0) + 1 FROM objetivo))",
                params![o.nombre, o.color, o.nota, o.archivado],
            )?;
            tx.last_insert_rowid()
        }
        Some(id) => {
            let filas = tx.execute(
                "UPDATE objetivo SET nombre = ?2, color = ?3, nota = ?4, archivado = ?5 WHERE id = ?1",
                params![id, o.nombre, o.color, o.nota, o.archivado],
            )?;
            if filas != 1 {
                return fallo("Ese objetivo ya no existe.");
            }
            id
        }
    };
    let suyos: Vec<i64> = tx
        .prepare("SELECT id FROM paso WHERE objetivo_id = ?1")?
        .query_map([id], |f| f.get(0))?
        .collect::<Result<_, _>>()?;
    for viejo in &suyos {
        if !o.pasos.iter().any(|p| p.id == Some(*viejo)) {
            tx.execute("DELETE FROM paso WHERE id = ?1", [viejo])?;
        }
    }
    for (i, p) in o.pasos.iter().enumerate() {
        let filas = match p.id {
            None => tx.execute(
                "INSERT INTO paso (objetivo_id, texto, hecho, orden) VALUES (?1, ?2, ?3, ?4)",
                params![id, p.texto, p.hecho, i as i64],
            )?,
            // Con el objetivo en la condición, un paso ajeno no se puede mover sin querer.
            Some(paso) => tx.execute(
                "UPDATE paso SET texto = ?3, hecho = ?4, orden = ?5 WHERE id = ?1 AND objetivo_id = ?2",
                params![paso, id, p.texto, p.hecho, i as i64],
            )?,
        };
        if filas != 1 {
            return fallo("Uno de los pasos ya no existe.");
        }
    }
    Ok(id)
}

pub fn borrar(tx: &Transaction, id: i64) -> Res<()> {
    tx.execute("DELETE FROM objetivo WHERE id = ?1", [id])?;
    Ok(())
}

pub fn ordenar(tx: &Transaction, orden: &[i64]) -> Res<()> {
    for (i, id) in orden.iter().enumerate() {
        if tx.execute(
            "UPDATE objetivo SET orden = ?2 WHERE id = ?1",
            [*id, i as i64 + 1],
        )? != 1
        {
            return fallo("Alguno de esos objetivos ya no existe.");
        }
    }
    Ok(())
}

pub fn marcar_paso(tx: &Transaction, id: i64, hecho: Option<&str>) -> Res<()> {
    if tx.execute(
        "UPDATE paso SET hecho = ?2 WHERE id = ?1",
        params![id, hecho],
    )? != 1
    {
        return fallo("Ese paso ya no existe.");
    }
    Ok(())
}
