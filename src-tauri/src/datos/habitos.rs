//! Lectura y escritura de hábitos, registros y pausas. Aquí no hay reglas: están en `src/habitos`.

use super::{
    base::{fallo, Res},
    hoy::ultimo_sitio,
};
use rusqlite::{params, Connection, Transaction};
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Datos {
    pub nombre: String,
    pub color: String,
    pub unidad: String,
    pub paso: i64,
    pub en_rueda: bool,
    /// Se ve como tarjeta y no en la lista. Solo contadores y cantidades.
    pub en_tarjeta: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Config {
    pub desde: String,
    pub activo: bool,
    pub dias: i64,
    pub margen: i64,
    pub meta: i64,
}

type Registro = (String, i64);

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Habito {
    id: i64,
    tipo: String,
    orden: i64,
    /// Su sitio entre las tarjetas, si es una.
    sitio: Option<i64>,
    #[serde(flatten)]
    datos: Datos,
    configs: Vec<Config>,
    registros: Vec<Registro>,
    no_hechos: Vec<String>,
}

#[derive(Debug, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Pausa {
    /// Vacío en una pausa nueva.
    pub id: Option<i64>,
    pub desde: String,
    pub hasta: Option<String>,
    pub motivo: String,
    pub nota: String,
}

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Nuevo {
    pub tipo: String,
    pub datos: Datos,
    pub config: Config,
    /// Los días de «Ya llevaba esta racha».
    pub registros: Vec<Registro>,
}

#[derive(Default, Deserialize)]
#[serde(default, deny_unknown_fields)]
pub struct Cambios {
    pub datos: Option<Datos>,
    pub inicio: Option<String>,
    pub config: Option<Config>,
}

#[derive(Default, Deserialize)]
#[serde(default, deny_unknown_fields)]
pub struct CambioPausas {
    pub guardar: Vec<Pausa>,
    pub borrar: Vec<i64>,
}

pub fn leer(base: &Connection) -> Res<(Vec<Habito>, Vec<Pausa>)> {
    let mut habitos = base
        .prepare("SELECT id, tipo, orden, nombre, color, unidad, paso, en_rueda, tarjeta FROM habito ORDER BY orden, id")?
        .query_map([], |f| {
            Ok(Habito {
                id: f.get(0)?,
                tipo: f.get(1)?,
                orden: f.get(2)?,
                sitio: f.get(8)?,
                datos: Datos {
                    nombre: f.get(3)?,
                    color: f.get(4)?,
                    unidad: f.get(5)?,
                    paso: f.get(6)?,
                    en_rueda: f.get(7)?,
                    en_tarjeta: f.get::<_, Option<i64>>(8)?.is_some(),
                },
                configs: vec![],
                registros: vec![],
                no_hechos: vec![],
            })
        })?
        .collect::<Result<Vec<_>, _>>()?;
    let sitio: HashMap<i64, usize> = habitos.iter().enumerate().map(|(i, h)| (h.id, i)).collect();

    let mut consulta = base.prepare(
        "SELECT habito_id, desde, activo, dias, margen, meta FROM habito_config ORDER BY habito_id, desde",
    )?;
    let mut filas = consulta.query([])?;
    while let Some(f) = filas.next()? {
        habitos[sitio[&f.get(0)?]].configs.push(Config {
            desde: f.get(1)?,
            activo: f.get(2)?,
            dias: f.get(3)?,
            margen: f.get(4)?,
            meta: f.get(5)?,
        });
    }
    let mut consulta =
        base.prepare("SELECT habito_id, fecha, valor FROM registro ORDER BY habito_id, fecha")?;
    let mut filas = consulta.query([])?;
    while let Some(f) = filas.next()? {
        habitos[sitio[&f.get(0)?]]
            .registros
            .push((f.get(1)?, f.get(2)?));
    }
    let mut consulta =
        base.prepare("SELECT habito_id, fecha FROM no_hecho ORDER BY habito_id, fecha")?;
    let mut filas = consulta.query([])?;
    while let Some(f) = filas.next()? {
        habitos[sitio[&f.get(0)?]].no_hechos.push(f.get(1)?);
    }
    let pausas = base
        .prepare("SELECT id, desde, hasta, motivo, nota FROM pausa ORDER BY desde, id")?
        .query_map([], |f| {
            Ok(Pausa {
                id: f.get(0)?,
                desde: f.get(1)?,
                hasta: f.get(2)?,
                motivo: f.get(3)?,
                nota: f.get(4)?,
            })
        })?
        .collect::<Result<_, _>>()?;
    Ok((habitos, pausas))
}

fn poner_config(tx: &Transaction, id: i64, c: &Config) -> Res<()> {
    tx.execute(
        "INSERT INTO habito_config (habito_id, desde, activo, dias, margen, meta) VALUES (?1, ?2, ?3, ?4, ?5, ?6)
         ON CONFLICT (habito_id, desde) DO UPDATE
         SET activo = excluded.activo, dias = excluded.dias, margen = excluded.margen, meta = excluded.meta",
        params![id, c.desde, c.activo, c.dias, c.margen, c.meta],
    )?;
    Ok(())
}

pub fn crear(tx: &Transaction, nuevo: &Nuevo) -> Res<i64> {
    let d = &nuevo.datos;
    tx.execute(
        "INSERT INTO habito (nombre, tipo, color, unidad, paso, en_rueda, orden)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, (SELECT coalesce(max(orden), 0) + 1 FROM habito))",
        params![d.nombre, nuevo.tipo, d.color, d.unidad, d.paso, d.en_rueda],
    )?;
    let id = tx.last_insert_rowid();
    colocar(tx, id, d.en_tarjeta)?;
    poner_config(tx, id, &nuevo.config)?;
    for (fecha, valor) in &nuevo.registros {
        marcar(tx, id, fecha, *valor)?;
    }
    Ok(id)
}

/// Lo pone como tarjeta, detrás de las demás, o lo devuelve a la lista. Si ya estaba, no lo mueve.
fn colocar(tx: &Transaction, id: i64, en_tarjeta: bool) -> Res<()> {
    if en_tarjeta {
        tx.execute(
            "UPDATE habito SET tarjeta = ?2 WHERE id = ?1 AND tarjeta IS NULL",
            [id, ultimo_sitio(tx)?],
        )?;
    } else {
        tx.execute("UPDATE habito SET tarjeta = NULL WHERE id = ?1", [id])?;
    }
    Ok(())
}

pub fn editar(tx: &Transaction, id: i64, cambios: &Cambios) -> Res<()> {
    if let Some(d) = &cambios.datos {
        let filas = tx.execute(
            "UPDATE habito SET nombre = ?2, color = ?3, unidad = ?4, paso = ?5, en_rueda = ?6 WHERE id = ?1",
            params![id, d.nombre, d.color, d.unidad, d.paso, d.en_rueda],
        )?;
        if filas != 1 {
            return fallo("Ese hábito ya no existe.");
        }
        colocar(tx, id, d.en_tarjeta)?;
    }
    if let Some(inicio) = &cambios.inicio {
        // La primera configuración tiene que seguir siendo la primera.
        let filas = tx.execute(
            "UPDATE habito_config SET desde = ?2
             WHERE habito_id = ?1 AND desde = (SELECT min(desde) FROM habito_config WHERE habito_id = ?1)
               AND NOT EXISTS (
                 SELECT 1 FROM habito_config c
                 WHERE c.habito_id = ?1 AND c.desde <= ?2 AND c.desde > habito_config.desde)",
            params![id, inicio],
        )?;
        if filas != 1 {
            return fallo("El inicio tiene que ser anterior al primer cambio del hábito.");
        }
    }
    if let Some(config) = &cambios.config {
        poner_config(tx, id, config)?;
    }
    Ok(())
}

pub fn borrar(tx: &Transaction, id: i64) -> Res<()> {
    tx.execute("DELETE FROM habito WHERE id = ?1", [id])?;
    Ok(())
}

/// Con valor 0 se quita la marca.
pub fn marcar(tx: &Transaction, id: i64, fecha: &str, valor: i64) -> Res<()> {
    if valor == 0 {
        tx.execute(
            "DELETE FROM registro WHERE habito_id = ?1 AND fecha = ?2",
            params![id, fecha],
        )?;
    } else {
        tx.execute(
            "INSERT INTO registro (habito_id, fecha, valor) VALUES (?1, ?2, ?3)
             ON CONFLICT (habito_id, fecha) DO UPDATE SET valor = excluded.valor",
            params![id, fecha, valor],
        )?;
        tx.execute(
            "DELETE FROM no_hecho WHERE habito_id = ?1 AND fecha = ?2",
            params![id, fecha],
        )?;
    }
    Ok(())
}

/// Recuerda que se ha contestado «No lo hice». No cambia ningún cálculo.
pub fn no_hecho(tx: &Transaction, id: i64, fecha: &str) -> Res<()> {
    tx.execute(
        "INSERT INTO no_hecho (habito_id, fecha) VALUES (?1, ?2) ON CONFLICT DO NOTHING",
        params![id, fecha],
    )?;
    Ok(())
}

pub fn cambiar_pausas(tx: &Transaction, cambio: &CambioPausas) -> Res<()> {
    for id in &cambio.borrar {
        tx.execute("DELETE FROM pausa WHERE id = ?1", [id])?;
    }
    for p in &cambio.guardar {
        let filas = match p.id {
            None => tx.execute(
                "INSERT INTO pausa (desde, hasta, motivo, nota) VALUES (?1, ?2, ?3, ?4)",
                params![p.desde, p.hasta, p.motivo, p.nota],
            )?,
            Some(id) => tx.execute(
                "UPDATE pausa SET desde = ?2, hasta = ?3, motivo = ?4, nota = ?5 WHERE id = ?1",
                params![id, p.desde, p.hasta, p.motivo, p.nota],
            )?,
        };
        if filas != 1 {
            return fallo("Esa pausa ya no existe.");
        }
    }
    Ok(())
}
