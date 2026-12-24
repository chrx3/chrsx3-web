/* Las salas de la portada, en orden. La pill y el lanzador salen de aquí; el pie, de `work`. */
import type { Lang } from '../i18n/ui'

export const salas: { id: string; nombre: Record<Lang, string>; color: string; pistas: string }[] = [
  { id: 'atic', nombre: { es: 'Atic', en: 'Atic' }, color: '#6fe0a4', pistas: 'windows mac rust agentes agents reuniones meetings pill' },
  { id: 'atic-android', nombre: { es: 'Atic para Android', en: 'Atic for Android' }, color: '#b79cff', pistas: 'celular phone kotlin isla island' },
  { id: 'pet-float', nombre: { es: 'Pet Float', en: 'Pet Float' }, color: '#ffa748', pistas: 'gato cat mascota pet 3d' },
  { id: 'vlad', nombre: { es: 'Vlad', en: 'Vlad' }, color: '#d6263a', pistas: 'mac portapapeles clipboard notch blood' },
  { id: 'gpui-m3', nombre: { es: 'gpui-m3', en: 'gpui-m3' }, color: '#f05bab', pistas: 'rust material resortes springs' },
  { id: 'halftone-studio', nombre: { es: 'Halftone Studio', en: 'Halftone Studio' }, color: '#5a66ff', pistas: 'trama puntos dither dots' },
  { id: 'cuanto-sale', nombre: { es: 'Cuánto Sale', en: 'Cuánto Sale' }, color: '#c8f56a', pistas: 'supermercado precios groceries prices' },
  { id: 'pedi', nombre: { es: 'Pedi', en: 'Pedi' }, color: '#ef7c66', pistas: 'qr whatsapp carta menu' },
  { id: 'clientes', nombre: { es: 'Clientes y sobre mí', en: 'Clients and about me' }, color: '#aeb8ff', pistas: 'katemi hm inova metodo method cv' },
  { id: 'contacto', nombre: { es: 'Contacto', en: 'Contact' }, color: '#5fb0ce', pistas: 'correo email mail' },
]
