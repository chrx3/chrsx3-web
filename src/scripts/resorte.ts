/* Los resortes de gpui-m3 (src/motion.rs): masa 1, solución analítica y los
   valores de Material 3 Expressive. */
export interface Resorte { k: number; z: number }
export const RAPIDO: Resorte = { k: 800, z: 0.6 }
export const NORMAL: Resorte = { k: 380, z: 0.8 }
export const LENTO: Resorte = { k: 200, z: 0.8 }

/** Desplazamiento y velocidad tras `t` segundos, partiendo a `x0` de la meta con velocidad `v0`. */
export function resuelve({ k, z }: Resorte, x0: number, v0: number, t: number): [number, number] {
  const w = Math.sqrt(k)
  if (z < 1) {
    const wd = w * Math.sqrt(1 - z * z), e = Math.exp(-z * w * t), b = (v0 + z * w * x0) / wd, s = Math.sin(wd * t), c = Math.cos(wd * t)
    return [e * (x0 * c + b * s), e * ((b * wd - z * w * x0) * c - (x0 * wd + z * w * b) * s)]
  }
  const e = Math.exp(-w * t), b = v0 + w * x0
  return [(x0 + b * t) * e, (v0 - w * b * t) * e]
}

/** Un número que persigue su meta con un resorte. Cambiar la meta a medio camino conserva la velocidad. */
export class Muelle {
  vel = 0
  constructor(public valor: number, public meta = valor, public tipo: Resorte = NORMAL) {}
  avanza(dt: number) {
    const [x, v] = resuelve(this.tipo, this.valor - this.meta, this.vel, dt)
    this.valor = this.meta + x; this.vel = v
    if (Math.abs(x) < 1e-3 && Math.abs(v) < 1e-3) { this.valor = this.meta; this.vel = 0; return false }
    return true
  }
  salta(a: number) { this.valor = this.meta = a; this.vel = 0 }
}

export const calma = () => matchMedia('(prefers-reduced-motion: reduce)').matches
export const cota = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
