/* Lo que trae la isla de Vlad antes de copiar algo: las mismas muestras que usa el sitio de Vlad. */
import atardecer from '../assets/vlad/land-1.webp'
import manana from '../assets/vlad/land-2.webp'
import luna from '../assets/vlad/land-3.webp'
import type { Lang } from '../i18n/ui'

export interface Copiada { tipo: 'textos' | 'imagenes' | 'enlaces'; texto: string; app: string; icono: string; hace: number; codigo?: boolean; imagen?: ImageMetadata }
export interface Cosa { nombre: string; donde: string; tipo: string; icono: string }

const codigo = 'fn main() -> u8 {\n    let total = 0u64\n    for i in 0u64..10u64 {\n        total += i\n    }\n    0u8\n}'
const enlace = 'https://developer.apple.com/design/human-interface-guidelines/materials'

export const copiadas: Record<Lang, Copiada[]> = {
  es: [
    { tipo: 'imagenes', texto: 'Cerros rojos al atardecer', app: 'Vista Previa', icono: 'imagen', hace: 2, imagen: atardecer },
    { tipo: 'textos', texto: 'La reunión del jueves pasa a las 11:00. Traigan los números del trimestre y las dudas sobre el contrato nuevo.', app: 'Mail', icono: 'correo', hace: 6 },
    { tipo: 'enlaces', texto: enlace, app: 'Safari', icono: 'globo', hace: 11 },
    { tipo: 'textos', texto: codigo, app: 'Terminal', icono: 'consola', hace: 24, codigo: true },
    { tipo: 'imagenes', texto: 'Cerros rosados de mañana', app: 'Safari', icono: 'globo', hace: 38, imagen: manana },
    { tipo: 'textos', texto: '#B3161F', app: 'Figma', icono: 'gota', hace: 52 },
    { tipo: 'textos', texto: 'Comprar pan, leche y café', app: 'Notas', icono: 'apunte', hace: 65 },
    { tipo: 'imagenes', texto: 'Luna roja de noche', app: 'Fotos', icono: 'imagen', hace: 80, imagen: luna },
    { tipo: 'textos', texto: 'Av. Los Aromos 1234, oficina 56', app: 'Mapas', icono: 'lugar', hace: 95 },
  ],
  en: [
    { tipo: 'imagenes', texto: 'Red hills at dusk', app: 'Preview', icono: 'imagen', hace: 2, imagen: atardecer },
    { tipo: 'textos', texto: 'Thursday’s meeting moves to 11:00. Bring the numbers for the quarter and your questions about the new contract.', app: 'Mail', icono: 'correo', hace: 6 },
    { tipo: 'enlaces', texto: enlace, app: 'Safari', icono: 'globo', hace: 11 },
    { tipo: 'textos', texto: codigo, app: 'Terminal', icono: 'consola', hace: 24, codigo: true },
    { tipo: 'imagenes', texto: 'Pink hills in the morning', app: 'Safari', icono: 'globo', hace: 38, imagen: manana },
    { tipo: 'textos', texto: '#B3161F', app: 'Figma', icono: 'gota', hace: 52 },
    { tipo: 'textos', texto: 'Buy bread, milk and coffee', app: 'Notes', icono: 'apunte', hace: 65 },
    { tipo: 'imagenes', texto: 'A red moon at night', app: 'Photos', icono: 'imagen', hace: 80, imagen: luna },
    { tipo: 'textos', texto: '1234 Los Aromos Ave., office 56', app: 'Maps', icono: 'lugar', hace: 95 },
  ],
}

export const cosas: Record<Lang, Cosa[]> = {
  es: [
    { nombre: 'Informe trimestral.pdf', donde: 'Documentos · Hoy 9:03', tipo: 'Documento', icono: 'hoja' },
    { nombre: 'Portada del informe.png', donde: 'Escritorio · 21 dic', tipo: 'Imagen', icono: 'imagen' },
    { nombre: 'Informes', donde: 'Proyectos · Ayer 17:02', tipo: 'Carpeta', icono: 'carpeta' },
    { nombre: 'Informe de ventas.csv', donde: 'Descargas · 21 dic', tipo: 'Documento', icono: 'hoja' },
    { nombre: 'Notas del informe.md', donde: 'Documentos · 18 dic', tipo: 'Documento', icono: 'apunte' },
    { nombre: 'Calculadora', donde: 'Aplicaciones', tipo: 'App', icono: 'cuadros' },
    { nombre: 'Mail', donde: 'Aplicaciones', tipo: 'App', icono: 'correo' },
  ],
  en: [
    { nombre: 'Quarterly report.pdf', donde: 'Documents · Today 9:03', tipo: 'Document', icono: 'hoja' },
    { nombre: 'Report cover.png', donde: 'Desktop · Dec 21', tipo: 'Image', icono: 'imagen' },
    { nombre: 'Reports', donde: 'Projects · Yesterday 17:02', tipo: 'Folder', icono: 'carpeta' },
    { nombre: 'Sales report.csv', donde: 'Downloads · Dec 21', tipo: 'Document', icono: 'hoja' },
    { nombre: 'Report notes.md', donde: 'Documents · Dec 18', tipo: 'Document', icono: 'apunte' },
    { nombre: 'Calculator', donde: 'Applications', tipo: 'App', icono: 'cuadros' },
    { nombre: 'Mail', donde: 'Applications', tipo: 'App', icono: 'correo' },
  ],
}
