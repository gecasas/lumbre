//! Lectura y escritura de tarjetas, ánimo, pendientes y ajustes. Aquí tampoco hay reglas.

use super::base::{fallo, Res};
use rusqlite::{params, Connection, OptionalExtension, Transaction};
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct DatosTarjeta {
    pub nombre: String,
    pub color: String,
    pub unidad: String,
    pub paso: i64,
    pub archivada: bool,
}

#[derive(Debug, Serialize)]
pub struct Tarjeta {
    id: i64,
    orden: i64,
    #[serde(flatten)]
    datos: DatosTarjeta,
    apuntes: Vec<(String, i64)>,
}

#[derive(Debug, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Animo {
    pub fecha: String,
    pub animo: Option<i64>,
    pub energia: Option<i64>,
    pub nota: String,
}

#[derive(Debug, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Pendiente {
    /// Vacío en uno nuevo.
    pub id: Option<i64>,
    pub texto: String,
    pub fecha: Option<String>,
    pub hora: Option<String>,
    pub hecho: Option<String>,
}

/// Una tarjeta es de un hábito o va suelta. Las dos comparten el orden.
#[derive(Debug, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum EnTarjetas {
    Habito(i64),
    Suelta(i64),
}

#[derive(Serialize)]
pub struct Hoy {
    tarjetas: Vec<Tarjeta>,
    animos: Vec<Animo>,
    pendientes: Vec<Pendiente>,
    ajustes: BTreeMap<String, String>,
}

pub fn leer(base: &Connection) -> Res<Hoy> {
    let mut tarjetas = base
        .prepare("SELECT id, orden, nombre, color, unidad, paso, archivada FROM tarjeta ORDER BY orden, id")?
        .query_map([], |f| {
            Ok(Tarjeta {
                id: f.get(0)?,
                orden: f.get(1)?,
                datos: DatosTarjeta {
                    nombre: f.get(2)?,
                    color: f.get(3)?,
                    unidad: f.get(4)?,
                    paso: f.get(5)?,
                    archivada: f.get(6)?,
                },
                apuntes: vec![],
            })
        })?
        .collect::<Result<Vec<_>, _>>()?;
    let mut consulta =
        base.prepare("SELECT fecha, valor FROM apunte WHERE tarjeta_id = ?1 ORDER BY fecha")?;
    for t in &mut tarjetas {
        t.apuntes = consulta
            .query_map([t.id], |f| Ok((f.get(0)?, f.get(1)?)))?
            .collect::<Result<_, _>>()?;
    }
    let animos = base
        .prepare("SELECT fecha, animo, energia, nota FROM animo ORDER BY fecha")?
        .query_map([], |f| {
            Ok(Animo {
                fecha: f.get(0)?,
                animo: f.get(1)?,
                energia: f.get(2)?,
                nota: f.get(3)?,
            })
        })?
        .collect::<Result<_, _>>()?;
    let pendientes = base
        .prepare("SELECT id, texto, fecha, hora, hecho FROM pendiente ORDER BY id")?
        .query_map([], |f| {
            Ok(Pendiente {
                id: f.get(0)?,
                texto: f.get(1)?,
                fecha: f.get(2)?,
                hora: f.get(3)?,
                hecho: f.get(4)?,
            })
        })?
        .collect::<Result<_, _>>()?;
    let ajustes = base
        .prepare("SELECT clave, valor FROM ajuste")?
        .query_map([], |f| Ok((f.get(0)?, f.get(1)?)))?
        .collect::<Result<_, _>>()?;
    Ok(Hoy {
        tarjetas,
        animos,
        pendientes,
        ajustes,
    })
}

/// El sitio siguiente al de la última tarjeta, sea de un hábito o suelta.
pub fn ultimo_sitio(tx: &Transaction) -> Res<i64> {
    Ok(tx.query_row(
        "SELECT 1 + max((SELECT coalesce(max(tarjeta), 0) FROM habito), (SELECT coalesce(max(orden), 0) FROM tarjeta))",
        [],
        |f| f.get(0),
    )?)
}

pub fn crear_tarjeta(tx: &Transaction, d: &DatosTarjeta) -> Res<i64> {
    tx.execute(
        "INSERT INTO tarjeta (nombre, color, unidad, paso, archivada, orden) VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
        params![d.nombre, d.color, d.unidad, d.paso, d.archivada, ultimo_sitio(tx)?],
    )?;
    Ok(tx.last_insert_rowid())
}

pub fn editar_tarjeta(tx: &Transaction, id: i64, d: &DatosTarjeta) -> Res<()> {
    let filas = tx.execute(
        "UPDATE tarjeta SET nombre = ?2, color = ?3, unidad = ?4, paso = ?5, archivada = ?6 WHERE id = ?1",
        params![id, d.nombre, d.color, d.unidad, d.paso, d.archivada],
    )?;
    if filas != 1 {
        return fallo("Esa tarjeta ya no existe.");
    }
    Ok(())
}

pub fn borrar_tarjeta(tx: &Transaction, id: i64) -> Res<()> {
    tx.execute("DELETE FROM tarjeta WHERE id = ?1", [id])?;
    Ok(())
}

/// Sin valor se quita el apunte. El cero sí se guarda.
pub fn apuntar(tx: &Transaction, id: i64, fecha: &str, valor: Option<i64>) -> Res<()> {
    match valor {
        None => tx.execute(
            "DELETE FROM apunte WHERE tarjeta_id = ?1 AND fecha = ?2",
            params![id, fecha],
        )?,
        Some(valor) => tx.execute(
            "INSERT INTO apunte (tarjeta_id, fecha, valor) VALUES (?1, ?2, ?3)
             ON CONFLICT (tarjeta_id, fecha) DO UPDATE SET valor = excluded.valor",
            params![id, fecha, valor],
        )?,
    };
    Ok(())
}

pub fn ordenar_tarjetas(tx: &Transaction, orden: &[EnTarjetas]) -> Res<()> {
    for (i, cual) in orden.iter().enumerate() {
        let sitio = i as i64 + 1;
        let filas = match cual {
            // Solo mueve: que un hábito esté en la lista o como tarjeta se elige al editarlo.
            EnTarjetas::Habito(id) => tx.execute(
                "UPDATE habito SET tarjeta = ?2 WHERE id = ?1 AND tarjeta IS NOT NULL",
                [*id, sitio],
            )?,
            EnTarjetas::Suelta(id) => {
                tx.execute("UPDATE tarjeta SET orden = ?2 WHERE id = ?1", [*id, sitio])?
            }
        };
        if filas != 1 {
            return fallo("Alguna de esas tarjetas ya no existe.");
        }
    }
    Ok(())
}

/// Un día sin nada anotado no deja fila.
pub fn guardar_animo(tx: &Transaction, a: &Animo) -> Res<()> {
    if a.animo.is_none() && a.energia.is_none() && a.nota.is_empty() {
        tx.execute("DELETE FROM animo WHERE fecha = ?1", [&a.fecha])?;
        return Ok(());
    }
    tx.execute(
        "INSERT INTO animo (fecha, animo, energia, nota) VALUES (?1, ?2, ?3, ?4)
         ON CONFLICT (fecha) DO UPDATE SET animo = excluded.animo, energia = excluded.energia, nota = excluded.nota",
        params![a.fecha, a.animo, a.energia, a.nota],
    )?;
    Ok(())
}

/// Entran todos o ninguno: vaciar la cabeza no puede perder media lista.
pub fn guardar_pendientes(tx: &Transaction, lista: &[Pendiente]) -> Res<()> {
    for p in lista {
        let filas = match p.id {
            None => tx.execute(
                "INSERT INTO pendiente (texto, fecha, hora, hecho) VALUES (?1, ?2, ?3, ?4)",
                params![p.texto, p.fecha, p.hora, p.hecho],
            )?,
            Some(id) => tx.execute(
                "UPDATE pendiente SET texto = ?2, fecha = ?3, hora = ?4, hecho = ?5 WHERE id = ?1",
                params![id, p.texto, p.fecha, p.hora, p.hecho],
            )?,
        };
        if filas != 1 {
            return fallo("Eso ya no está en la lista.");
        }
    }
    Ok(())
}

pub fn borrar_pendiente(tx: &Transaction, id: i64) -> Res<()> {
    tx.execute("DELETE FROM pendiente WHERE id = ?1", [id])?;
    Ok(())
}

/// Sin valor, vuelve a lo de fábrica.
pub fn ajustar(tx: &Transaction, clave: &str, valor: Option<&str>) -> Res<()> {
    let actual: Option<String> = tx
        .query_row("SELECT valor FROM ajuste WHERE clave = ?1", [clave], |f| {
            f.get(0)
        })
        .optional()?;
    if actual.as_deref() == valor {
        return Ok(());
    }
    match valor {
        None => tx.execute("DELETE FROM ajuste WHERE clave = ?1", [clave])?,
        Some(valor) => tx.execute(
            "INSERT INTO ajuste (clave, valor) VALUES (?1, ?2) ON CONFLICT (clave) DO UPDATE SET valor = excluded.valor",
            [clave, valor],
        )?,
    };
    Ok(())
}
