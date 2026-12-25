"""Crea una base de datos inventada, con un año de historia: datos_de_prueba.py carpeta [versión] [niveles].

Con `niveles`, los hábitos están a un día de cada fuego nuevo.

No abre ninguna base que ya exista. La carpeta la elige `scripts/prueba.sh`, nunca la de los datos de verdad.
"""
import datetime as d
import pathlib
import random
import sqlite3
import sys

carpeta = pathlib.Path(sys.argv[1])
sql = sorted((pathlib.Path(__file__).parent.parent / 'src-tauri/src/datos').glob('0*.sql'))
version = int(sys.argv[2]) if len(sys.argv) > 2 else len(sql)
archivo = carpeta / 'lumbre.db'
if archivo.exists():
    sys.exit(f'Ya hay datos en {archivo}.')
carpeta.mkdir(parents=True, exist_ok=True)

b = sqlite3.connect(archivo)
b.execute('PRAGMA foreign_keys = ON')
for m in sql[:version]:
    b.executescript(m.read_text(encoding='utf-8'))
b.execute(f'PRAGMA user_version = {version}')
b.execute(f'PRAGMA application_id = {0x4C554D42}')

azar = random.Random(7)
hoy = d.date.today()
f = lambda hace: (hoy - d.timedelta(hace)).isoformat()

HABITOS = [  # nombre, tipo, color, unidad, paso, días, margen, meta
    ('Gimnasio', 'si_no', 'coral', '', 100, 31, 2, 100), ('Estudiar una hora', 'si_no', 'menta', '', 100, 31, 1, 100), ('Estirar', 'si_no', 'lima', '', 100, 127, 0, 100),
    ('Beber agua', 'contador', 'cielo', 'vasos', 100, 127, 0, 800), ('Dormir', 'cantidad', 'azul', 'h', 50, 127, 1, 750), ('Leer', 'cantidad', 'arena', 'páginas', 500, 127, 0, 2000),
    ('Bollería', 'dejar', 'ambar', '', 100, 127, 0, 100), ('Móvil en la cama', 'dejar', 'rosa', '', 100, 127, 0, 100),
]
RACHAS = None
if sys.argv[3:] == ['niveles']:
    RACHAS = [0, 2, 6, 13, 29, 99, 364, 6, 13, 6]
    colores = ['coral', 'menta', 'lima', 'cielo', 'azul', 'arena', 'ambar']
    HABITOS = [(f'Hoy hará {n + 1} días' if n else 'Primer día', 'si_no', c, '', 100, 127, 0, 100) for n, c in zip(RACHAS, colores)]
    HABITOS += [
        ('Beber agua', 'contador', 'cielo', 'vasos', 100, 127, 0, 800), ('Dormir', 'cantidad', 'azul', 'h', 50, 127, 0, 750), ('Bollería', 'dejar', 'ambar', '', 100, 127, 0, 100)]
for i, (nombre, tipo, color, unidad, paso, dias, margen, meta) in enumerate(HABITOS, 1):
    b.execute('INSERT INTO habito (id, nombre, tipo, color, unidad, paso, en_rueda, orden, tarjeta) VALUES (?,?,?,?,?,?,1,?,?)', (i, nombre, tipo, color, unidad, paso, i, i if unidad else None))
    b.execute('INSERT INTO habito_config VALUES (?,?,1,?,?,?)', (i, f(400), dias, margen, meta))
    if RACHAS:
        for k in [RACHAS[i - 1] + 1] if tipo == 'dejar' else range(1, RACHAS[i - 1] + 1):
            b.execute('INSERT INTO registro VALUES (?,?,?)', (i, f(k), meta))
        continue
    for k in range(1, 365):
        suerte = azar.random()
        if suerte < (0.02 if tipo == 'dejar' else 0.97 if k < 20 else 0.8):
            b.execute('INSERT INTO registro VALUES (?,?,?)', (i, f(k), meta if not unidad or suerte < 0.65 else max(paso, meta // 2 // paso * paso)))
if not RACHAS: b.execute("INSERT INTO pausa (desde, hasta, motivo) VALUES (?, ?, 'vacaciones')", (f(140), f(127)))

b.execute("INSERT INTO tarjeta (nombre, color, unidad, paso, orden) VALUES ('Café', 'coral', 'tazas', 100, 20)")
for k in range(1, 365):
    b.execute('INSERT INTO apunte VALUES (1, ?, ?)', (f(k), azar.randrange(4) * 100))
    b.execute('INSERT INTO animo VALUES (?, ?, ?, ?)', (f(k), azar.randint(2, 5), azar.randint(1, 5), 'Una línea sobre el día' if k % 3 == 0 else ''))
for k, texto in enumerate(['Pedir cita para el pelo', 'Ordenar el trastero', 'Mirar un monitor', 'Devolver el libro', 'Cambiar la bombilla']):
    b.execute('INSERT INTO pendiente (texto, hecho) VALUES (?, ?)', (texto, f(k) if k > 2 else None))
# Uno con fecha: al abrirlo con la fase 4 tiene que pasar al calendario.
if version < 5:
    b.execute('INSERT INTO pendiente (texto, fecha, hora) VALUES (?, ?, ?)', ('Dentista', f(-6), '16:30'))

if version >= 4:
    def evento(hace, titulo, clase='evento', hora=None, minutos=60):
        b.execute('INSERT INTO evento (titulo, clase, fecha, hora, minutos) VALUES (?,?,?,?,?)', (titulo, clase, f(hace), hora, minutos if hora else None))
    for e in [(0, 'Tutoría del proyecto', 'evento', '20:00', 45), (-1, 'Cena en casa de los abuelos', 'evento', '21:00', 180), (-3, 'Comida en familia'), (-6, 'Dentista', 'cita', '16:30'), (-8, 'Fiesta en casa de Ana', 'evento', '22:00', 300),
              (-23, 'Práctica de Redes', 'entrega'), (-26, 'Examen de Redes', 'examen', '10:00', 120), (-29, 'Examen de Sistemas', 'examen', '09:00', 180)]:
        evento(*e)
    # Lo que se pasó de fecha sin hacer.
    if version >= 6:
        for hace, titulo in [(2, 'Renovar el carné de la biblioteca'), (9, 'Llamar al seguro')]:
            evento(hace, titulo)
            b.execute("UPDATE evento SET tarea = 'pendiente' WHERE id = last_insert_rowid()")
    for k in range(3, 365):
        if azar.random() < 0.6:
            evento(k, *azar.choice([('Tutoría', 'evento', '12:00'), ('Entrega de ejercicios', 'entrega'), ('Examen parcial', 'examen', '09:00', 90), ('Peluquería', 'cita', '17:00'), ('Cena con amigos', 'evento', '21:30', 150)]))
    for c in [('Comida', 'menta'), ('Casa', 'arena'), ('Transporte', 'cielo'), ('Ocio', 'rosa'), ('Estudios', 'ambar'), ('Nómina', 'lima')]:
        b.execute('INSERT INTO categoria (nombre, color) VALUES (?, ?)', c)
    apuntar = lambda hace, concepto, centimos, c: b.execute('INSERT INTO movimiento (fecha, concepto, centimos, categoria_id) VALUES (?,?,?,?)', (f(hace), concepto, centimos, c))
    for k in range(364, -1, -1):
        dia = (hoy - d.timedelta(k)).day
        if dia == 1: apuntar(k, 'Alquiler', -28000, 2)
        if dia == 2: apuntar(k, 'Media jornada', 62000 + azar.randrange(9000), 6)
        for _ in range(azar.choice([0, 0, 1, 1, 2])):
            concepto, base, c = azar.choice([('Compra de la semana', 1900, 1), ('Gasolina', 2600, 3), ('Cine', 850, 4), ('Café con apuntes', 260, 4), ('Bonobús', 1220, 3), ('Fotocopias', 430, 5), ('Farmacia', 960, None)])
            apuntar(k, concepto, -round(base * azar.uniform(0.7, 1.3)), c)
    b.execute('INSERT INTO limite VALUES (?, 75000)', (f(364)[:8] + '01',))
    for i, (nombre, color, hechos, pasos) in enumerate([
        ('Aprobar el curso', 'menta', 3, ['Primera evaluación', 'Recuperar Sistemas', 'Apuntarme al proyecto', 'Entregar la práctica de Redes', 'Exámenes de enero', 'Segunda evaluación', 'Presentar el proyecto']),
        ('Correr 10 km', 'coral', 2, ['Correr 2 km sin parar', 'Correr 4 km', 'Correr 6 km', 'Correr 8 km', 'Correr los 10']),
        ('Sacarme el B2 de inglés', 'azul', 0, ['Mirar convocatorias', 'Hacer un simulacro', 'Pagar la matrícula']),
        ('Hacer el Camino', 'ambar', 6, ['Elegir la ruta', 'Mirar los trenes', 'Reservar los albergues', 'Comprar la mochila', 'Estrenar las botas', 'Andar 10 km', 'Andar 15 km', 'Andar 20 km con peso', 'Sacar la credencial', 'Hacer la lista', 'Preparar el botiquín', 'Llegar a Santiago']),
    ], 1):
        b.execute('INSERT INTO objetivo (id, nombre, color, orden) VALUES (?,?,?,?)', (i, nombre, color, i))
        for k, texto in enumerate(pasos):
            b.execute('INSERT INTO paso (objetivo_id, texto, hecho, orden) VALUES (?,?,?,?)', (i, texto, f(20 - k) if k < hechos else None, k))
b.commit()
print(f'Datos de prueba creados en {archivo}.')
