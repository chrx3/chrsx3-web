/* `shot` es la captura completa del proyecto: la ficha la muestra sin recortar. */
import atic from '../assets/shots/atic-code.png'
import cuantosale from '../assets/shots/cuantosale.jpg'
import halftone from '../assets/shots/halftone.jpg'
import halftone3d from '../assets/shots/halftone-3d.jpg'
import hminova from '../assets/shots/hminova.jpg'
import katemi from '../assets/shots/katemi.jpg'
import pedi from '../assets/shots/pedi.jpg'
import petfloat from '../assets/shots/petfloat.jpg'
import islaDia from '../assets/isla/dia.webp'
import islaNoche from '../assets/isla/noche.webp'

/* Capturas de la pill actual (GPUI). Las de la versión anterior en Tauri
   (tira, pizarra, marca) ya no se usan: no muestran la app que se descarga. */
import aticReuniones from '../assets/shots/atic/reuniones.png'
import aticAjustes from '../assets/shots/atic/ajustes.png'
import aticCelular from '../assets/shots/atic/celular.png'
import aticTextos from '../assets/shots/atic/textos.png'
import aticPizarra from '../assets/shots/atic/pizarra.png'
import aticSistema from '../assets/shots/atic/sistema.png'
import aticApps from '../assets/shots/atic/apps.png'

import androidMusica from '../assets/shots/android/01-musica-con-letra.jpg'
import androidBoleta from '../assets/shots/android/02-boleta-impresa.jpg'
import androidAudifonos from '../assets/shots/android/03-audifonos.jpg'
import androidHablarle from '../assets/shots/android/05-hablarle.jpg'
import androidFortuna from '../assets/shots/android/06-fortuna.jpg'
import androidEstilo from '../assets/shots/android/10-temas-y-estilo.jpg'
import androidAtajos from '../assets/shots/android/04-atajos.jpg'
import androidReunion from '../assets/shots/android/07-resumen-de-reunion.jpg'
import androidPermiso from '../assets/shots/android/08-permiso-de-agente.jpg'
import androidPanel from '../assets/shots/android/09-panel-tactil-pc.jpg'

import m3Buttons from '../assets/shots/m3/buttons-dark.jpg'
import m3Shapes from '../assets/shots/m3/shapes-dark.jpg'
import m3Selection from '../assets/shots/m3/selection-light.jpg'
import m3Progress from '../assets/shots/m3/progress-dark.jpg'

import vlad from '../assets/vlad/open-es.webp'
import vladEn from '../assets/vlad/open-en.webp'
import vladFlotando from '../assets/vlad/float-es.webp'
import vladFlotandoEn from '../assets/vlad/float-en.webp'
import vladVista from '../assets/vlad/peek-es.webp'
import vladVistaEn from '../assets/vlad/peek-en.webp'
import vladBuscador from '../assets/vlad/find-es.webp'
import vladBuscadorEn from '../assets/vlad/find-en.webp'
import vladConvertir from '../assets/vlad/convert-es.webp'
import vladConvertirEn from '../assets/vlad/convert-en.webp'
import vladLanzador from '../assets/vlad/launch-es.webp'
import vladLanzadorEn from '../assets/vlad/launch-en.webp'

/* Atic se publica en GitHub Releases, así que la ficha no escribe la versión ni
   los enlaces a mano: los resuelve de los últimos releases en cada build. No
   todos los releases traen los dos instaladores (a veces se publica solo el de
   macOS), así que cada botón apunta al release más nuevo que sí tenga el suyo y,
   si no es el último, lo dice. Si la API no responde, cae a estos valores de
   respaldo, que conviene refrescar de vez en cuando. */
const releasesPage = 'https://github.com/chrx3/atic/releases/latest'
const aticFallback = {
  tag: 'v0.10.3',
  windows: releasesPage,
  windowsTag: undefined as string | undefined,
  mac: releasesPage,
}

async function aticRelease() {
  try {
    const res = await fetch('https://api.github.com/repos/chrx3/atic/releases?per_page=15', {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'chrsx3-web' },
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) return aticFallback
    const releases = (await res.json()) as {
      tag_name?: string
      draft?: boolean
      prerelease?: boolean
      assets?: { name: string; browser_download_url: string }[]
    }[]
    const published = releases.filter((r) => !r.draft && !r.prerelease)
    const find = (re: RegExp) => {
      for (const rel of published) {
        const asset = rel.assets?.find((a) => re.test(a.name))
        if (asset) return { url: asset.browser_download_url, tag: rel.tag_name }
      }
    }
    const windows = find(/x64-setup\.exe$/i)
    const mac = find(/universal\.dmg$/i) ?? find(/\.dmg$/i)
    return {
      tag: published[0]?.tag_name ?? aticFallback.tag,
      windows: windows?.url ?? releasesPage,
      windowsTag: windows?.tag,
      mac: mac?.url ?? releasesPage,
    }
  } catch {
    return aticFallback
  }
}

const latestAtic = await aticRelease()

export const meta = {
  name: 'Christian Alcántara',
  alias: 'Chrsx3',
  city: 'Santiago de Chile',
  email: 'chris.alc.13@gmail.com',
  linkedin: 'https://www.linkedin.com/in/christian-alcántara-234888213/',
  github: 'https://github.com/chrx3',
  description:
    'Ingeniero de software en Santiago de Chile. Hago con Claude, Codex y Cursor las herramientas que uso todos los días, como Atic, y sitios que mantengo en producción.',
}

/**
 * Solo proyectos autorizados o propios.
 * Los textos salen de la propia copia de cada sitio, no de inferencias.
 * El orden es el de las fichas («Siguiente») y el del índice del pie.
 */
export const work = [
  {
    slug: 'atic',
    name: 'Atic',
    tag: 'Open source',
    host: 'github.com/chrx3/atic',
    hostLabel: 'Repo',
    url: 'https://github.com/chrx3/atic',
    shot: atic,
    line: 'Caja de herramientas de escritorio local-first en una pill flotante: agentes, reuniones, dictado, capturas y más — sin ir a buscar una ventana.',
    detail:
      'Rust puro con GPUI, para Windows y macOS. Vive en una pill flotante (en Mac, en el notch o desde la barra de menús) y en atajos globales. El audio se graba en tu equipo y Whisper transcribe en local. Licencia MIT.',
    year: '2026',
    role: 'Autor',
    stack: ['Rust', 'GPUI', 'Whisper'],
    cta: 'Ver en GitHub',
    downloads: [
      {
        label: `Descargar para Windows${latestAtic.windowsTag && latestAtic.windowsTag !== latestAtic.tag ? ` (${latestAtic.windowsTag})` : ''}`,
        url: latestAtic.windows,
      },
      { label: 'Descargar para macOS', url: latestAtic.mac },
    ],
    shotNote: `Atic Code · repositorio público · ${latestAtic.tag} · MIT`,
    story: [
      {
        label: 'Por qué existe',
        title: 'Las herramientas estaban, pero funcionaban mal.',
        body: 'Windows trae utilidades para casi todo, pero muchas fallan o estorban. Y en las reuniones me pedían anotar mientras tenía que estar concentrado en lo que se hablaba: dos cosas a la vez.',
      },
      {
        label: 'Cómo creció',
        title: 'Cada día aparecía algo que quería tener a mano.',
        body: 'Fui planificando cada herramienta según lo que me faltaba en el trabajo, y las quise lo más livianas posible: siempre a la vista, accesibles con un atajo, sin abrir otra aplicación.',
      },
    ],
    gallery: [
      { src: aticReuniones, caption: 'Reuniones: grabaciones, transcripción y resumen' },
      { src: aticCelular, caption: 'Celular: avisos del teléfono en el PC' },
      { src: aticTextos, caption: 'Tareas del día, en el panel de Textos' },
      { src: aticApps, caption: 'Launcher de apps' },
      { src: aticSistema, caption: 'Sistema: volumen, brillo y acciones rápidas' },
      { src: aticAjustes, caption: 'Ajustes' },
    ],
    features: [
      {
        title: 'Agentes y Atic Code',
        body: 'Claude Code, Codex, Cursor y OpenCode en una consola con interfaz. Atic Code suma un espacio de trabajo con carpetas, paneles, cambios y vista previa web. Los agentes pueden usar las herramientas de Atic, y Atic no autentica: usa el CLI que ya tienes logueado.',
      },
      {
        title: 'Mis equipos',
        body: 'Ves y controlas tus otros computadores vinculados. Un mouse y un teclado cruzan de una pantalla a otra, y el portapapeles es el mismo.',
      },
      {
        title: 'Reuniones',
        body: 'Mic + sistema en pistas separadas, transcripción local con subtítulos en vivo, resumen editable y envío por correo. La detección de llamadas solo sugiere grabar.',
      },
      {
        title: 'Dictado',
        body: 'Atajo global (toggle o push-to-talk). Transcribe y pega donde estabas escribiendo.',
      },
      {
        title: 'Capturas',
        body: 'Ventana, región o monitor, al portapapeles y a un shelf flotante. Graba la pantalla y, en Mac, edítala y expórtala. Copiar texto elige el texto de una imagen por columnas.',
      },
      {
        title: 'Pizarra y Flip',
        body: 'Congela la pantalla y márcala ahí mismo, o dibuja y anota en Flip. Lo dibujado se puede mandar a un agente.',
      },
      {
        title: 'Clipboard y Textos',
        body: 'Historial local de texto e imágenes, que no archiva lo que un gestor de contraseñas marcó como efímero, y aparte los textos que guardas tú.',
      },
      {
        title: 'Celular',
        body: 'Empareja tu Android con un QR: archivos, avisos, llamadas, portapapeles, control táctil y la pantalla de uno en el otro. Sin cuentas ni nube.',
      },
      {
        title: 'Apps',
        body: 'Launcher tipo Spotlight, con calculadora, emoji, los ajustes del sistema y, en Mac, tus archivos.',
      },
    ],
  },
  {
    slug: 'atic-android',
    name: 'Atic para Android',
    tag: 'App Android',
    host: 'Google Play · prueba cerrada',
    hostLabel: 'Estado',
    url: 'mailto:chris.alc.13@gmail.com?subject=Quiero%20probar%20Atic%20para%20Android',
    cta: 'Pedir acceso a la prueba',
    shot: androidMusica,
    line: 'Una isla dinámica que sale de la cámara frontal y se ve sobre cualquier app: la música con su letra, avisos, llamadas, alarmas y el tiempo. Funciona sola, y con Atic en el PC hace lo que ninguna otra isla hace.',
    year: '2026',
    role: 'Autor',
    stack: ['Kotlin', 'Jetpack Compose', 'Rust compartido con Atic', 'Android 16+'],
    shotNote: 'La isla con la canción que suena y su letra',
    highlights: [
      'Ves y apruebas lo que piden tus agentes del PC, con huella o PIN.',
      'Portapapeles en los dos sentidos y el celular como panel táctil del PC.',
      'Graba reuniones y las transcribe sin internet, con Gemini Nano en el equipo.',
      'Se conecta al PC por QUIC cifrado, sin cuentas: el pareo es un QR de un solo uso.',
    ],
    video: {
      src: '/video/atic-android-trailer.mp4',
      poster: '/video/atic-android-trailer.jpg',
      vertical: '/video/atic-android-trailer-vertical.mp4',
      verticalPoster: '/video/atic-android-trailer-vertical.jpg',
      label: 'Trailer de Atic para Android',
    },
    gallery: [
      { src: androidPermiso, caption: 'Un agente del PC pidiendo permiso desde la isla' },
      { src: androidBoleta, caption: 'Una compra que sale impresa de la cámara' },
      { src: androidAudifonos, caption: 'La batería de los audífonos al conectarlos' },
      { src: androidAtajos, caption: 'Atajos en la isla abierta' },
      { src: androidHablarle, caption: 'Pedirle algo en voz alta' },
      { src: androidReunion, caption: 'Resumen de una reunión grabada en el celular' },
      { src: androidPanel, caption: 'El celular usado como panel táctil del PC' },
      { src: androidFortuna, caption: 'Una galleta de la fortuna para la espera' },
      { src: androidEstilo, caption: 'Temas de la isla' },
    ],
  },
  {
    slug: 'pet-float',
    name: 'Pet Float',
    tag: 'App publicada',
    host: 'Google Play',
    url: 'https://play.google.com/store/apps/details?id=com.chrsx3.petfloat',
    shot: islaDia,
    line: 'Una mascota que vive flotando sobre la pantalla del celular, encima de cualquier app que estés usando. La misma que camina por la portada de este sitio.',
    detail: 'La versión que viene es en 3D: las mascotas y la isla de la portada salen de sus modelos. Todavía no está en Google Play; la publicada sigue en 2D.',
    role: 'Autor',
    stack: ['Kotlin', 'Jetpack Compose'],
    cta: 'Ver en Google Play',
    shotNote: 'La isla de la versión que viene, la misma de la portada',
    gallery: [
      { src: islaNoche, caption: 'La misma isla de noche' },
      { src: petfloat, caption: 'La versión publicada en Google Play, en 2D' },
    ],
    highlights: [
      'Cada mascota es un modelo de vóxeles que se dibuja en píxeles desde cualquier ángulo.',
      'La isla se gira, cambia con las estaciones y tiene noche.',
      'En este sitio se dibuja con WebGL, con los modelos exportados desde la app.',
    ],
  },
  {
    slug: 'vlad',
    name: 'Vlad',
    tag: 'App para Mac',
    host: 'vlad.chrsx3.com',
    url: 'https://vlad.chrsx3.com',
    shot: vlad,
    shotEn: vladEn,
    line: 'Una isla de vidrio en el notch del Mac que guarda todo lo que copias: textos, imágenes, enlaces, colores y archivos.',
    detail:
      'Se despega del notch como una gota y flota donde la dejes. Es gratis y de código abierto, con licencia MIT. Funciona solo en Mac, con macOS 26 o posterior y Apple Silicon.',
    year: '2026',
    role: 'Autor',
    stack: ['Blood', 'Objective-C', 'AppKit'],
    cta: 'Conocer Vlad',
    downloads: [{ label: 'Descargar para macOS', url: 'https://github.com/chrx3/vlad/releases/latest/download/Vlad.dmg' }],
    install: 'brew tap chrx3/vlad https://github.com/chrx3/vlad && brew install --cask chrx3/vlad/vlad',
    shotNote: 'Vlad acoplado al notch · repositorio público · MIT',
    highlights: [
      'Se abre con un atajo: escribes para buscar, eliges con las flechas y vuelve al portapapeles.',
      'Usa el Liquid Glass de macOS y se mueve como un líquido al acoplarse y al despegarse.',
      'Escrito en Blood, un lenguaje nuevo y todavía experimental. La app pesa menos de 6 MB.',
    ],
    gallery: [
      { src: vladFlotando, en: vladFlotandoEn, caption: 'Despegado del notch, flotando sobre el escritorio' },
      { src: vladLanzador, en: vladLanzadorEn, caption: 'El lanzador: apps, documentos, copias y la web' },
      { src: vladBuscador, en: vladBuscadorEn, caption: 'Buscar archivos del Mac desde la isla' },
      { src: vladVista, en: vladVistaEn, caption: 'Vista previa de una imagen copiada' },
      { src: vladConvertir, en: vladConvertirEn, caption: 'Elegir el formato para convertir una imagen' },
    ],
    features: [
      { title: 'Historial', body: 'Guarda textos, imágenes, enlaces y archivos sin límite, y no borra nada si no lo pides.' },
      { title: 'Búsqueda', body: 'Filtra lo copiado mientras escribes, y encuentra también las apps, carpetas y archivos de tu Mac.' },
      { title: 'Lanzador', body: 'Con Opción + Espacio abres apps, archivos, copias, cálculos y la web desde un solo campo.' },
      { title: 'Capturas', body: 'Capturas la pantalla, o solo el texto que se ve, y queda en el historial.' },
      { title: 'Arrastrar', body: 'Cualquier tarjeta se puede llevar a una terminal, un chat o el Finder.' },
      { title: 'Convertir', body: 'Sueltas un archivo en la isla y eliges otro formato: imágenes, documentos, PDF, tablas, audio y video.' },
      { title: 'Texto en imágenes', body: 'Copia el texto que aparece en una captura o una foto.' },
      { title: 'Apariencia', body: 'Cambias el color, el vidrio, el tamaño del texto y el movimiento. En inglés o en español.' },
      { title: 'Privacidad', body: 'Todo queda en tu Mac. Lo que un gestor de contraseñas marca como secreto no se guarda, y puedes ignorar las apps que elijas.' },
    ],
  },
  {
    slug: 'gpui-m3',
    name: 'gpui-m3',
    tag: 'Librería open source',
    host: 'github.com/chrx3/gpui-m3',
    hostLabel: 'Repo',
    url: 'https://github.com/chrx3/gpui-m3',
    cta: 'Ver en GitHub',
    docs: 'https://docs.rs/gpui-m3',
    install: 'cargo add gpui-m3',
    shot: m3Buttons,
    line: 'Material 3 Expressive de Google, portado a Rust para GPUI, el framework de interfaz con GPU del editor Zed. Nativo, sin web view.',
    year: '2026',
    role: 'Autor',
    stack: ['Rust', 'GPUI', 'crates.io'],
    shotNote: 'Galería de componentes, tema oscuro',
    highlights: [
      'Formas que se transforman, ripples, color dinámico desde cualquier color semilla y las 14 formas de M3 Expressive.',
      'Movimiento con resortes reales: GPUI solo acepta curvas entre 0 y 1, así que los resortes se resuelven de forma analítica con los valores oficiales de Jetpack Compose.',
      'Más de 60 componentes: botones, menús, campos de texto, editor de código, diff, Markdown, selector de atajos.',
    ],
    gallery: [
      { src: m3Shapes, caption: 'Las formas de M3 Expressive' },
      { src: m3Selection, caption: 'Controles de selección, tema claro' },
      { src: m3Progress, caption: 'Indicadores de progreso ondulados' },
    ],
  },
  {
    slug: 'halftone-studio',
    name: 'Halftone Studio',
    tag: 'Herramienta propia',
    host: 'halftone.chrsx3.com',
    hostLabel: 'App',
    url: 'https://halftone.chrsx3.com',
    shot: halftone,
    line: 'Convierte imágenes, texto, formas y figuras 3D en tramas halftone y dither, con vista previa en vivo y exportación PNG. Todo se procesa en el navegador.',
    year: '2026',
    role: 'Autor',
    stack: ['Svelte', 'TypeScript', 'Canvas', 'Web Workers'],
    cta: 'Abrir Halftone Studio',
    shotNote: 'En producción · sin cuenta y sin servidor de procesamiento',
    gallery: [{ src: halftone3d, caption: 'Modo 3D: un toro en trama, que se gira arrastrándolo sobre el lienzo' }],
    highlights: [
      'El render corre en un Web Worker con OffscreenCanvas, fuera del hilo principal.',
      'Seis recetas de tinta, de una a cuatro tintas, que después se ajustan a mano.',
      'Exporta PNG de hasta 2800 px por lado.',
    ],
    features: [
      {
        title: 'Recetas de tinta',
        body: 'Seis puntos de partida, de una tinta a cuatro tintas visuales, que después se ajustan a mano.',
      },
      {
        title: 'Puntos o dither',
        body: 'Trama clásica que escala cada punto, o dither por difusión de error con puntos círculo o cuadrado.',
      },
      {
        title: 'Antes / después',
        body: 'Divisor que se arrastra con mouse, dedo o teclado para comparar la fuente con el resultado.',
      },
      {
        title: 'Imagen, texto y forma',
        body: 'Sube una foto o escribe una frase; las formas y el texto usan degradados para aprovechar la trama.',
      },
      {
        title: '3D',
        body: 'Esfera, toro, cubo o gota convertidos en trama. La figura se gira arrastrándola sobre el lienzo, y puede girar sola al animar.',
      },
      {
        title: 'Local',
        body: 'El render corre en un Web Worker con OffscreenCanvas. La imagen nunca sale del dispositivo.',
      },
      {
        title: 'Exportación',
        body: 'PNG de hasta 2800 px por lado, generado fuera del hilo principal.',
      },
    ],
  },
  {
    slug: 'cuanto-sale',
    name: 'Cuánto Sale',
    tag: 'Producto propio',
    host: 'cuantosale.chrsx3.com',
    hostLabel: 'App web',
    url: 'https://cuantosale.chrsx3.com',
    shot: cuantosale,
    line: 'Escaneas el código de barras en el súper y ves cuánto sale lo mismo en otras cadenas de Chile. Suma tu carro y te dice dónde te sale más barato, incluido el despacho.',
    year: '2026',
    role: 'Autor',
    stack: ['Kotlin', 'Jetpack Compose', 'CameraX', 'ML Kit', 'Node.js', 'Astro', 'SQLite'],
    cta: 'Abrir Cuánto Sale',
    downloads: [{ label: 'Descargar para Android', url: 'https://cuantosale.chrsx3.com/app' }],
    shotNote: 'En producción · gratis, sin cuenta y sin límite de escaneos',
    highlights: [
      'Compara 10 cadenas: Jumbo, Santa Isabel, Unimarc, Alvi, Lider, Tottus, aCuenta, SPID, Cugat y Eltit.',
      'Cada noche revisa el catálogo de varias cadenas y guarda el historial de cada precio.',
      'App Android nativa y web que se instala como app, con el carrito guardado sin señal.',
    ],
    features: [
      {
        title: 'Escáner',
        body: 'La cámara lee el código de barras y muestra el precio del producto en cada cadena. Funciona desde la app o desde el navegador, sin instalar nada.',
      },
      {
        title: 'Carrito',
        body: 'Suma lo que echas al carro, muestra el total al tiro y calcula en qué supermercado te sale más barato, con el despacho según tu comuna.',
      },
      {
        title: 'Historial de precios',
        body: 'Cada precio queda guardado, así se ve si una «oferta» de verdad baja el precio o solo lo devuelve a lo de siempre.',
      },
      {
        title: 'Canasta Cuánto Sale',
        body: 'Un índice diario de 25 productos que se compara entre cadenas para ver cuál sale más barata en promedio.',
      },
      {
        title: 'Boletas',
        body: 'La app lee la boleta con OCR en el mismo teléfono y guarda tus compras.',
      },
      {
        title: 'Reportes',
        body: 'Si un precio no coincide o algo está agotado, se reporta con un toque y se corrige para todos.',
      },
    ],
  },
  {
    slug: 'pedi',
    name: 'Pedi',
    tag: 'Producto propio',
    host: 'pedi.cl',
    url: 'https://pedi.cl',
    shot: pedi,
    line: 'La carta de un local en un QR. El cliente arma su pedido desde el celular y llega listo al WhatsApp del local, sin apps intermediarias y sin comisión por venta.',
  },
  {
    slug: 'katemi',
    name: 'Katemi',
    tag: 'Sitio corporativo',
    host: 'katemi.cl',
    url: 'https://katemi.cl',
    shot: katemi,
    client: true,
    line: 'Sitio de una empresa de ingeniería, construcción e instalaciones. Desplegado y mantenido en mi servidor.',
  },
  {
    slug: 'hm-inova',
    name: 'HM Inova',
    tag: 'Sitio corporativo',
    host: 'hminova.cl',
    url: 'https://hminova.cl',
    shot: hminova,
    client: true,
    line: 'Sitio de una empresa de energía solar, electromovilidad y climatización. Desplegado y mantenido en mi servidor.',
  },
] satisfies Project[]

export type Project = {
  /** Identifica la ficha en /trabajo/<slug> y enlaza la transición de vista */
  slug: string
  name: string
  tag: string
  host: string
  /** Rótulo del host en la ficha. Si no está, se usa «Sitio». */
  hostLabel?: string
  url: string
  shot: ImageMetadata
  /** Captura para la versión en inglés, si la app sale en ese idioma */
  shotEn?: ImageMetadata
  line: string
  detail?: string
  /**
   * Campos de la ficha. Todos opcionales y todos a mano: la ficha solo muestra
   * los que estén escritos, así que nada se inventa por omisión.
   * `stack` son las tecnologías que efectivamente usaste en ese proyecto.
   */
  year?: string
  role?: string
  stack?: string[]
  /** Texto del botón principal. Si no está, se usa «Abrir {host}». */
  cta?: string
  /** Botones de descarga (bloque extendido y ficha). Atic los arma desde su último release. */
  downloads?: { label: string; url: string }[]
  /** Pie de la captura principal. Si no está, se asume un sitio en producción. */
  shotNote?: string
  gallery?: { src: ImageMetadata; en?: ImageMetadata; caption: string }[]
  features?: { title: string; body: string }[]
  /** La historia del proyecto (por qué existe, cómo creció…). La ficha la muestra antes de «Qué hace». */
  story?: { label: string; title: string; body: string }[]
  /** Puntos concretos que la portada lista bajo la descripción */
  highlights?: string[]
  /** Sitio de cliente: va a la lista compacta de la portada */
  client?: boolean
  /** Trailer en /public/video (horizontal y, opcional, vertical para móvil) */
  video?: { src: string; poster: string; vertical?: string; verticalPoster?: string; label: string }
  /** Librerías: enlace a la documentación y comando de instalación */
  docs?: string
  install?: string
}

/**
 * Herramientas de la pill de Atic, en el orden de la portada. Cada una muestra
 * su captura o su video reales. `atajo` es el de fábrica: Mac y Windows.
 */
export type Tool = {
  id: string
  name: string
  atajo?: [mac: string, win: string]
  body: string
  shot?: ImageMetadata
  alt?: string
  video?: { src: string; poster: string }
}

export const aticTools: Tool[] = [
  {
    id: 'agentes', name: 'Agentes', atajo: ['⌘⇧A', 'Alt+A'],
    body: 'Claude Code, Codex, Cursor y OpenCode en una consola con interfaz, con carpetas, paneles, cambios y vista previa web. Usa el CLI que ya tienes logueado.',
    shot: atic, alt: 'Atic Code con un agente trabajando en un repositorio',
  },
  {
    id: 'reuniones', name: 'Reuniones', atajo: ['⌘⇧R', 'Alt+R'],
    body: 'Micrófono y sistema en pistas separadas, subtítulos en vivo y un resumen que puedes editar. Para no tener que anotar y escuchar a la vez.',
    shot: aticReuniones, alt: 'Panel de Reuniones con grabaciones, transcripción y resumen',
  },
  {
    id: 'dictado', name: 'Dictado', atajo: ['⌘⇧D', 'Alt+D'],
    body: 'Lo tocas o lo mantienes desde cualquier app. Con Whisper local, el audio no sale de tu equipo.',
  },
  {
    id: 'capturas', name: 'Capturas', atajo: ['⌘⇧S', 'Alt+S'],
    body: 'Ventana, región o monitor, al portapapeles y a un estante flotante. También copia el texto de una imagen y graba la pantalla.',
    video: { src: '/video/atic-capturas.mp4', poster: '/video/atic-capturas.jpg' },
    alt: 'Video de Capturas: una región de pantalla capturada desde la pill',
  },
  {
    id: 'pizarra', name: 'Pizarra', atajo: ['⌘⇧X', 'Alt+X'],
    body: 'Congela la pantalla tal como está y la marcas encima. Lo que dibujas se le puede mandar a un agente.',
    shot: aticPizarra, alt: 'La barra de la Pizarra, con flechas, formas, texto y copiar',
  },
  {
    id: 'textos', name: 'Textos', atajo: ['⌘⇧V', 'Alt+V'],
    body: 'El historial de lo que copias, tus textos guardados y las tareas del día. No guarda lo que un gestor de contraseñas marcó como efímero.',
    shot: aticTextos, alt: 'Panel de Textos de Atic con la lista de tareas del día',
  },
  {
    id: 'celular', name: 'Celular',
    body: 'Empareja tu Android con un QR: archivos, avisos, llamadas, portapapeles y la pantalla de uno en el otro. Sin cuentas ni nube.',
    shot: aticCelular, alt: 'Avisos del teléfono mostrados en el PC',
  },
  {
    id: 'sistema', name: 'Sistema',
    body: 'Volumen, brillo, silencio y bloqueo en un panel, con lo que consume cada app.',
    shot: aticSistema, alt: 'Panel de Sistema con volumen, brillo y acciones rápidas',
  },
  {
    id: 'apps', name: 'Apps', atajo: ['⌘⇧Espacio', 'Alt+Shift+Espacio'],
    body: 'Un lanzador para abrir apps, archivos y ajustes, con calculadora y emoji. El de esta página se abre con ⌘K.',
    shot: aticApps, alt: 'Lanzador de apps de Atic',
  },
]

/** Para mostrar la versión junto a las descargas */
export const aticVersion = latestAtic.tag
