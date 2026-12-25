# chrsx3.com

Sitio personal y portafolio de Christian Alcántara.

Astro con salida estática: la portada más una ficha por proyecto en
`/trabajo/<slug>`, en español (raíz) e inglés (`/en/`). Desplegado en servidor
propio con Coolify, detrás de nginx.

La portada es una prueba de los proyectos, no una lista: la isla y las mascotas
salen de los modelos de Pet Float, la barra de arriba funciona como la pill de
Atic, la isla de Vlad guarda lo que se copia, el tema cambia con una trama de
Halftone Studio y los botones usan los resortes de gpui-m3. Cada proyecto es una
«sala» con su propio color. Tiene tema claro y oscuro: sigue al sistema, y el
botón de la pill lo fija.

## Desarrollo

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # genera dist/
npm run preview
```

El build consulta la API de GitHub para resolver el último release de Atic (ver
abajo). Sin red, compila igual con los valores de respaldo.

## Contenido

El contenido en español vive en `src/data/site.ts`, y su traducción al inglés en
`src/data/site.en.ts` (por `slug`, solo los textos). Para sumar un proyecto,
agrega una entrada a `work` y su traducción; no hay que tocar plantillas ni crear
páginas: las dos fichas se generan solas desde el `slug`. Si falta la traducción, la versión en inglés muestra el español.

Los textos de interfaz (botones, títulos de sección, etiquetas) están en
`src/i18n/ui.ts`, uno por idioma.

Campos obligatorios: `slug`, `name`, `tag`, `host`, `url`, `line` y `shot`, la
captura. Si es de un sitio completo, la ficha la deja recorrer dentro de su marco.

Un proyecto nuevo tiene ficha de inmediato, pero en la portada solo aparece si
tiene `client: true`. Para darle una sala propia: un componente en
`src/components/salas/`, su color en `global.css` (`[data-sala='…']`), su entrada
en `src/data/salas.ts` y su línea en `Home.astro`.

Campos opcionales, todos a mano; la ficha solo muestra los que estén escritos,
así que nada se inventa por omisión:

- `detail`, `year`, `role`, `stack`, `hostLabel` (rótulo del host; si falta,
  «Sitio»), `cta` (texto del botón al proyecto; si falta, «Abrir {host}»),
  `shotNote` (pie de la captura), `gallery`.
- `shotEn` y `gallery[].en`: la misma captura con la app en inglés.
- `story`: la historia del proyecto (`{ title, body }[]`), en su ficha.
- `features`: lista de funciones, en la sección «Qué hace» de la ficha.
- `highlights`: puntos concretos, si el proyecto no tiene `features`.
- `downloads`: botones de descarga (`{ label, url }[]`). Van antes del botón
  `cta`, que pasa a ser secundario.

## Estructura

```
src/
  assets/                     capturas, fuentes e imágenes fijas de la isla
  data/site.ts                contenido en español: contacto, proyectos y herramientas de Atic
  data/site.en.ts             su traducción al inglés y getSite(lang)
  data/salas.ts               las salas en orden: de aquí sale el lanzador
  i18n/ui.ts                  textos de interfaz por idioma y rutas (pathFor)
  layouts/Base.astro          head, pill con su lanzador y pie
  components/Home.astro       la portada: arma las salas
  components/salas/           una sala por archivo
  components/Case.astro       la ficha de un proyecto, en cualquier idioma
  scripts/                    lo que se mueve; cada archivo dice de qué se encarga
  pages/                      solo eligen el idioma: / y /trabajo/<slug>/ (es),
                              /en/ y /en/trabajo/<slug>/ (en)
  styles/global.css           colores de cada sala, tipografía, botones y mascota
public/isla/                  la isla y las mascotas, ya empaquetadas
scripts/isla/                 cómo se empaquetan desde el repositorio de Pet Float
```

## La isla

`public/isla/` se genera; no se edita a mano. Los modelos vienen de la app:
`scripts/isla/VolcarIsla.kt` los vuelca desde el código de Pet Float, y
`isla.mjs` y `mascotas.mjs` los dejan en el formato que lee la web. El dibujo
está en `src/scripts/isla.ts` (WebGL2) y las mascotas de la página, en
`voxel.ts` (canvas 2D). Si no hay WebGL2 o JavaScript, queda una imagen fija.

La estación parte en la que hay en Santiago.

## Decisiones que no se ven

- **Cero peticiones a terceros.** Ni fuentes, ni analítica, ni APIs desde el
  navegador. Todo sale del mismo dominio. Lo que se copia en la página queda en
  la memoria de la pestaña.
- **Fuentes propias.** Google Sans Flex, recortada en dos archivos: titulares y
  texto. La licencia (OFL) está junto a ellas.
- **Color.** Cada `[data-sala]` define fondo, tinta, texto suave y acento, de día
  y de noche. El texto pasa 4.5:1, y el grande, 3:1.
- **Resortes.** `--rapido`, `--normal` y `--lento` son las curvas de gpui-m3
  escritas como `linear()`; en JS, las resuelve `resorte.ts`.
- **Demostraciones.** El cursor entre equipos, la isla de Android y las tarjetas
  de la isla de Vlad son de muestra, y la página lo dice.
- **Celular de Android.** Está dibujado a escala de las capturas de Play Store:
  en `Android.astro`, `1 * var(--u)` es 1 dp de un teléfono de 360 dp.
- **Vidrio de Vlad.** `vidrio-gl.ts` lo dibuja en WebGL2, sin dependencias. La
  técnica es la de liquidglass.onemorethink.dev; los colores y las muestras, los
  del sitio de Vlad. Deja de dibujar cuando nadie lo toca y baja la resolución si
  el equipo no alcanza. Sin WebGL2 o sin JS queda un vidrio de CSS.
- **Sin formulario de contacto.** El correo abre con el asunto ya escrito. No hay
  nada que guardar ni que validar.
- **Versión de Atic en el build.** `site.ts` consulta el último release de
  GitHub al compilar: tag y enlaces directos de Windows y macOS. Si la API no
  responde, usa el respaldo escrito ahí. El navegador nunca llama a GitHub.
- **Idiomas.** Español en la raíz para no romper los enlaces ya compartidos;
  inglés bajo `/en/`. Cada página declara su par con `hreflang` y el sitemap
  también.
- **Tema.** Un script en línea del `<head>` pone `data-theme` antes de pintar
  (lo guardado en `localStorage` o, si no hay, el del sistema), así no hay
  destello. Lo que se dibuja en canvas se repinta con el evento `themechange`.
- **Sin enrutador de cliente.** Cada página es una carga normal, así los scripts
  corren una vez y no hay que limpiar listeners entre vistas.
- **`prefers-reduced-motion`** deja la isla quieta, la mascota sentada y sin
  demostraciones automáticas, y quita la onda del cambio de tema.

## Herramientas de Atic

Las pestañas de la pill de Atic en la portada salen de `aticTools` en
`src/data/site.ts`, con su captura (`shot`) o su video (`public/video/`). No uses
capturas de la versión anterior en Tauri.
