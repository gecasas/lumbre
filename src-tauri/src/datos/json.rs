//! Exportar e importar. Lee las tablas del propio esquema: una tabla nueva no obliga a tocar esto.

use super::base::{comprobar, en_memoria, fallo, migrar, tal, version, Fallo, Res};
use crate::textos::Texto::{self, *};
use rusqlite::{params_from_iter, types::Value as Sql, Connection};
use serde_json::{Map, Value};

const FORMATO: &str = "lumbre";

fn tablas(base: &Connection) -> Res<Vec<String>> {
    let nombres = base
        .prepare("SELECT name FROM sqlite_schema WHERE type = 'table' AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\' ORDER BY rowid")?
        .query_map([], |f| f.get(0))?
        .collect::<Result<_, _>>()?;
    Ok(nombres)
}

fn columnas(base: &Connection, tabla: &str) -> Res<Vec<String>> {
    let nombres = base
        .prepare("SELECT name FROM pragma_table_info(?1)")?
        .query_map([tabla], |f| f.get(0))?
        .collect::<Result<_, _>>()?;
    Ok(nombres)
}

/// Una fila por línea, para que se pueda leer y comparar a mano.
pub fn escribir(base: &Connection, exportado: &str) -> Res<String> {
    let mut texto = format!(
        "{{\n\"formato\": \"{FORMATO}\",\n\"version\": {},\n\"exportado\": \"{exportado}\",\n\"tablas\": {{",
        version(base)?
    );
    for (i, tabla) in tablas(base)?.iter().enumerate() {
        let columnas = columnas(base, tabla)?;
        let mut consulta = base.prepare(&format!("SELECT * FROM \"{tabla}\" ORDER BY 1, 2"))?;
        let mut filas = consulta.query([])?;
        let mut lineas = vec![];
        while let Some(fila) = filas.next()? {
            let mut objeto = Map::new();
            for (c, nombre) in columnas.iter().enumerate() {
                let valor = match fila.get(c)? {
                    Sql::Null => Value::Null,
                    Sql::Integer(n) => n.into(),
                    Sql::Text(t) => t.into(),
                    _ => {
                        return fallo(NoSeExporta {
                            tabla: tabla.clone(),
                            campo: nombre.clone(),
                        })
                    }
                };
                objeto.insert(nombre.clone(), valor);
            }
            lineas.push(format!("\n{}", Value::Object(objeto)));
        }
        let coma = if i == 0 { "" } else { "," };
        texto += &format!("{coma}\n\"{tabla}\": [{}]", lineas.join(","));
    }
    Ok(texto + "\n}\n}\n")
}

/// Construye en memoria una base con lo que dice el JSON. Si algo no encaja, falla sin haber tocado nada.
pub fn leer(texto: &str, migraciones: &[&str]) -> Res<Connection> {
    let raiz: Value = serde_json::from_str(texto).map_err(|e| {
        Fallo(NoEsJson {
            linea: e.line(),
            columna: e.column(),
        })
    })?;
    if raiz["formato"] != FORMATO {
        return fallo(NoEsExportacion);
    }
    let suya = match raiz["version"].as_u64() {
        Some(v) if v >= 1 => v as usize,
        _ => return fallo(ExportacionSinVersion),
    };
    if suya > migraciones.len() {
        return fallo(ExportacionMasNueva {
            suya,
            maxima: migraciones.len(),
        });
    }
    let Some(contenido) = raiz["tablas"].as_object() else {
        return fallo(ExportacionSinTablas);
    };

    // Se carga con el esquema de su versión y después se migra, como cualquier base antigua.
    let mut base = en_memoria(&migraciones[..suya])?;
    let esperadas = tablas(&base)?;
    if let Some(rara) = contenido.keys().find(|t| !esperadas.contains(t)) {
        return fallo(TablaDesconocida(rara.clone()));
    }
    let tx = base.transaction()?;
    tx.pragma_update(None, "defer_foreign_keys", true)?;
    for tabla in &esperadas {
        let Some(filas) = contenido.get(tabla).and_then(Value::as_array) else {
            return fallo(FaltaTabla(tabla.clone()));
        };
        let columnas = columnas(&tx, tabla)?;
        let huecos = vec!["?"; columnas.len()].join(", ");
        let mut insertar = tx.prepare(&format!("INSERT INTO \"{tabla}\" VALUES ({huecos})"))?;
        for (i, fila) in filas.iter().enumerate() {
            let en_fila = |motivo: Texto| {
                Fallo(EnFila {
                    tabla: tabla.clone(),
                    fila: i + 1,
                    motivo: Box::new(motivo),
                })
            };
            let valores = valores(fila, &columnas).map_err(en_fila)?;
            insertar
                .execute(params_from_iter(valores))
                .map_err(|e| en_fila(tal(e)))?;
        }
    }
    let sin_config: Option<String> = tx
        .prepare("SELECT nombre FROM habito WHERE id NOT IN (SELECT habito_id FROM habito_config)")?
        .query_map([], |f| f.get(0))?
        .next()
        .transpose()?;
    if let Some(nombre) = sin_config {
        return fallo(HabitoSinInicio(nombre));
    }
    comprobar(&tx)?;
    tx.commit()?;
    migrar(&mut base, migraciones)?;
    Ok(base)
}

fn valores(fila: &Value, columnas: &[String]) -> Result<Vec<Sql>, Texto> {
    let objeto = fila.as_object().ok_or(NoEsObjeto)?;
    if let Some(rara) = objeto.keys().find(|c| !columnas.contains(c)) {
        return Err(CampoDesconocido(rara.clone()));
    }
    columnas
        .iter()
        .map(|c| match objeto.get(c) {
            None => Err(FaltaCampo(c.clone())),
            Some(Value::Null) => Ok(Sql::Null),
            Some(Value::String(t)) => Ok(Sql::Text(t.clone())),
            Some(Value::Number(n)) => n
                .as_i64()
                .map(Sql::Integer)
                .ok_or_else(|| NoEsEntero(c.clone())),
            Some(_) => Err(NoEsTextoNiNumero(c.clone())),
        })
        .collect()
}
