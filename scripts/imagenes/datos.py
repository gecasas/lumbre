"""Una base inventada para las capturas del README: datos.py carpeta es|en AAAA-MM-DD [HH:MM] [--google].

Todo es mentira y los dos idiomas cuentan lo mismo. No abre ninguna base que ya exista.
"""
import datetime as d
import pathlib
import random
import re
import sqlite3
import sys

carpeta, idioma, hoy = pathlib.Path(sys.argv[1]), sys.argv[2], d.date.fromisoformat(sys.argv[3])
raiz = pathlib.Path(__file__).resolve().parents[2]
archivo = carpeta / 'lumbre.db'
if archivo.exists():
    sys.exit(f'Ya hay datos en {archivo}.')
carpeta.mkdir(parents=True, exist_ok=True)
b = sqlite3.connect(archivo)
b.execute('PRAGMA foreign_keys = ON')
sql = sorted((raiz / 'src-tauri/src/datos').glob('0*.sql'))
for m in sql:
    b.executescript(m.read_text(encoding='utf-8'))
b.execute(f'PRAGMA user_version = {len(sql)}')
b.execute(f'PRAGMA application_id = {0x4C554D42}')

azar = random.Random(11)
f = lambda hace: (hoy - d.timedelta(hace)).isoformat()
t = lambda es, en: es if idioma == 'es' else en

HABITOS = [  # nombre, tipo, color, unidad, paso, días, margen, meta, racha, suerte de antes
    (t('Salir a correr', 'Go for a run'), 'si_no', 'coral', '', 100, 0b0101010 | 1, 1, 100, 47, .75),
    (t('Leer antes de dormir', 'Read before bed'), 'si_no', 'arena', '', 100, 127, 0, 100, 112, .8),
    (t('Practicar italiano', 'Practise Italian'), 'si_no', 'menta', '', 100, 31, 1, 100, 31, .7),
    (t('Estirar', 'Stretch'), 'si_no', 'lima', '', 100, 127, 0, 100, 8, .6),
    (t('Beber agua', 'Drink water'), 'contador', 'cielo', t('vasos', 'glasses'), 100, 127, 0, 800, 15, .7),
    (t('Dormir', 'Sleep'), 'cantidad', 'azul', 'h', 50, 127, 1, 750, 5, .7),
    (t('Bollería', 'Pastries'), 'dejar', 'ambar', '', 100, 127, 0, 100, 38, .05),
    (t('Móvil en la cama', 'Phone in bed'), 'dejar', 'rosa', '', 100, 127, 0, 100, 12, .06),
]
for i, (nombre, tipo, color, unidad, paso, dias, margen, meta, racha, suerte) in enumerate(HABITOS, 1):
    b.execute('INSERT INTO habito (id, nombre, tipo, color, unidad, paso, en_rueda, orden, tarjeta) VALUES (?,?,?,?,?,?,1,?,?)', (i, nombre, tipo, color, unidad, paso, i, i if unidad else None))
    b.execute('INSERT INTO habito_config VALUES (?,?,1,?,?,?)', (i, f(330), dias, margen, meta))
    for k in range(0, 331):
        dentro = k <= racha
        if tipo == 'dejar':
            if k == racha + 1 or (not dentro and azar.random() < suerte): b.execute('INSERT INTO registro VALUES (?,?,?)', (i, f(k), 100))
        elif k == 0:
            # Hoy va a medias.
            valor = {1: 100, 2: 100, 3: 100, 4: 0, 5: 500, 6: 750}[i]
            if valor: b.execute('INSERT INTO registro VALUES (?,?,?)', (i, f(0), valor))
        elif k == racha + 1: continue
        elif dentro or azar.random() < suerte:
            valor = meta if not unidad else meta + azar.choice([0, 0, paso, 2 * paso])
            if unidad and not dentro and azar.random() < .4: valor = meta // 2 // paso * paso
            b.execute('INSERT INTO registro VALUES (?,?,?)', (i, f(k), valor))
b.execute("INSERT INTO pausa (desde, hasta, motivo) VALUES (?, ?, 'viaje')", (f(205), f(196)))
b.execute('INSERT INTO tarjeta (nombre, color, unidad, paso, orden) VALUES (?, ?, ?, 100, 20)', (t('Café', 'Coffee'), 'coral', t('tazas', 'cups')))
notas = t(['Paseo por el puerto al salir.', 'Mucho lío, pero salió.', 'Tarde de sofá y lluvia.', 'Comida larga con los de siempre.'], ['A walk by the harbour after work.', 'Hectic, but it worked out.', 'An afternoon of sofa and rain.', 'A long lunch with the usual crowd.'])
for k in range(0, 331):
    if k: b.execute('INSERT INTO apunte VALUES (1, ?, ?)', (f(k), azar.choice([100, 200, 200, 300])))
    base = 4 if (hoy - d.timedelta(k)).weekday() > 3 else 3
    b.execute('INSERT INTO animo VALUES (?, ?, ?, ?)', (f(k), min(5, max(1, base + azar.choice([-1, 0, 0, 1, 1]))), azar.randint(2, 5), azar.choice(notas) if k % 4 == 0 else ''))
for texto in t(['Pedir cita para la bici', 'Regar las plantas del balcón', 'Buscar marco para el cartel'], ['Book the bike in for a service', 'Water the plants on the balcony', 'Find a frame for the poster']):
    b.execute('INSERT INTO pendiente (texto, hecho) VALUES (?, NULL)', (texto,))

lunes = hoy.weekday()
EVENTOS = [  # días desde el lunes de esta semana, título, clase, hora, minutos
    (0, t('Reunión de equipo', 'Team meeting'), 'evento', '10:00', 60), (0, t('Clase de italiano', 'Italian class'), 'evento', '18:30', 90),
    (1, t('Dentista', 'Dentist'), 'cita', '16:30', 45), (2, t('Comida con Lucía', 'Lunch with Lucía'), 'evento', '14:00', 90), (2, t('Clase de italiano', 'Italian class'), 'evento', '18:30', 90),
    (3, t('Presentar el proyecto', 'Project presentation'), 'evento', '12:00', 60), (3, t('Cine de verano', 'Outdoor cinema'), 'evento', '21:30', 120),
    (4, t('Entregar la memoria', 'Hand in the report'), 'entrega', None, None), (4, t('Cena en el Pedregalejo', 'Dinner by the beach'), 'evento', '21:00', 120),
    (5, t('Ruta por los Montes', 'Hike in the hills'), 'evento', '09:00', 240), (6, t('Comida familiar', 'Family lunch'), 'evento', '14:30', 150),
    (8, t('Revisión del coche', 'Car service'), 'cita', '09:30', 60), (10, t('Examen de italiano', 'Italian exam'), 'examen', '10:00', 120), (12, t('Concierto', 'Concert'), 'evento', '20:30', 150),
    (15, t('Entrega del curso', 'Coursework due'), 'entrega', None, None), (17, t('Cumpleaños de Bruno', 'Bruno’s birthday'), 'evento', None, None),
    (-3, t('Mercadillo', 'Flea market'), 'evento', '11:00', 90), (-5, t('Peluquería', 'Haircut'), 'cita', '17:00', 45), (-9, t('Partido', 'Football match'), 'evento', '19:00', 120), (-11, t('Clase de italiano', 'Italian class'), 'evento', '18:30', 90),
]
for dia, titulo, clase, hora, minutos in EVENTOS:
    b.execute('INSERT INTO evento (titulo, clase, fecha, hora, minutos) VALUES (?,?,?,?,?)', (titulo, clase, f(lunes - dia), hora, minutos))
b.execute('INSERT INTO vacaciones (nombre, desde, hasta) VALUES (?,?,?)', (t('Cabo de Gata', 'Cabo de Gata'), f(lunes - 18), f(lunes - 24)))

for c in [(t('Comida', 'Food'), 'menta'), (t('Casa', 'Home'), 'arena'), (t('Transporte', 'Transport'), 'cielo'), (t('Ocio', 'Going out'), 'rosa'), (t('Cursos', 'Courses'), 'ambar'), (t('Sueldo', 'Salary'), 'lima')]:
    b.execute('INSERT INTO categoria (nombre, color) VALUES (?, ?)', c)
def apuntar(hace, concepto, centimos, c): b.execute('INSERT INTO movimiento (fecha, concepto, centimos, categoria_id) VALUES (?,?,?,?)', (f(hace), concepto, centimos, c))
COMPRAS = [(t('Mercado', 'Market'), 2400, 1), (t('Compra de la semana', 'Weekly shop'), 4300, 1), (t('Gasolina', 'Petrol'), 3500, 3), (t('Cine', 'Cinema'), 850, 4), (t('Cena fuera', 'Dinner out'), 2700, 4), (t('Bonobús', 'Bus pass'), 1220, 3), (t('Libro de italiano', 'Italian book'), 1650, 5)]
for k in range(330, -1, -1):
    dia = (hoy - d.timedelta(k)).day
    if dia == 1:
        apuntar(k, t('Alquiler', 'Rent'), -52000, 2)
        apuntar(k, t('Nómina', 'Salary'), 148000, 6)
    if dia == 5: apuntar(k, t('Luz e internet', 'Electricity and internet'), -6890, 2)
    if azar.random() < .55:
        concepto, base, c = azar.choice(COMPRAS)
        apuntar(k, concepto, -round(base * azar.uniform(.7, 1.3)), c)
b.execute('INSERT INTO limite VALUES (?, 110000)', (f(330)[:8] + '01',))

OBJETIVOS = [
    (t('Correr una media maratón', 'Run a half marathon'), 'coral', 4, t(['Correr 5 km', 'Correr 8 km', 'Zapatillas nuevas', 'Correr 12 km', 'Correr 16 km', 'Apuntarme a la carrera', 'La media'], ['Run 5 km', 'Run 8 km', 'New running shoes', 'Run 12 km', 'Run 16 km', 'Sign up for the race', 'The half marathon'])),
    (t('Aprobar el B1 de italiano', 'Pass my B1 Italian exam'), 'menta', 2, t(['Terminar el libro', 'Hacer un simulacro', 'Repasar el subjuntivo', 'El examen'], ['Finish the book', 'Do a mock exam', 'Go over the subjunctive', 'The exam'])),
    (t('Arreglar el balcón', 'Do up the balcony'), 'lima', 1, t(['Quitar lo que sobra', 'Pintar la barandilla', 'Plantar buganvilla'], ['Clear it out', 'Paint the railing', 'Plant bougainvillea'])),
]
for i, (nombre, color, hechos, pasos) in enumerate(OBJETIVOS, 1):
    b.execute('INSERT INTO objetivo (id, nombre, color, orden) VALUES (?,?,?,?)', (i, nombre, color, i))
    for k, texto in enumerate(pasos):
        b.execute('INSERT INTO paso (objetivo_id, texto, hecho, orden) VALUES (?,?,?,?)', (i, texto, f(90 - 21 * k) if k < hechos else None, k))

def lista(nombre, icono, color, estados, campos, propio, elementos, vista='fichas'):
    l = b.execute('INSERT INTO lista (nombre, icono, color, orden, creada, estado_pendiente, estado_curso, estado_hecho, vista) SELECT ?, ?, ?, count(*) + 1, ?, ?, ?, ?, ? FROM lista', (nombre, icono, color, f(300), *estados, vista)).lastrowid
    b.executemany('INSERT INTO lista_campo VALUES (?, ?)', [(l, c) for c in campos])
    campo = propio and b.execute('INSERT INTO campo (lista_id, nombre, tipo, opciones, orden) VALUES (?, ?, ?, ?, 1)', (l, *propio)).lastrowid
    for i, (texto, apuntado, estado, hecho, nota, mas) in enumerate(elementos, 1):
        datos = {'lista_id': l, 'nombre': texto, 'orden': i, 'apuntado': f(apuntado), 'estado': estado, 'hecho': None if hecho is None else f(hecho), 'nota': nota, **{k: v for k, v in mas.items() if k != 'propio'}}
        e = b.execute(f"INSERT INTO elemento ({', '.join(datos)}) VALUES ({', '.join('?' * len(datos))})", list(datos.values())).lastrowid
        if 'propio' in mas: b.execute('INSERT INTO valor VALUES (?, ?, ?)', (e, campo, mas['propio']))
CAMPOS = ['estado', 'nota', 'hecho', 'favorito', 'comentario', 'etiquetas']
cine, casa = t('En el cine', 'At the cinema'), t('En casa', 'At home')
lista(t('Películas', 'Films'), 'cine', 'coral', t(('Quiero verla', '', 'Vista'), ('Want to watch', '', 'Watched')), CAMPOS, (t('Dónde la vi', 'Where I saw it'), 'opciones', f'{cine}\n{casa}'), [
    (t('El viaje de Chihiro', 'Spirited Away'), 260, 'hecho', 9, 100, dict(favorito=1, etiquetas=t('animación', 'animation'), propio=cine, comentario=t('En pantalla grande, por fin. La escena del tren.', 'On the big screen at last. That train scene.'))),
    ('Perfect Days', 80, 'hecho', 23, 90, dict(etiquetas=t('drama', 'drama'), propio=casa, comentario=t('Salí con ganas de comprar una planta.', 'Made me want to buy a plant.'))),
    ('Paddington 2', 120, 'hecho', 41, 95, dict(favorito=1, etiquetas=t('comedia', 'comedy'), propio=casa, comentario=t('Mermelada para todos.', 'Marmalade for everyone.'))),
    (t('Ladrón de bicicletas', 'Bicycle Thieves'), 60, 'pendiente', None, None, dict(etiquetas=t('clásico\nitaliano', 'classic\nitalian'))),
    ('Robot Dreams', 34, 'pendiente', None, None, dict(etiquetas=t('animación', 'animation'))), ('Cinema Paradiso', 12, 'pendiente', None, None, dict(favorito=1, etiquetas=t('clásico\nitaliano', 'classic\nitalian')))])
lista(t('Libros', 'Books'), 'libro', 'ambar', t(('Quiero leerlo', 'Leyéndolo', 'Leído'), ('Want to read', 'Reading', 'Read')), CAMPOS, (t('Autor', 'Author'), 'texto', ''), [
    (t('Léxico familiar', 'Family Lexicon'), 50, 'curso', None, None, dict(propio='Natalia Ginzburg')), ('Nada', 200, 'hecho', 60, 95, dict(favorito=1, propio='Carmen Laforet')), (t('Las ciudades invisibles', 'Invisible Cities'), 20, 'pendiente', None, None, dict(propio='Italo Calvino'))])
lista(t('Sitios para comer', 'Places to eat'), 'cubiertos', 'lima', t(('Quiero ir', '', 'He ido'), ('Want to go', '', 'Been')), CAMPOS + ['ubicacion', 'precio'], None, [
    (t('El chiringuito de los espetos', 'The sardine place on the beach'), 90, 'hecho', 30, 90, dict(favorito=1, ubicacion='Pedregalejo, Málaga', precio=1600)), (t('La trattoria nueva', 'The new trattoria'), 14, 'pendiente', None, None, dict(ubicacion='Soho, Málaga'))])
lista(t('Ideas de regalo', 'Gift ideas'), 'regalo', 'rosa', t(('Idea', 'Comprado', 'Regalado'), ('Idea', 'Bought', 'Given')), ['estado', 'comentario', 'precio'], None, [
    (t('Taza de cerámica azul', 'Blue ceramic mug'), 22, 'curso', None, None, dict(precio=1800)), (t('Entradas para el concierto', 'Concert tickets'), 10, 'pendiente', None, None, dict(precio=4500))])

for clave, valor in {'idioma': idioma, 'bienvenida': 'si', 'cumpleanos': '09-04', 'cumpleanos.preguntado': 'si', 'tour': 'si'}.items():
    b.execute('INSERT INTO ajuste VALUES (?, ?)', (clave, valor))
# El tiempo de ese día, pedido hace un momento: aquí no hay red.
minuto = d.datetime.combine(hoy, d.time.fromisoformat(sys.argv[4] if len(sys.argv) > 4 and ':' in sys.argv[4] else '20:45'))
b.execute("INSERT INTO ajuste VALUES ('tiempo.parte', ?)", (f'{int(minuto.timestamp() * 1000)}|1|{hoy.isoformat()}|15.2|22.4|16.1|23.3|16.8|9',))
# El álbum, a medias.
rareza = (raiz / 'src/trofeos/rareza.ts').read_text(encoding='utf-8').split('CLASIFICACION')[1]
clases = {r: re.findall(r"'([\w.-]+)'", re.search(rf'  {r}: \[(.*?)\]', rareza, re.S)[1]) for r in ('bronce', 'plata', 'oro', 'diamante', 'rubi')}
for i, cual in enumerate(clases['bronce'] + clases['plata'][:9] + clases['oro'][:6] + clases['diamante'][:3] + clases['rubi'][:1] + ['dragon.despejado', 'dragon.nuboso']):
    veces = max(1, 60 - i * 2)
    primera = f'{f(320 - i * 7)}T{9 + i % 12:02}:{i * 13 % 60:02}'
    b.execute('INSERT OR IGNORE INTO ajuste VALUES (?, ?)', (f'sorpresa.{cual}', f"{veces}|{primera}|{f(i % 20 + 1) + 'T18:30' if veces > 1 else primera}"))
if '--google' in sys.argv:
    # Como si se hubieran descargado hace un momento: aquí no hay llavero ni servidor.
    (carpeta / 'google').mkdir(exist_ok=True)
    for n, (nombre, color, eventos) in enumerate([(t('Trabajo', 'Work'), 'azul', [(1, '09:30', 60, t('Revisión con diseño', 'Design review')), (3, '09:30', 45, t('Uno a uno', 'One-to-one')), (4, '13:00', 60, t('Comida de equipo', 'Team lunch'))]), (t('Piso', 'Flat'), 'ambar', [(2, '20:00', 60, t('Reunión de vecinos', 'Residents’ meeting')), (5, None, 0, t('Viene el fontanero', 'Plumber’s coming'))])], 1):
        clave = f'{n:032x}'
        b.execute('INSERT INTO calendario_google (clave, nombre, color) VALUES (?, ?, ?)', (clave, nombre, color))
        l = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Lumbre//Capturas//ES']
        for i, (dia, hora, minutos, titulo) in enumerate(eventos):
            fecha = f(lunes - dia).replace('-', '')
            cuando = [f"DTSTART;TZID=Europe/Madrid:{fecha}T{hora.replace(':', '')}00", f'DURATION:PT{minutos}M'] if hora else [f'DTSTART;VALUE=DATE:{fecha}']
            l += ['BEGIN:VEVENT', f'UID:{n}-{i}@example.com', f'DTSTAMP:{fecha}T000000Z', *cuando, f'SUMMARY:{titulo}', 'END:VEVENT']
        (carpeta / 'google' / f'{clave}.ics').write_text('\r\n'.join([*l, 'END:VCALENDAR', '']), encoding='utf-8')
b.commit()
