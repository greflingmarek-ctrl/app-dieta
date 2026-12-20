# Mi dieta

App para el móvil con tu plan de dieta (`plan.json`). Funciona sin conexión, se instala en iPhone y Android y guarda tus datos solo en el móvil.

**Dirección:** <https://greflingmarek-ctrl.github.io/app-dieta/>. Está publicada con GitHub Pages desde la rama `main`: cada subida a `main` se publica sola en uno o dos minutos.

## Pantallas

- **Hoy**: las comidas del día con ingredientes, gramos, kcal y macros, una casilla «Hecha» en cada una y barras de kcal y proteína consumidas frente al objetivo. Puedes elegir la comida fuera (F1–F5) y cambiar cualquier comida por otra del mismo tipo. Con ‹ › pasas de día.
- **Semana**: los 7 días de cada semana del plan. Toca un día para abrirlo, o una comida para cambiarla o para mover la libre del fin de semana.
- **Compra**: suma los ingredientes de lo planificado en la semana y los agrupa por sección del súper, con casillas. Puedes compartir lo que falta. Para poner un ingrediente en otra sección, añádele en `plan.json` `"seccion": "Panadería"`.
- **Progreso**: apunta tu peso cada mañana. La gráfica muestra la media de 7 días y el peso de cada día.
- **Más**: catálogo de opciones, reglas del plan, copia de seguridad, cambiar de plan e instrucciones para instalar.

## Publicarla (gratis)

Para instalarla y que funcione sin conexión, el móvil tiene que abrirla desde una web con **HTTPS**. Abrir `index.html` desde los archivos del móvil no sirve. No necesitas servidor propio ni base de datos: basta con alojar los archivos.

**Opción A · Netlify Drop (la más rápida)**
1. Entra en <https://app.netlify.com/drop>.
2. Arrastra la carpeta `app-dieta` entera.
3. Te da una dirección `https://….netlify.app`. Ábrela en el móvil.

**Opción B · GitHub Pages**
1. Crea un repositorio y sube el contenido de la carpeta.
2. Ve a *Settings → Pages* y elige la rama `main` y la carpeta `/ (root)`.
3. Al cabo de un minuto estará en `https://TU-USUARIO.github.io/NOMBRE-REPO/`.

> Con GitHub Pages el repositorio es público salvo que tengas un plan de pago, así que cualquiera podría ver `plan.json`. Tus datos personales (marcas, pesos) nunca salen del móvil.

## Instalarla

- **iPhone**: abre la dirección en **Safari** → botón **Compartir** → **Añadir a pantalla de inicio**.
- **Android**: abre la dirección en **Chrome** → **Instalar app**, o menú ⋮ → **Instalar aplicación**.

La primera vez hay que abrirla con conexión. Desde entonces funciona sin ella.

## Tus datos

- Se guardan en el propio móvil (`localStorage`). No se envían a ningún sitio.
- En **Más → Copia de seguridad y datos** puedes guardar una copia en `.json` y recuperarla en otro móvil.
- En iPhone instálala en la pantalla de inicio: si la usas solo desde Safari, el sistema puede borrar los datos de webs que no visitas en semanas.
- La app te avisa si llevas más de 14 días sin hacer una copia.

## Cambiar el plan

- **Desde la app**: *Más → Datos → Cargar otro plan.json*. Se guarda en el móvil y lo que tenías marcado se mantiene.
- **En la web publicada**: sustituye `plan.json`, sube la versión en `sw.js` (`const VERSION = 'v2'`) y vuelve a publicar. La app mostrará «Hay una versión nueva» con un botón para actualizarse.

**Cada vez que cambies cualquier archivo, sube `VERSION` en `sw.js`.** Si no lo haces, los móviles seguirán usando la versión guardada.

## Probarla en el ordenador

Hace falta un servidor local, porque los navegadores no cargan los módulos de JavaScript ni el service worker desde `file://`. Por ejemplo, con Python:

```powershell
python -m http.server 8000
```

Después abre <http://localhost:8000>.

## Estructura

```
index.html             página única
manifest.webmanifest   datos para instalarla
sw.js                  funcionamiento sin conexión
plan.json              tu plan (la app nunca lo modifica)
css/styles.css         estilos
js/app.js              arranque y navegación
js/plan.js             cálculos del plan
js/storage.js          datos guardados en el móvil
js/fechas.js, js/ui.js, js/acciones.js
js/views/*.js          una pantalla por archivo
icons/                 iconos de la app
```

Sin dependencias externas: solo HTML, CSS y JavaScript.
