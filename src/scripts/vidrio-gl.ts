/* Vidrio líquido en WebGL2, sin dependencias. Dos pasadas: la tinta, en chico, y el vidrio
   encima a resolución completa. El vidrio es una distancia con signo: cajas redondas que se
   funden al acercarse. En el borde dobla lo que tiene detrás según el perfil de un bisel
   redondo, lee tres veces a lo largo de esa curva (el rojo se dobla más que el azul) y se
   enciende hacia la luz; al centro lo esmerila. La técnica es la de
   liquidglass.onemorethink.dev; los colores y la tinta son los de Vlad. */

export type Caja = [cx: number, cy: number, medioAncho: number, medioAlto: number]
export interface Cuadro {
  t: number
  noche: number
  panel: Caja; radio: number
  barra: Caja
  muesca: Caja
  /** 1 pegada al borde de arriba, 0 flotando */
  pegada: number
  /** cuánto se funden el panel y el notch */
  cuello: number
  /** la pastilla del filtro elegido y cuánto está levantada como lente */
  pastilla: Caja; alza: number
  /** el puntero y cuánto tira de la luz */
  luz: [number, number, number]
  /** 0 pinta solo el fondo */
  vidrio: number
}

const COMUN = `#version 300 es
precision highp float;
precision highp sampler2D;
float rampa(float a, float b, float x) { float t = clamp((x - a) / (b - a), 0., 1.); return t * t * (3. - 2. * t); }
float azar(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
`

const TINTA = COMUN + `
uniform vec2 tam, celdas;
uniform vec3 fondo;
uniform float t, noche;
out vec4 sale;
float ruido(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(azar(i), azar(i + vec2(1, 0)), f.x), mix(azar(i + vec2(0, 1)), azar(i + vec2(1, 1)), f.x), f.y);
}
float nubes(vec2 p) { return ruido(p) * .52 + ruido(p * 2.1 + 9.2) * .28 + ruido(p * 4.3 + 3.7) * .14 + ruido(p * 8.7 + 1.9) * .06; }
void main() {
  vec2 p = vec2(gl_FragCoord.x, celdas.y - gl_FragCoord.y) / celdas * tam, uv = p / tam, q = p / 210.;
  // La tinta se pliega sobre sí misma
  vec2 pliegue = vec2(nubes(q + vec2(t * .05, -t * .03)), nubes(q + vec2(5.2, 1.3 - t * .06)));
  float nube = nubes(q * 1.25 + pliegue * 2.6 + vec2(0, -t * .05));
  float nivel = tam.y * .40 + (ruido(vec2(p.x / 330. + t * .05, t * .06)) - .5) * tam.y * .20;
  float hondo = p.y - nivel + (nube - .5) * 190.;
  float hilos = rampa(-190., 10., hondo) * pow(nube * 1.18, 5.) * 1.1;
  float espesor = (rampa(-6., 58., hondo) * (.55 + .95 * nube) + hilos) * (1.15 + .6 * rampa(0., tam.y * .4, hondo));
  // Detrás del título siempre hay tinta, para que se lea
  espesor = max(espesor, rampa(.42, .56, uv.y) * (1.1 + .7 * nube));
  // Agua clara, con luz desde arriba
  vec3 agua = mix(vec3(.965, .957, .945), vec3(.80, .784, .772), rampa(.10, 1.10, length((uv - vec2(.5, .30)) * vec2(tam.x / tam.y, 1))));
  agua *= mix(vec3(1), vec3(.40, .315, .30), noche);
  vec3 c = agua * exp(-espesor * vec3(1.08, 3.5, 3.4));
  c *= 1. + (nube - .5) * .7 * rampa(.05, .5, espesor);
  c = mix(c, fondo, rampa(tam.y * .66, tam.y * .98, p.y));
  sale = vec4(max(c, 0.), 1);
}`

const VIDRIO = COMUN + `
uniform sampler2D tinta, titulo, rotulos;
uniform vec2 tam;
uniform float dpr, pegada, cuello, radio, alza, vidrio;
uniform vec4 panel, barra, muesca, pastilla, cajaTitulo;
uniform vec3 luz, pluma, fondo;
out vec4 sale;
const vec3 ROJO = vec3(.857, .052, .091);

float caja(vec2 p, vec4 b, float r) {
  vec2 q = abs(p - b.xy) - b.zw + r;
  return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r;
}
float une(float a, float b, float k) {
  if (k < .01) return min(a, b);
  float h = max(k - abs(a - b), 0.) / k;
  return min(a, b) - h * h * k * .25;
}
float dPanel(vec2 p) { return caja(p, panel, min(radio, min(panel.z, panel.w))); }
float dBarra(vec2 p) { return barra.w < 1. ? 1e4 : caja(p, barra, barra.w); }
float dMuesca(vec2 p) { return caja(p, muesca, min(11., muesca.w)); }
float cuerpo(vec2 p) { return une(dPanel(p), dBarra(p), 20.); }
float solido(vec2 p) {
  float d = une(cuerpo(p), dMuesca(p), cuello);
  return une(d, p.y + 1.5, mix(15., 46., pegada));
}
// Lo que hay detrás: la tinta y el título. «nivel» lo desenfoca
vec3 mira(vec2 p, float nivel) {
  vec3 c = textureLod(tinta, vec2(p.x / tam.x, 1. - p.y / tam.y), max(nivel - .8, 0.)).rgb;
  float a = textureLod(titulo, (p - cajaTitulo.xy) / cajaTitulo.zw, nivel).r;
  return mix(c, pluma, a);
}
float rotulo(vec2 p) { vec2 u = (p - barra.xy) / (2. * barra.zw) + .5; return clamp(u, 0., 1.) == u ? textureLod(rotulos, u, 0.).r : 0.; }

void main() {
  vec2 p = vec2(gl_FragCoord.x / dpr, tam.y - gl_FragCoord.y / dpr);
  vec3 c = mira(p, 0.);
  float d = vidrio > .5 ? solido(p) : 1e4;
  float px = 1. / dpr;
  if (d > -px && d < 170.) {
    float lejos = max(cuerpo(p - vec2(0, 20)), 0.);
    c *= 1. - exp(-lejos / 34.) * .34 * rampa(-2., 4., d) * mix(1., rampa(10., 130., p.y), pegada);
  }
  if (d < px) {
    float a = dPanel(p), b = dBarra(p), esBarra = 1. / (1. + exp((b - a) / 5.));
    float bisel = mix(min(24., panel.w * .5), min(15., max(barra.w, 2.) * .8), esBarra);
    float x = clamp(-d / bisel, 0., 1.), y = 1. - x;
    vec2 n = vec2(0), e = vec2(.75, 0);
    if (x < 1.) { n = vec2(solido(p + e.xy) - solido(p - e.xy), solido(p + e.yx) - solido(p - e.yx)); n /= max(length(n), 1e-4); }
    // Un cuarto de círculo de vidrio: casi nada adentro, todo en el filo
    float jala = bisel * 2.9 * (1. - sqrt(max(1. - y * y, 0.)));
    float nivel = rampa(.25, 1., x) * mix(5., 3.6, esBarra);
    vec3 g = x < 1. ? vec3(mira(p - n * jala * 1.22, nivel).r, mira(p - n * jala, nivel).g, mira(p - n * jala * .8, nivel).b) : mira(p, nivel);

    vec3 v = g * ROJO * .66 + ROJO * .09;
    // En el filo pasa la luz casi sin teñir: ahí se ven los colores separados
    v = mix(v, g * vec3(1., .80, .80) + vec3(.05, .012, .014), pow(y, 3.) * .62);
    // El centro, oscuro para leer encima. No es negro: guarda algo de su color
    float centro = rampa(mix(.35, .18, esBarra), mix(1.15, .72, esBarra), -d / bisel);
    vec3 oscuro = ROJO * .062 + vec3(.012, .004, .006);
    v = mix(v, oscuro + v * .13, centro * mix(.97, .93, esBarra));

    // La luz viene de arriba a la izquierda y se inclina hacia el puntero
    vec2 hacia = luz.xy - p, foco = normalize(vec2(-.45, -.9) + hacia / (length(hacia) + 90.) * luz.z * 1.5);
    float sube = max(dot(n, foco), 0.), baja = max(dot(n, -foco), 0.);
    float cerca = exp(-dot(hacia, hacia) / 26000.) * luz.z;
    float filo = rampa(1.9, .3, abs(d + 1.2));
    v += vec3(1., .82, .80) * filo * (.17 + .68 * sube * sube + .40 * baja * baja + .5 * cerca);
    v += vec3(1., .30, .28) * pow(y, 2.) * (.05 + .22 * sube * sube + .10 * baja * baja + .16 * cerca);
    v += vec3(1., .74, .70) * rampa(.5, .0, abs(x - .30) * 3.2) * pow(sube, 6.) * .16;

    // Pegada, es la misma pieza negra del notch y se vuelve vidrio al bajar
    float negro = max(rampa(16., -4., dMuesca(p)), pegada * rampa(78., 30., p.y));
    v = mix(v, vec3(0), negro);
    c = mix(c, v, rampa(px * .6, -px * .6, d));
  }

  if (vidrio > .5 && barra.w > 1.) {
    // La pastilla del filtro: quieta es un velo; al viajar se levanta y es una lente
    vec4 q = pastilla + vec4(0, 0, 7. * alza, 6. * alza);
    float l = caja(p, q, q.w), dentro = rampa(px * .6, -px * .6, l);
    vec2 r = p;
    if (dentro > 0.) {
      float f = clamp(-l / 13., 0., 1.), g = 1. - f;
      vec2 n = vec2(caja(p + vec2(.5, 0), q, q.w) - caja(p - vec2(.5, 0), q, q.w), caja(p + vec2(0, .5), q, q.w) - caja(p - vec2(0, .5), q, q.w));
      n /= max(length(n), 1e-4);
      r = mix(p, q.xy + (p - q.xy) / 1.16, alza) - n * alza * 24. * (1. - sqrt(max(1. - g * g, 0.)));
      vec3 lente = mix(c, vec3(1), .27 - .13 * alza);
      if (alza > .01) {
        vec3 atras = vec3(mira(r - n * 5., 1.).r, mira(r, 1.).g, mira(r + n * 5., 1.).b);
        lente = mix(lente, lente * .8 + atras * vec3(.55, .34, .34), alza * g);
        float s = max(dot(n, vec2(-.45, -.9)), 0.), h = max(dot(n, vec2(.45, .9)), 0.);
        lente += alza * vec3(1., .90, .88) * (rampa(1.8, .3, abs(l + 1.1)) * (.25 + .75 * s * s + .45 * h * h) + g * g * .12);
      }
      c = mix(c, lente, dentro);
    }
    float letra = dentro > 0. && alza > .01 ? mix(rotulo(p), rotulo(r), dentro) : rotulo(p);
    c = mix(c, vec3(1), letra * rampa(.0, -2., dBarra(p) * (1. - dentro) - 2. * dentro));
  }
  c += (azar(gl_FragCoord.xy) - .5) / 200.;
  sale = vec4(c, 1);
}`

/** Arma el dibujante, o nada si este navegador no puede. */
export async function sopla(lienzo: HTMLCanvasElement) {
  const gl = lienzo.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false })
  if (!gl) return null
  const luego = gl.getExtension('KHR_parallel_shader_compile')
  const compila = (tipo: number, texto: string) => { const s = gl.createShader(tipo)!; gl.shaderSource(s, texto); gl.compileShader(s); return s }
  const todo = compila(gl.VERTEX_SHADER, '#version 300 es\nvoid main() { gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.); }')
  const programas = [TINTA, VIDRIO].map((texto) => { const p = gl.createProgram()!; gl.attachShader(p, todo); gl.attachShader(p, compila(gl.FRAGMENT_SHADER, texto)); gl.linkProgram(p); return p })
  // Se compila aparte, sin trabar la página
  if (luego) while (!gl.isContextLost() && programas.some((p) => !gl.getProgramParameter(p, luego.COMPLETION_STATUS_KHR))) await new Promise((r) => setTimeout(r, 12))
  if (gl.isContextLost()) return null
  if (programas.some((p) => !gl.getProgramParameter(p, gl.LINK_STATUS))) { console.warn(programas.map((p) => gl.getProgramInfoLog(p)).join('\n'), gl.getAttachedShaders(programas[1])!.map((s) => gl.getShaderInfoLog(s)).join('\n')); return null }
  const donde = programas.map((p) => { const m: Record<string, WebGLUniformLocation | null> = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const k = gl.getActiveUniform(p, i)!.name; m[k] = gl.getUniformLocation(p, k) } return m })
  gl.bindVertexArray(gl.createVertexArray())

  const textura = (mips: boolean) => {
    const t = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]))
    return t
  }
  const tinta = textura(true), titulo = textura(true), rotulos = textura(false), marco = gl.createFramebuffer()
  let W = 1, H = 1, dpr = 1, tw = 1, th = 1, cajaTitulo: Caja = [0, 0, 1, 1], fondo = [0.16, 0, 0], pluma = [1, 1, 1]

  return {
    gl,
    talla(ancho: number, alto: number, escala: number) {
      W = ancho; H = alto; dpr = escala
      lienzo.width = Math.round(W * dpr); lienzo.height = Math.round(H * dpr)
      tw = Math.max(16, Math.round(W / 2.5)); th = Math.max(16, Math.round(H / 2.5))
      gl.bindTexture(gl.TEXTURE_2D, tinta)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, tw, th, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
      gl.bindFramebuffer(gl.FRAMEBUFFER, marco)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tinta, 0)
    },
    colores(a: number[], b: number[]) { fondo = a; pluma = b },
    /** Letras blancas sobre negro; «en» es su lugar en la escena */
    ponTitulo(c: HTMLCanvasElement, en: Caja) { gl.bindTexture(gl.TEXTURE_2D, titulo); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); cajaTitulo = en },
    ponRotulos(c: HTMLCanvasElement) { gl.bindTexture(gl.TEXTURE_2D, rotulos); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c) },
    pinta(q: Cuadro, conTinta = true) {
      let u = donde[0]
      if (conTinta) {
        gl.useProgram(programas[0]); gl.bindFramebuffer(gl.FRAMEBUFFER, marco); gl.viewport(0, 0, tw, th)
        gl.uniform2f(u.tam, W, H); gl.uniform2f(u.celdas, tw, th); gl.uniform3fv(u.fondo, fondo); gl.uniform1f(u.t, q.t); gl.uniform1f(u.noche, q.noche)
        gl.drawArrays(gl.TRIANGLES, 0, 3)
        gl.bindTexture(gl.TEXTURE_2D, tinta); gl.generateMipmap(gl.TEXTURE_2D)
      }
      u = donde[1]
      gl.useProgram(programas[1]); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, lienzo.width, lienzo.height)
      ;[tinta, titulo, rotulos].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t) })
      gl.activeTexture(gl.TEXTURE0)
      gl.uniform1i(u.tinta, 0); gl.uniform1i(u.titulo, 1); gl.uniform1i(u.rotulos, 2)
      gl.uniform2f(u.tam, W, H); gl.uniform1f(u.dpr, dpr)
      gl.uniform4fv(u.panel, q.panel); gl.uniform4fv(u.barra, q.barra); gl.uniform4fv(u.muesca, q.muesca); gl.uniform4fv(u.pastilla, q.pastilla); gl.uniform4fv(u.cajaTitulo, cajaTitulo)
      gl.uniform1f(u.radio, q.radio); gl.uniform1f(u.pegada, q.pegada); gl.uniform1f(u.cuello, q.cuello); gl.uniform1f(u.alza, q.alza); gl.uniform1f(u.vidrio, q.vidrio)
      gl.uniform3fv(u.luz, q.luz); gl.uniform3fv(u.pluma, pluma)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
  }
}
export type Vidrio = NonNullable<Awaited<ReturnType<typeof sopla>>>
