"""Mira lo que lleva dentro un instalador, ya abierto en una carpeta. Falla si hay algo que no debería ir.

python3 revisar.py carpeta
"""
import re
import sys
from pathlib import Path

ARCHIVOS_NO = re.compile(r"\.(db|sqlite3?|json|bak|pem|key|p12|env|log|map|ts|tsx|zip)$|copias|capturas|\.prueba", re.I)
# El identificador de la app lleva el usuario de GitHub: es el nombre de la carpeta de los datos y no sale en pantalla.
# La política de privacidad se enlaza en el repositorio, que es público.
PERMITIDO = re.compile(rb"io\.github\.gecasas\.lumbre|github\.com/gecasas/lumbre")
DENTRO_NO = {
    # «German» a secas no vale: el diccionario de Brotli, que va dentro del programa, trae «Germany» y «German law».
    "nombre": rb"(?i)germ\xc3\xa1n|german(?=cg|[/\\\\@])|gecasas|casas gil",
    "correo": rb"(?i)[\w.]+@gmail",
    "ruta de un portátil": rb"/home/(?!runner)[a-z]\w+/|proyectos/lumbre",
    # Las claves sí distinguen mayúsculas: sin eso salta con letras sueltas.
    "clave": rb"-----BEGIN [A-Z ]*PRIVATE KEY|gh[pousr]_[A-Za-z0-9]{30}|AKIA[0-9A-Z]{16}",
    "datos de ejemplo": rb"LUMBRE_ESCENA|datosDePrueba",
}

# La licencia lleva el nombre de quien la da y las de terceros, los correos de sus autores. Son públicas: en ellas solo
# se busca lo que no debería estar en ningún sitio.
LICENCIA = re.compile(r"(^|/)(LICENSE\.txt|THIRD-PARTY-LICENSES\.txt|doc/lumbre/copyright)$")
EN_LICENCIAS = {"ruta de un portátil", "clave", "datos de ejemplo"}

carpeta = Path(sys.argv[1])
mal = 0
for ruta in sorted(p for p in carpeta.rglob("*") if p.is_file()):
    datos = ruta.read_bytes()
    nombre = ruta.relative_to(carpeta).as_posix()
    print(f"{len(datos):>10}  {nombre}")
    pegas = ["no debería ir"] if ARCHIVOS_NO.search(nombre) else []
    if datos.startswith(b"SQLite format 3\0"):
        pegas.append("es una base de datos")
    # También en UTF-16, que es como guarda Windows muchos textos.
    for version in (datos, datos[::2], datos[1::2]):
        limpio = PERMITIDO.sub(b"", version)
        for que, patron in DENTRO_NO.items():
            if LICENCIA.search(nombre) and que not in EN_LICENCIAS:
                continue
            for m in list(re.finditer(patron, limpio))[:3]:
                pegas.append(f"{que}: {limpio[max(0, m.start() - 30):m.end() + 30]!r}")
    for pega in pegas:
        print("  FALLA:", pega)
    mal += len(pegas)
print("Nada raro." if not mal else f"{mal} cosas que mirar.")
sys.exit(mal > 0)
