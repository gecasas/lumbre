"""Deja las capturas listas para el README: preparar.py carpeta-de-hacer.mjs docs/imagenes. Necesita Pillow. Los GIF los hace ffmpeg."""
import pathlib
import sys

from PIL import Image

de, a = map(pathlib.Path, sys.argv[1:3])
abrir = lambda n: Image.open(de / f'{n}.png').convert('RGB')
def guardar(i, n):
    i.quantize(256, dither=0).save(a / f'{n}.png', optimize=True)
    print(n, i.size, (a / f'{n}.png').stat().st_size // 1024, 'KB')
def ampliar(i, z): return i.resize((i.width * z, i.height * z), Image.Resampling.NEAREST)
def juntar(filas, hueco, fondo):
    ancho = max(sum(i.width for i in f) + hueco * (len(f) - 1) for f in filas)
    m = Image.new('RGB', (ancho, sum(f[0].height for f in filas) + hueco * (len(filas) - 1)), fondo)
    y = 0
    for f in filas:
        x = 0
        for i in f:
            m.paste(i, (x, y))
            x += i.width + hueco
        y += f[0].height + hueco
    return m

paisaje = lambda n, i: Image.open(de / f'c-{n}/{i:04d}.png').convert('RGB')
FONDO = (13, 17, 23)
RECORTES = {'rueda': (0, 165, 2530, 1420), 'mapa': (0, 0, 2560, 1160)}
guardar(ampliar(paisaje('ocaso', 20), 4), 'paisaje')
guardar(ampliar(juntar([[paisaje('primavera', 25), paisaje('feria', 25)], [paisaje('otono', 25), paisaje('navidad2', 20)]], 4, FONDO), 2), 'estaciones')
for i in ('en', 'es'):
    for n in ('hoy', 'habitos', 'semana', 'mapa', 'peliculas', 'dinero', 'rueda', 'album'):
        guardar(abrir(f'{i}-{n}').crop(RECORTES.get(n, (0, 0, 2560, 1640))), f'{i}/{n}')
    niveles = abrir(f'{i}-niveles')
    guardar(niveles.crop((0, 1330, 1760, 1600)), f'{i}/fuegos')
    # Con cuatro paletas a la vez no bastan 256 colores.
    estilos = juntar([[abrir(f'{i}-limpio'), abrir(f'{i}-editorial')], [abrir(f'{i}-tactil'), abrir(f'{i}-gazpacho')]], 32, FONDO).resize((1920, 1230), Image.Resampling.LANCZOS)
    estilos.save(a / i / 'estilos.webp', quality=88, method=6)
    print(f'{i}/estilos', estilos.size, (a / i / 'estilos.webp').stat().st_size // 1024, 'KB')
