/* Lo común a todas las páginas: tema, lanzador de la pill y copiar. */
import { calma } from './resorte'

const raiz = document.documentElement
const $ = <T extends Element>(s: string, en: ParentNode = document) => en.querySelector<T>(s)
const $$ = <T extends Element>(s: string, en: ParentNode = document) => [...en.querySelectorAll<T>(s)]

// ── Tema ───────────────────────────────────────────────────────────────────
/* Quien necesite tiempo antes de mostrarse (la isla baja su versión de noche)
   agrega una promesa a `detail.espera`. */
const botonesTema = $$<HTMLButtonElement>('[data-tema]')
async function aplica(tema: string) {
  raiz.dataset.theme = tema
  const oscuro = tema === 'dark'
  botonesTema.forEach((b) => b.setAttribute('aria-label', (oscuro ? b.dataset.claro : b.dataset.oscuro) ?? ''))
  $('meta[name="theme-color"]')?.setAttribute('content', getComputedStyle($('#contenido [data-sala]') ?? raiz).getPropertyValue('--fondo').trim())
  const espera: Promise<unknown>[] = []
  window.dispatchEvent(new CustomEvent('themechange', { detail: { espera } }))
  await Promise.race([Promise.allSettled(espera), new Promise((r) => setTimeout(r, 1500))])
}
let cambiando = false
async function cambiaTema(desde?: Element | null) {
  if (cambiando) return
  cambiando = true
  const tema = raiz.dataset.theme === 'dark' ? 'light' : 'dark'
  try { localStorage.setItem('theme', tema) } catch {}
  const r = desde?.getBoundingClientRect()
  raiz.style.setProperty('--tx', `${r ? r.x + r.width / 2 : innerWidth / 2}px`)
  raiz.style.setProperty('--ty', `${r ? r.y + r.height / 2 : 0}px`)
  try {
    if (document.startViewTransition && !calma()) await document.startViewTransition(() => aplica(tema)).finished
    else await aplica(tema)
  } catch {} finally { cambiando = false }
}
botonesTema.forEach((b) => b.addEventListener('click', () => cambiaTema(b)))
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
  let elegido = null
  try { elegido = localStorage.getItem('theme') } catch {}
  if (!elegido) aplica(e.matches ? 'dark' : 'light')
})
aplica(raiz.dataset.theme ?? 'light')

// ── Copiar ─────────────────────────────────────────────────────────────────
/* Avisa con «copiado»: la isla de Vlad guarda lo que se copia, solo en memoria. */
const aviso = $<HTMLElement>('#aviso')
export function anuncia(texto: string) { if (aviso) { aviso.textContent = ''; requestAnimationFrame(() => (aviso.textContent = texto)) } }
async function copia(texto: string, b?: HTMLElement | null) {
  try { await navigator.clipboard.writeText(texto) } catch { return false }
  window.dispatchEvent(new CustomEvent('copiado', { detail: texto }))
  anuncia(raiz.dataset.copiado ?? '')
  const rotulo = b?.querySelector('b')
  if (b && rotulo) {
    b.dataset.antes ??= rotulo.textContent ?? ''
    rotulo.textContent = raiz.dataset.copiado ?? ''
    setTimeout(() => (rotulo.textContent = b.dataset.antes ?? ''), 1600)
  }
  return true
}
document.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLElement>('[data-copia]')
  if (b) copia(b.dataset.copia ?? '', b)
})
document.addEventListener('copy', () => {
  const t = String(getSelection() ?? '').trim()
  if (t) window.dispatchEvent(new CustomEvent('copiado', { detail: t }))
})

// ── Pill y lanzador ────────────────────────────────────────────────────────
const pill = $<HTMLElement>('#pill')
const panel = $<HTMLElement>('#lanzador')
const abre = $<HTMLAnchorElement>('#pill-abre')
const campo = $<HTMLInputElement>('#lanzador-campo')
const lista = $<HTMLElement>('#lanzador-lista')
const cuenta = $<HTMLElement>('#lanzador-cuenta')
if (pill && panel && abre && campo && lista && cuenta) {
  const opciones = $$<HTMLElement>('[role="option"]', lista)
  let actual = 0
  const visibles = () => [cuenta, ...opciones].filter((o) => !o.hidden)
  const marca = (i: number) => {
    const v = visibles()
    actual = v.length ? (i + v.length) % v.length : 0
    ;[cuenta, ...opciones].forEach((o) => o.setAttribute('aria-selected', String(o === v[actual])))
    const o = v[actual]
    if (o) { campo.setAttribute('aria-activedescendant', o.id); o.scrollIntoView({ block: 'nearest', behavior: 'instant' }) } else campo.removeAttribute('aria-activedescendant')
  }
  const llano = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  const filtra = () => {
    const q = llano(campo.value.trim())
    opciones.forEach((o) => { o.hidden = o.dataset.apagada === 'si' || !q.split(/\s+/).every((p) => llano(`${o.textContent} ${o.dataset.pistas ?? ''}`).includes(p)) })
    const n = /[-+*/x×÷^%(]/.test(campo.value) ? calcula(campo.value) : null
    cuenta.hidden = n === null
    if (n !== null) { const t = String(Math.round(n * 1e10) / 1e10); cuenta.dataset.copia = t; $('[data-resultado]', cuenta)!.textContent = `= ${t}` }
    $$<HTMLElement>('[data-grupo]', lista).forEach((g) => (g.hidden = !$$<HTMLElement>('[role="option"]', g).some((o) => !o.hidden)))
    $<HTMLElement>('#lanzador-nada')!.hidden = visibles().length > 0
    marca(0)
  }
  const pon = (si: boolean, foco = true) => {
    if (si === pill.classList.contains('abierta')) return
    pill.classList.toggle('abierta', si)
    panel.inert = !si
    abre.setAttribute('aria-expanded', String(si))
    if (si) { campo.value = ''; filtra(); campo.focus({ preventScroll: true }) } else if (foco) abre.focus({ preventScroll: true })
  }
  panel.inert = true
  abre.setAttribute('role', 'button')
  abre.setAttribute('aria-expanded', 'false')
  abre.addEventListener('click', (e) => { e.preventDefault(); pon(!pill.classList.contains('abierta')) })
  abre.addEventListener('keydown', (e) => { if (e.key === ' ') { e.preventDefault(); pon(true) } })
  campo.addEventListener('input', filtra)
  window.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); pon(!pill.classList.contains('abierta')) }
    else if (e.key === 'Escape' && pill.classList.contains('abierta')) { e.preventDefault(); pon(false) }
  })
  campo.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); marca(actual + 1) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); marca(actual - 1) }
    else if (e.key === 'Enter') { e.preventDefault(); visibles()[actual]?.click() }
  })
  document.addEventListener('pointerdown', (e) => { if (!pill.contains(e.target as Node)) pon(false, false) })
  pill.addEventListener('focusout', (e) => { if (e.relatedTarget && !pill.contains(e.relatedTarget as Node)) pon(false, false) })
  lista.addEventListener('pointermove', (e) => { const o = (e.target as Element).closest<HTMLElement>('[role="option"]'), i = o ? visibles().indexOf(o) : -1; if (i >= 0 && i !== actual) marca(i) })
  lista.addEventListener('click', (e) => {
    const o = (e.target as Element).closest<HTMLElement>('[role="option"]')
    if (!o) return
    if (o.dataset.accion === 'tema') cambiaTema($('#pill [data-tema]'))
    else if (o.dataset.accion) window.dispatchEvent(new CustomEvent('accion', { detail: o.dataset.accion }))
    pon(false, !(o instanceof HTMLAnchorElement))
  })
  // El tamaño abierto se mide para poder animarlo desde el de la pill cerrada
  const mide = () => { pill.style.setProperty('--ancho', `${$<HTMLElement>('.pill-barra > div', pill)!.offsetWidth}px`) }
  new ResizeObserver(mide).observe($('.pill-barra > div', pill)!)
  mide()
}

/** Sumas y restas del lanzador, como en Atic: + − × ÷ ^ % y paréntesis. Sin eval. */
function calcula(s: string): number | null {
  const t = s.replace(/\s/g, '').replace(/,/g, '.').replace(/[x×]/g, '*').replace(/÷/g, '/')
  let i = 0
  const atomo = (): number => {
    if (t[i] === '-') { i++; return -atomo() }
    if (t[i] === '(') { i++; const v = suma(); if (t[i++] !== ')') throw 0; return v }
    const m = /^\d*\.?\d+/.exec(t.slice(i))
    if (!m) throw 0
    i += m[0].length
    let v = Number(m[0])
    if (t[i] === '%') { i++; v /= 100 }
    return v
  }
  const potencia = (): number => { const v = atomo(); return t[i] === '^' ? (i++, v ** potencia()) : v }
  const por = () => { let v = potencia(); while (t[i] === '*' || t[i] === '/') v = t[i++] === '*' ? v * potencia() : v / potencia(); return v }
  const suma = (): number => { let v = por(); while (t[i] === '+' || t[i] === '-') v = t[i++] === '+' ? v + por() : v - por(); return v }
  try { const v = suma(); return i === t.length && Number.isFinite(v) ? v : null } catch { return null }
}

// ── La sala en la que estás ────────────────────────────────────────────────
const nombre = $<HTMLElement>('#pill-sala')
const salas = $$<HTMLElement>('[data-nombre]')
if (nombre && salas.length) {
  const aqui = new Set<HTMLElement>()
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => (e.isIntersecting ? aqui.add(e.target as HTMLElement) : aqui.delete(e.target as HTMLElement)))
    const s = salas.findLast((x) => aqui.has(x))
    if (!s || nombre.textContent === s.dataset.nombre) return
    nombre.textContent = s.dataset.nombre ?? ''
    if (!calma()) nombre.animate([{ transform: 'translateY(70%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.16,1,.3,1)' })
  }, { rootMargin: '-45% 0px -50% 0px' })
  salas.forEach((s) => io.observe(s))
}
