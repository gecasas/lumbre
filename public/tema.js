// Antes de pintar nada: si no, con unos colores claros la ventana empezaría oscura. Lo escribe `src/tema/aplicar.ts`.
try {
  var tema = (localStorage.getItem('lumbre.tema') || '').split('|')
  if (/^[a-z]+$/.test(tema[0]) && /^[a-z]+$/.test(tema[1]) && /^#[0-9a-f]{6}$/.test(tema[2])) {
    document.documentElement.dataset.colores = tema[0]
    document.documentElement.dataset.estilo = tema[1]
    document.documentElement.style.background = tema[2]
  }
} catch (e) {}
