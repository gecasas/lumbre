# Progreso

**Fase actual:** 1, cimientos y prueba de fluidez. En la parada intermedia: falta el visto bueno a la composición y la paleta.

## Hecho

- Base del proyecto: Tauri 2, React, TypeScript estricto y Vite, con `npm run check` y hook pre-commit.
- Menú lateral con engranaje y seis secciones navegables.
- Motor del paisaje a unos 12 fps, con la escena como módulo intercambiable.
- Sol, luna y fase lunar calculados en local, con tests.
- Málaga: composición básica y paleta para noche, alba, día, atardecer, crepúsculo y lluvia.
- Panel de desarrollo: hora, fecha y lluvia.

## Pendiente en la fase 1

- Visto bueno a la composición y la paleta.
- Detalle de Málaga y revisión de capturas de los cinco momentos.
- Medir arranque, fps y CPU en producción, en Tauri y en el Chrome de pruebas de Playwright.
- Comprobar que el paisaje se detiene con la ventana oculta o minimizada en Wayland.

## Decisiones

| Decisión | Motivo |
|---|---|
| Seguir con Tauri si cumple los objetivos, aunque Chrome vaya algo mejor | Una web sola no garantiza el llavero, las copias en disco ni la conservación de los datos |
| Medir con el Chrome de pruebas de Playwright, con ventana visible | Google Chrome no está instalado; solo se instalará si Tauri no cumple |
| Sin temperatura hasta la fase 5 ni flechas de día hasta la 2 | No enseñar datos falsos ni botones que no hacen nada |
| La luna cruza de la puesta al amanecer, con su fase real | La real a menudo no está en el cielo de noche |
| El sol va de derecha a izquierda | La vista es desde el mar, mirando al norte: el este queda a la derecha |
| La ciudad se dibuja con índices de color y se colorea según la luz | Un solo dibujo sirve para todas las horas y la paleta es común |
| Cifras propias para la hora | En Pixelify Sans el 2 y el 5 casi no se distinguen |
| TypeScript 6.0 y no 7 | `typescript-eslint` 8.77 todavía no admite la 7 |
| El panel de desarrollo no entra en el paquete final | Solo existe en desarrollo y en la compilación `medir` |
