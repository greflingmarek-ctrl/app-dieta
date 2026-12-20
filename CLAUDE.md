# App de dieta — reglas del proyecto

PWA para el móvil que muestra la dieta definida en `plan.json`.

## Reglas

- **Todo en español**: textos de la interfaz, mensajes, fechas (`es-ES`), README y comentarios del código.
- **Móvil primero**: diseña para pantallas de 360–430 px de ancho y adapta hacia arriba con `min-width`. Hay que poder usarla con una mano: la navegación va abajo y las zonas táctiles miden al menos 48×48 px. Respeta las zonas seguras del iPhone (`env(safe-area-inset-*)`).
- **Letra grande**: texto base de 18 px como mínimo, nada por debajo de 16 px, buen contraste (WCAG AA) y unidades `rem` para que respete el tamaño de letra del sistema. No bloquees el zoom.
- **Sin dependencias externas**: solo HTML, CSS y JavaScript nativos. Nada de frameworks, librerías, CDN, fuentes web, analítica ni paso de compilación o `npm`. Todos los recursos se sirven desde el propio proyecto.

## Versiones

- Haz un commit con git después de cada paso que funcione, con un mensaje en español.
- Git está en `C:\Program Files\Git\cmd\git.exe`, por si no aparece en el PATH de la sesión.

## Restricciones técnicas

- Sin servidor ni base de datos: es un sitio estático que se publica en un alojamiento con HTTPS.
- Debe ser una PWA instalable en iPhone (Safari) y Android (Chrome), con `manifest.webmanifest`, iconos PNG y `apple-touch-icon`.
- Funciona sin conexión: `sw.js`, en la raíz, guarda en caché todos los archivos, `plan.json` incluido. Cuando cambie algún archivo, sube la versión de la caché.
- Los datos del usuario se guardan solo en el móvil (`localStorage`), con exportación e importación de una copia de seguridad en JSON.
- `plan.json` es la fuente de datos: no lo modifiques desde el código. Los cambios del usuario se guardan aparte, por fecha.
