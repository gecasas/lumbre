"""Crea una base de datos inventada, con un año de historia: datos_de_prueba.py carpeta [versión] [niveles|mil|trofeos|album].

Con `niveles`, los hábitos están a un día de cada fuego nuevo. Con `mil`, la lista de películas tiene 1.000.
Con `trofeos`, medio álbum y cinco avisos pendientes, uno de cada categoría. Con `album`, el álbum completo.

No abre ninguna base que ya exista. La carpeta la elige `scripts/prueba.sh`, nunca la de los datos de verdad.
"""
import datetime as d
import pathlib
import random
import re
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
if version >= 8:
    CAMPOS = ['estado', 'nota', 'hecho', 'favorito', 'comentario', 'etiquetas']
    def lista(nombre, icono, color, estados, campos, propio, elementos, escala='estrellas', vista='compacta', archivada=0):
        l = b.execute('INSERT INTO lista (nombre, icono, color, orden, archivada, creada, escala, estado_pendiente, estado_curso, estado_hecho, vista) SELECT ?, ?, ?, count(*) + 1, ?, ?, ?, ?, ?, ?, ? FROM lista',
                      (nombre, icono, color, archivada, f(364), escala, *estados, vista)).lastrowid
        b.executemany('INSERT INTO lista_campo VALUES (?, ?)', [(l, c) for c in campos])
        campo = propio and b.execute('INSERT INTO campo (lista_id, nombre, tipo, opciones, orden) VALUES (?, ?, ?, ?, 1)', (l, *propio)).lastrowid
        for i, (texto, apuntado, estado, hecho, nota, mas) in enumerate(elementos, 1):
            datos = {'lista_id': l, 'nombre': texto, 'orden': i, 'apuntado': f(apuntado), 'estado': estado, 'hecho': None if hecho is None else f(hecho), 'nota': nota, **{k: v for k, v in mas.items() if k != 'propio'}}
            e = b.execute(f"INSERT INTO elemento ({', '.join(datos)}) VALUES ({', '.join('?' * len(datos))})", list(datos.values())).lastrowid
            if 'propio' in mas: b.execute('INSERT INTO valor VALUES (?, ?, ?)', (e, campo, mas['propio']))
    hecho = lambda texto, apuntado, hace, nota, **mas: (texto, apuntado, 'hecho', hace, nota, mas)
    falta = lambda texto, apuntado, estado='pendiente', **mas: (texto, apuntado, estado, None, None, mas)
    pelis = [
        hecho('Volver', 300, 298, 100, favorito=1, etiquetas='drama\nen familia', propio='En casa', comentario='La escena del mercado. Y Carmen Maura escondida debajo de la cama.\nMi madre se rió y lloró, por este orden.'),
        hecho('El viaje de Chihiro', 262, 250, 100, favorito=1, etiquetas='animación', propio='En casa', comentario='La tercera vez y sigo descubriendo cosas.'),
        hecho('La sociedad de la nieve', 240, 236, 90, etiquetas='drama\nhechos reales', propio='En el cine', comentario='Silencio en la sala al encenderse las luces.'),
        hecho('Campeones', 210, 205, 80, etiquetas='comedia\nen familia'), hecho('El día de la bestia', 131, 120, 85, favorito=1, etiquetas='comedia\nterror', comentario='De tradición, en Navidad.'),
        hecho('Fast & Furious 27: «A todo gas y sin frenos» — edición extendida del director con comentarios 🚗💨', 40, 22, 25, etiquetas='acción', comentario='Me lo pidió mi primo. 😅'),
        hecho('Ágora', 30, 3, 65, etiquetas='drama'), falta('Cinco lobitos', 28), falta('Perfect Days', 21, favorito=1, comentario='Recomendada por Marta.'), falta('Mars Express', 12, etiquetas='animación'), falta('Los santos inocentes', 9), falta('La La Land', 3), falta('Robot Dreams', 0, etiquetas='animación')]
    if sys.argv[3:] == ['mil']:
        pelis += [hecho(f'Película inventada número {k}', k % 700, k % 700, k % 10 * 10 + 10, etiquetas='drama', favorito=int(k % 11 == 0)) if k % 3 else falta(f'Película pendiente número {k}', k % 700) for k in range(1, 1001 - len(pelis))]
    lista('Películas', 'cine', 'coral', ('Quiero verla', '', 'Vista'), CAMPOS, ('Dónde la vi', 'opciones', 'En el cine\nEn casa'), pelis)
    lista('Sitios para comer', 'cubiertos', 'lima', ('Quiero ir', '', 'He ido'), CAMPOS + ['ubicacion', 'precio', 'enlace'], ('Qué pedir', 'texto', ''), [
        hecho('La freiduría del puerto', 200, 199, 88, favorito=1, ubicacion='Paseo marítimo, Málaga', precio=1850, etiquetas='pescado', propio='Boquerones al limón', comentario='Pedir los boquerones al limón y nada más. Bueno, y las berenjenas con miel.'),
        hecho('Venta de los montes', 90, 64, 91, ubicacion='Carretera de los montes', precio=1600, etiquetas='de cuchara\ndomingo', propio='Plato de los montes', comentario='Plato de los montes para dos y siesta para cuatro.'),
        hecho('Desayuno en la plaza', 45, 3, 67, ubicacion='Plaza de la Merced, Málaga', precio=420, etiquetas='desayuno', enlace='https://example.com/'),
        falta('La pizzería napolitana nueva', 14, ubicacion='Soho, Málaga'), falta('Arrocería que dijo Pablo', 6, ubicacion='El Palo, Málaga')], escala='diez', vista='fichas')
    lista('Libros', 'libro', 'ambar', ('Quiero leerlo', 'Leyéndolo', 'Leído'), CAMPOS, ('Autor', 'texto', ''), [
        hecho('Nada', 320, 290, 95, favorito=1, propio='Carmen Laforet'), hecho('Los girasoles ciegos', 180, 150, 90, propio='Alberto Méndez'), falta('El infinito en un junco', 60, 'curso', propio='Irene Vallejo'), falta('Patria', 33, propio='Fernando Aramburu')])
    lista('Ideas de regalo', 'regalo', 'rosa', ('Idea', 'Comprado', 'Regalado'), ['estado', 'hecho', 'comentario', 'precio', 'enlace'], ('Para quién', 'texto', ''), [
        falta('Taza de cerámica azul', 55, 'curso', precio=1800, propio='Mamá'), falta('Entradas para un concierto', 25, precio=4500, propio='Marta'), falta('Vale por una tarde de bricolaje', 11, precio=0, propio='El abuelo')])
    lista('Lugares y viajes', 'maleta', 'cielo', ('Quiero ir', '', 'He ido'), CAMPOS + ['ubicacion', 'enlace'], None, [])
    lista('Ideas sueltas del verano', 'bombilla', 'arena', ('Pendiente', '', 'Hecho'), ['comentario'], None, [falta('Un nombre para el proyecto', 90)], archivada=1)
if sys.argv[3:] in (['trofeos'], ['album']):
    # Con la pregunta del cumpleaños abierta, los avisos esperarían detrás.
    b.execute("INSERT INTO ajuste VALUES ('cumpleanos.preguntado', 'si')")
    rareza = (pathlib.Path(__file__).parent.parent / 'src/trofeos/rareza.ts').read_text(encoding='utf-8').split('CLASIFICACION')[1]
    clases = {r: re.findall(r"'([\w.-]+)'", re.search(rf'  {r}: \[(.*?)\]', rareza, re.S)[1]) for r in ('bronce', 'plata', 'oro', 'diamante', 'rubi')}
    pendientes = ['autobus', 'delfines', 'tiburon', 'dragon', 'ovni']
    colores = [f'dragon.{t}' for t in ('despejado', 'nuboso', 'cubierto', 'lluvia', 'tormenta', 'niebla')]
    if sys.argv[3] == 'album': vistos = sum(clases.values(), []) + colores
    else: vistos = clases['bronce'] + clases['plata'][1:9] + clases['oro'][:4] + ['dragon', 'reyes', 'ovni'] + colores[:2]
    for i, cual in enumerate(dict.fromkeys(vistos)):
        veces, primera = max(1, 60 - i * 2), f'{f(330 - i * 5)}T{9 + i % 12:02}:{i * 13 % 60:02}'
        b.execute('INSERT INTO ajuste VALUES (?, ?)', (f'sorpresa.{cual}', f"{veces}|{primera}|{f(i % 20 + 1) + 'T18:30' if veces > 1 else primera}"))
    if sys.argv[3] == 'trofeos': b.execute("INSERT INTO ajuste VALUES ('trofeos.avisar', ?)", (','.join(pendientes),))
b.commit()
print(f'Datos de prueba creados en {archivo}.')
