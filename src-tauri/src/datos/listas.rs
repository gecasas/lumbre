//! Listas, sus campos y sus elementos. Aquí tampoco hay reglas.

use super::base::{fallo, Res};
use rusqlite::{params, Connection, Row, Transaction};
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, HashMap};

/// Un campo propio de una lista.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Campo {
    /// Vacío en uno nuevo.
    pub id: Option<i64>,
    pub nombre: String,
    pub tipo: String,
    pub opciones: Vec<String>,
    pub activo: bool,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Lista {
    /// Vacío en una nueva.
    pub id: Option<i64>,
    pub nombre: String,
    pub icono: String,
    pub color: String,
    pub orden: i64,
    pub archivada: bool,
    pub creada: String,
    pub escala: String,
    pub estado_pendiente: String,
    pub estado_curso: String,
    pub estado_hecho: String,
    pub al_anadir: String,
    pub vista: String,
    pub ordenar: String,
    pub al_reves: bool,
    /// Los de siempre que usa.
    pub campos: Vec<String>,
    /// Los suyos, en su orden.
    pub propios: Vec<Campo>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct Elemento {
    /// Vacío en uno nuevo.
    pub id: Option<i64>,
    pub lista_id: i64,
    pub nombre: String,
    pub orden: i64,
    pub apuntado: String,
    pub comentario: String,
    pub nota: Option<i64>,
    pub estado: String,
    pub hecho: Option<String>,
    pub ubicacion: String,
    pub precio: Option<i64>,
    pub enlace: String,
    pub etiquetas: Vec<String>,
    pub favorito: bool,
    /// De cada campo propio, lo escrito. También los de otra lista en la que estuvo.
    pub valores: BTreeMap<i64, String>,
}

/// Lo que se guarda en una columna con una cosa por línea.
fn partir(texto: String) -> Vec<String> {
    texto
        .split('\n')
        .filter(|l| !l.is_empty())
        .map(Into::into)
        .collect()
}

const COLUMNAS_LISTA: &str =
    "nombre, icono, color, orden, archivada, creada, escala, estado_pendiente, estado_curso, estado_hecho, al_anadir, vista, ordenar, al_reves";
const COLUMNAS_ELEMENTO: &str =
    "lista_id, nombre, orden, apuntado, comentario, nota, estado, hecho, ubicacion, precio, enlace, etiquetas, favorito";

pub fn leer(base: &Connection) -> Res<Vec<Lista>> {
    let mut listas = base
        .prepare(&format!(
            "SELECT id, {COLUMNAS_LISTA} FROM lista ORDER BY orden, id"
        ))?
        .query_map([], |f| {
            Ok(Lista {
                id: f.get(0)?,
                nombre: f.get(1)?,
                icono: f.get(2)?,
                color: f.get(3)?,
                orden: f.get(4)?,
                archivada: f.get(5)?,
                creada: f.get(6)?,
                escala: f.get(7)?,
                estado_pendiente: f.get(8)?,
                estado_curso: f.get(9)?,
                estado_hecho: f.get(10)?,
                al_anadir: f.get(11)?,
                vista: f.get(12)?,
                ordenar: f.get(13)?,
                al_reves: f.get(14)?,
                campos: vec![],
                propios: vec![],
            })
        })?
        .collect::<Result<Vec<_>, _>>()?;
    let mut campos =
        base.prepare("SELECT campo FROM lista_campo WHERE lista_id = ?1 ORDER BY campo")?;
    let mut propios = base.prepare(
        "SELECT id, nombre, tipo, opciones, activo FROM campo WHERE lista_id = ?1 ORDER BY orden, id",
    )?;
    for l in &mut listas {
        l.campos = campos
            .query_map([l.id], |f| f.get(0))?
            .collect::<Result<_, _>>()?;
        l.propios = propios
            .query_map([l.id], |f| {
                Ok(Campo {
                    id: f.get(0)?,
                    nombre: f.get(1)?,
                    tipo: f.get(2)?,
                    opciones: partir(f.get(3)?),
                    activo: f.get(4)?,
                })
            })?
            .collect::<Result<_, _>>()?;
    }
    Ok(listas)
}

pub fn leer_elementos(base: &Connection) -> Res<Vec<Elemento>> {
    // De una vez: con miles de elementos, una consulta por cada uno se notaría al abrir.
    let mut valores: HashMap<i64, BTreeMap<i64, String>> = HashMap::new();
    let mut consulta = base.prepare("SELECT elemento_id, campo_id, valor FROM valor")?;
    let mut filas = consulta.query([])?;
    while let Some(f) = filas.next()? {
        valores
            .entry(f.get(0)?)
            .or_default()
            .insert(f.get(1)?, f.get(2)?);
    }
    let mut leer_fila = |f: &Row| {
        let id: i64 = f.get(0)?;
        Ok(Elemento {
            id: Some(id),
            lista_id: f.get(1)?,
            nombre: f.get(2)?,
            orden: f.get(3)?,
            apuntado: f.get(4)?,
            comentario: f.get(5)?,
            nota: f.get(6)?,
            estado: f.get(7)?,
            hecho: f.get(8)?,
            ubicacion: f.get(9)?,
            precio: f.get(10)?,
            enlace: f.get(11)?,
            etiquetas: partir(f.get(12)?),
            favorito: f.get(13)?,
            valores: valores.remove(&id).unwrap_or_default(),
        })
    };
    let elementos = base
        .prepare(&format!(
            "SELECT id, {COLUMNAS_ELEMENTO} FROM elemento ORDER BY id"
        ))?
        .query_map([], |f| leer_fila(f))?
        .collect::<Result<_, _>>()?;
    Ok(elementos)
}

/// Con número, la pone con ese mismo: solo lo usa «Deshacer», y ningún número se repite.
fn insertar_lista(tx: &Transaction, l: &Lista) -> Res<i64> {
    tx.execute(
        &format!("INSERT INTO lista (id, {COLUMNAS_LISTA}) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?15)"),
        params![
            l.id, l.nombre, l.icono, l.color, l.orden, l.archivada, l.creada, l.escala, l.estado_pendiente,
            l.estado_curso, l.estado_hecho, l.al_anadir, l.vista, l.ordenar, l.al_reves
        ],
    )?;
    Ok(tx.last_insert_rowid())
}

fn poner_campos(tx: &Transaction, id: i64, campos: &[String]) -> Res<()> {
    tx.execute("DELETE FROM lista_campo WHERE lista_id = ?1", [id])?;
    for campo in campos {
        tx.execute(
            "INSERT INTO lista_campo VALUES (?1, ?2)",
            params![id, campo],
        )?;
    }
    Ok(())
}

fn insertar_campo(tx: &Transaction, lista: i64, c: &Campo, orden: usize) -> Res<()> {
    tx.execute(
        "INSERT INTO campo (id, lista_id, nombre, tipo, opciones, activo, orden) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
        params![c.id, lista, c.nombre, c.tipo, c.opciones.join("\n"), c.activo, orden as i64],
    )?;
    Ok(())
}

/// Guarda la lista tal como llega: los campos propios que ya no están se borran, con lo escrito en ellos.
pub fn guardar(tx: &Transaction, l: &Lista) -> Res<i64> {
    let id = match l.id {
        None => insertar_lista(tx, l)?,
        Some(id) => {
            let filas = tx.execute(
                "UPDATE lista SET nombre = ?2, icono = ?3, color = ?4, orden = ?5, archivada = ?6, escala = ?7, estado_pendiente = ?8,
                   estado_curso = ?9, estado_hecho = ?10, al_anadir = ?11, vista = ?12, ordenar = ?13, al_reves = ?14 WHERE id = ?1",
                params![
                    id, l.nombre, l.icono, l.color, l.orden, l.archivada, l.escala, l.estado_pendiente, l.estado_curso,
                    l.estado_hecho, l.al_anadir, l.vista, l.ordenar, l.al_reves
                ],
            )?;
            if filas != 1 {
                return fallo("Esa lista ya no existe.");
            }
            id
        }
    };
    poner_campos(tx, id, &l.campos)?;
    let suyos: Vec<i64> = tx
        .prepare("SELECT id FROM campo WHERE lista_id = ?1")?
        .query_map([id], |f| f.get(0))?
        .collect::<Result<_, _>>()?;
    for viejo in &suyos {
        if !l.propios.iter().any(|c| c.id == Some(*viejo)) {
            tx.execute("DELETE FROM campo WHERE id = ?1", [viejo])?;
        }
    }
    for (i, c) in l.propios.iter().enumerate() {
        if c.id.is_none() {
            insertar_campo(tx, id, c, i)?;
            continue;
        }
        // Con la lista en la condición, no se puede tocar un campo ajeno sin querer.
        let filas = tx.execute(
            "UPDATE campo SET nombre = ?3, tipo = ?4, opciones = ?5, activo = ?6, orden = ?7 WHERE id = ?1 AND lista_id = ?2",
            params![c.id, id, c.nombre, c.tipo, c.opciones.join("\n"), c.activo, i as i64],
        )?;
        if filas != 1 {
            return fallo("Uno de los campos ya no existe.");
        }
    }
    Ok(id)
}

/// Con todos sus elementos.
pub fn borrar(tx: &Transaction, id: i64) -> Res<()> {
    tx.execute("DELETE FROM lista WHERE id = ?1", [id])?;
    Ok(())
}

pub fn ordenar(tx: &Transaction, orden: &[i64]) -> Res<()> {
    poner_orden(
        tx,
        "UPDATE lista SET orden = ?2 WHERE id = ?1",
        orden,
        "Alguna de esas listas ya no existe.",
    )
}

pub fn ordenar_elementos(tx: &Transaction, orden: &[i64]) -> Res<()> {
    poner_orden(
        tx,
        "UPDATE elemento SET orden = ?2 WHERE id = ?1",
        orden,
        "Alguno de esos elementos ya no existe.",
    )
}

fn poner_orden(tx: &Transaction, orden_sql: &str, ids: &[i64], si_falta: &str) -> Res<()> {
    let mut cambiar = tx.prepare(orden_sql)?;
    for (i, id) in ids.iter().enumerate() {
        if cambiar.execute([*id, i as i64 + 1])? != 1 {
            return fallo(si_falta);
        }
    }
    Ok(())
}

/// Copia la lista con sus campos y, si se pide, con sus elementos. Cada valor pasa al campo copiado que le toca.
pub fn duplicar(
    tx: &Transaction,
    id: i64,
    nombre: &str,
    creada: &str,
    con_elementos: bool,
) -> Res<i64> {
    let Some(original) = leer(tx)?.into_iter().find(|l| l.id == Some(id)) else {
        return fallo("Esa lista ya no existe.");
    };
    // Va justo detrás de la suya: con el mismo orden, decide el número.
    let nueva = insertar_lista(
        tx,
        &Lista {
            id: None,
            nombre: nombre.into(),
            creada: creada.into(),
            archivada: false,
            ..original.clone()
        },
    )?;
    poner_campos(tx, nueva, &original.campos)?;
    let mut pareja = HashMap::new();
    for (i, c) in original.propios.iter().enumerate() {
        insertar_campo(
            tx,
            nueva,
            &Campo {
                id: None,
                ..c.clone()
            },
            i,
        )?;
        pareja.insert(c.id, tx.last_insert_rowid());
    }
    if con_elementos {
        for mut e in leer_elementos(tx)?.into_iter().filter(|e| e.lista_id == id) {
            e.id = None;
            e.lista_id = nueva;
            e.valores = e
                .valores
                .into_iter()
                .filter_map(|(c, v)| Some((*pareja.get(&Some(c))?, v)))
                .collect();
            insertar_elemento(tx, &e)?;
        }
    }
    Ok(nueva)
}

fn insertar_elemento(tx: &Transaction, e: &Elemento) -> Res<i64> {
    tx.prepare(&format!(
        "INSERT INTO elemento (id, {COLUMNAS_ELEMENTO}) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14)"
    ))?
    .execute(params![
        e.id,
        e.lista_id,
        e.nombre,
        e.orden,
        e.apuntado,
        e.comentario,
        e.nota,
        e.estado,
        e.hecho,
        e.ubicacion,
        e.precio,
        e.enlace,
        e.etiquetas.join("\n"),
        e.favorito
    ])?;
    let id = tx.last_insert_rowid();
    poner_valores(tx, id, &e.valores)?;
    Ok(id)
}

fn poner_valores(tx: &Transaction, id: i64, valores: &BTreeMap<i64, String>) -> Res<()> {
    let mut poner = tx.prepare("INSERT INTO valor VALUES (?1, ?2, ?3)")?;
    for (campo, valor) in valores {
        poner.execute(params![id, campo, valor])?;
    }
    Ok(())
}

/// Entran todos o ninguno. Devuelve sus números, en el mismo orden. El día en que se apuntó no cambia.
pub fn guardar_elementos(tx: &Transaction, elementos: &[Elemento]) -> Res<Vec<i64>> {
    elementos
        .iter()
        .map(|e| {
            let Some(id) = e.id else {
                return insertar_elemento(tx, e);
            };
            let filas = tx
                .prepare(
                    "UPDATE elemento SET lista_id = ?2, nombre = ?3, orden = ?4, comentario = ?5, nota = ?6, estado = ?7, hecho = ?8,
                       ubicacion = ?9, precio = ?10, enlace = ?11, etiquetas = ?12, favorito = ?13 WHERE id = ?1",
                )?
                .execute(params![
                    id,
                    e.lista_id,
                    e.nombre,
                    e.orden,
                    e.comentario,
                    e.nota,
                    e.estado,
                    e.hecho,
                    e.ubicacion,
                    e.precio,
                    e.enlace,
                    e.etiquetas.join("\n"),
                    e.favorito
                ])?;
            if filas != 1 {
                return fallo("Ese elemento ya no existe.");
            }
            tx.prepare("DELETE FROM valor WHERE elemento_id = ?1")?
                .execute([id])?;
            poner_valores(tx, id, &e.valores)?;
            Ok(id)
        })
        .collect()
}

pub fn borrar_elementos(tx: &Transaction, ids: &[i64]) -> Res<()> {
    let mut borrar = tx.prepare("DELETE FROM elemento WHERE id = ?1")?;
    for id in ids {
        borrar.execute([id])?;
    }
    Ok(())
}

/// Deshace un borrado: todo vuelve con su mismo número. La lista solo va si también se borró.
pub fn reponer(tx: &Transaction, lista: Option<&Lista>, elementos: &[Elemento]) -> Res<()> {
    if let Some(l) = lista {
        let id = insertar_lista(tx, l)?;
        poner_campos(tx, id, &l.campos)?;
        for (i, c) in l.propios.iter().enumerate() {
            insertar_campo(tx, id, c, i)?;
        }
    }
    for e in elementos {
        insertar_elemento(tx, e)?;
    }
    Ok(())
}
