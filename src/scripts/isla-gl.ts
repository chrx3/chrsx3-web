/* Los tres programas de la isla. Todo se dibuja a la resolución del pixel art y el
   navegador lo amplía sin suavizar.
   1. SUELO  marcha por cada píxel desde lo más alto de la isla hasta el mar.
   2. MODELO marcha por un volumen 3D, como VoxelPainter.kt en la app.
   3. FINAL  junta las capas, mueve el agua y traza los contornos. */

export const CUADRO = `#version 300 es
in vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`

const COMUN = `
precision highp float; precision highp int;
precision highp sampler2D; precision highp usampler3D;
uniform vec2 tam;      // tamaño del lienzo en píxeles de arte
uniform vec2 centro;   // dónde cae el centro del mundo
uniform vec2 giro;     // coseno y seno
uniform float pitch, sube, alza; // alza: lo que falta para que la isla termine de salir del mar
const float LEJOS = 2600.;
int azar(int a, int b) { int h = a * 374761393 + b * 668265263; h = (h ^ int(uint(h) >> 13)) * 1274126177; return int(uint(h) >> 16) & 15; }
vec2 parte16(float n) { float v = clamp(n / LEJOS + .5, 0., 1.) * 65535.; float a = floor(v / 256.); return vec2(a, floor(v - a * 256.)) / 255.; }
`

export const SUELO = `#version 300 es
${COMUN}
uniform sampler2D colores, altura, filo, muro, orilla;
uniform vec3 borde, cresta, ribera[4];
uniform float medioA, medioB;
layout(location = 0) out vec4 color;
layout(location = 1) out vec4 linea;
layout(location = 2) out vec4 id;   // objeto, parte, cercanía en dos bytes

ivec2 celda(float a, float v) { return ivec2(floor((a + medioA) * 2.), floor((v + medioB) * 2.)); }
bool dentro(ivec2 c) { ivec2 t = textureSize(altura, 0); return c.x >= 0 && c.y >= 0 && c.x < t.x && c.y < t.y; }
int crudo(ivec2 c) { return dentro(c) ? int(texelFetch(altura, c, 0).r * 255. + .5) : 0; }
int alto(int v) { return v == 0 ? -20 : max(-20, (v & 127) - 64 + int(alza)); }
vec2 suelo(vec2 q, float z) { float lejos = (q.y + z * sube) / pitch; return vec2(q.x * giro.x + lejos * giro.y, -q.x * giro.y + lejos * giro.x); }
int cascada(float a, int depth, int total) {
  int todo = 0;
  for (int f = 0; f < 4; f++) {
    int at = int(mod(float(depth - f * 3 + azar(int(floor(a / 2.)), 1)), 12.));
    todo |= ((depth > total - 3 || at < 3) ? 0 : at < 7 ? 1 : 2) << (3 * f);
  }
  return todo;
}
vec3 codigo(int c) { return vec3(float(c & 255), float((c >> 8) & 255), 0.) / 255.; }

void main() {
  vec2 q = vec2(gl_FragCoord.x, tam.y - gl_FragCoord.y) - centro;
  int antes = -20, h = -20, z = 26, v = 0;
  ivec2 c = ivec2(0); vec2 g = vec2(0);
  for (; z >= -20; z--) {
    g = suelo(q, float(z)); c = celda(g.x, g.y); v = crudo(c); h = alto(v);
    if (h >= z) break;
    antes = h;
  }
  float lejos = (q.y + float(z) * sube) / pitch;
  float cerca = lejos * sube / pitch + float(z);
  gl_FragDepth = clamp(.5 - cerca / LEJOS, 0., 1.);
  linea = vec4(0.);
  if (h <= -20) { // mar: el código de la orilla, o cero si es mar abierto o la isla aún no sale
    color = vec4(v == 0 && alza > -1. && dentro(c) ? texelFetch(colores, c, 0).rgb : vec3(0.), 1.);
    id = vec4(253. / 255., 0., parte16(cerca)); return;
  }
  bool dulce = v >= 128;
  int hondo = h - z, real = h - int(alza);
  vec3 tinta = texelFetch(colores, c, 0).rgb;
  // el código del agua viene en RGB como 0x00HHLL: G alto, B bajo
  int agua = int(tinta.b * 255. + .5) | (int(tinta.g * 255. + .5) << 8);
  float sombra = 1.08 - .13 * (q.x / 210. + 1.);
  if (hondo > 0) {
    int previo = antes - int(alza);
    if (dulce) { color = vec4(codigo(h - antes < 8 ? agua : cascada(g.x, hondo, h - antes)), 1.); id = vec4(254. / 255., 0., parte16(cerca)); return; }
    vec3 f = texelFetch(filo, c, 0).rgb * 255. + .5;
    int along = max(0, (int(f.r) << 16 | int(f.g) << 8 | int(f.b)) - 1);
    ivec2 en = ivec2(along, min(hondo, 46));
    if (real >= 26) tinta = texelFetch(muro, en, 0).rgb;
    else if (previo == -4) tinta = ribera[min(hondo, 4) - 1] * sombra;
    else tinta = texelFetch(orilla, en, 0).rgb * sombra;
  } else if (dulce) {
    color = vec4(codigo(agua), 1.); id = vec4(254. / 255., 0., parte16(cerca)); return;
  } else if (real >= 26) { // el filo de la colina contra lo que queda detrás
    vec2 s1 = suelo(q - vec2(0., 1.), float(z)), s2 = suelo(q - vec2(0., 2.), float(z));
    if (alto(crudo(celda(s1.x, s1.y))) < h) tinta = borde; else if (alto(crudo(celda(s2.x, s2.y))) < h) tinta = cresta;
  }
  color = vec4(min(tinta, 1.), 1.);
  id = vec4(0., 0., parte16(cerca));
}`

export const CAJA = `#version 300 es
in vec2 p; uniform vec4 marco; uniform vec2 tam;
void main() { vec2 q = mix(marco.xy, marco.zw, p * .5 + .5); gl_Position = vec4(q.x / tam.x * 2. - 1., 1. - q.y / tam.y * 2., 0., 1.); }`

export const MODELO = `#version 300 es
${COMUN}
uniform usampler3D volumen;
uniform sampler2D paleta;   // x: luz, base, sombra, línea · y: material · a: 1 si es fijo; columna 4: parte
uniform vec2 rumbo, eje;    // giro propio; pivote dentro del volumen
uniform vec3 lugar;         // columna, fondo y altura en la que se apoya
uniform float objeto;
layout(location = 0) out vec4 color;
layout(location = 1) out vec4 linea;
layout(location = 2) out vec4 id;
void main() {
  ivec3 t = textureSize(volumen, 0);
  float paso = sube / pitch;
  float u = gl_FragCoord.x - centro.x - lugar.x;
  float vb = (tam.y - gl_FragCoord.y - centro.y + lugar.z * sube) / pitch - lugar.y;
  vec2 a = vec2(u * rumbo.x + vb * rumbo.y, -u * rumbo.y + vb * rumbo.x) + eje;
  vec2 s = rumbo.yx * paso;
  float k0 = 0., k1 = float(t.z - 1);
  for (int i = 0; i < 2; i++) {
    float lado = float(t[i]);
    if (abs(s[i]) > 1e-4) { float x = -a[i] / s[i], y = (lado - a[i]) / s[i]; k0 = max(k0, min(x, y)); k1 = min(k1, max(x, y)); }
    else if (a[i] < 0. || a[i] >= lado) discard;
  }
  if (k0 > k1) discard;
  for (int k = min(int(k1) + 1, t.z - 1); k >= int(k0); k--) {
    ivec2 x = ivec2(floor(a + float(k) * s));
    if (x.x < 0 || x.y < 0 || x.x >= t.x || x.y >= t.y) continue;
    uvec4 c = texelFetch(volumen, ivec3(x, k), 0);
    if (c.r == 0u) continue;
    if (lugar.z + float(k) < -20.) discard; // bajo el agua
    vec3 n = (vec3(c.gba) - 127.) / 127.;
    float luz = -.42 * (n.x * rumbo.x - n.y * rumbo.y) + .3 * (n.x * rumbo.y + n.y * rumbo.x) + .86 * n.z;
    int m = int(c.r) - 1, tono = luz > .66 ? 0 : luz < .02 ? 2 : 1;
    vec4 col = texelFetch(paleta, ivec2(tono, m), 0);
    color = vec4(col.rgb, 1.);
    linea = vec4(texelFetch(paleta, ivec2(3, m), 0).rgb, 1.);
    float parte = floor(texelFetch(paleta, ivec2(4, m), 0).r * 255. + .5);
    float cerca = (lugar.y + vb + float(k) * paso) * paso + lugar.z + float(k);
    id = vec4(objeto / 255., (parte + (col.a > .5 ? 128. : 0.)) / 255., parte16(cerca));
    gl_FragDepth = clamp(.5 - cerca / LEJOS, 0., 1.);
    return;
  }
  discard;
}`

/* Las matitas están de pie se mire desde donde se mire: tres briznas y su sombra */
export const MATA = `#version 300 es
${COMUN}
in vec2 p; in vec3 en; in vec3 punta, brizna, hondo;
out vec2 q; flat out vec3 c0, c1, c2; flat out float cerca;
void main() {
  float lejos = en.x * giro.y + en.y * giro.x, h = en.z + alza;
  vec2 s = centro + floor(vec2(en.x * giro.x - en.y * giro.y, lejos * pitch - floor(h * sube + .5)));
  q = (p * .5 + .5) * vec2(5., 4.);
  s += q - vec2(2., 2.);
  c0 = punta; c1 = brizna; c2 = hondo;
  cerca = lejos * sube / pitch + h;
  gl_Position = vec4(s.x / tam.x * 2. - 1., 1. - s.y / tam.y * 2., clamp(.5 - (cerca + 4.) / LEJOS, 0., 1.) * 2. - 1., 1.);
}`
export const BRIZNA = `#version 300 es
${COMUN}
in vec2 q; flat in vec3 c0, c1, c2; flat in float cerca;
layout(location = 0) out vec4 color; layout(location = 1) out vec4 linea; layout(location = 2) out vec4 id;
void main() {
  ivec2 e = ivec2(q); int u = e.x - 2;
  if ((e.y == 0 && u != 0) || (e.y == 1 && (u & 1) != 0)) discard;
  color = vec4(e.y == 3 ? c2 : u == 0 ? c0 : c1, 1.); linea = vec4(0.); id = vec4(0., 0., parte16(cerca));
}`

export const FINAL = `#version 300 es
${COMUN}
uniform sampler2D quieto, quietoL, quietoI, vivo, vivoL, vivoI, letras;
uniform vec3 dulce[8], mar[4], espuma, abierto, contorno;
uniform float t, noche;
uniform vec3 sombras[6];
out vec4 salida;

struct Px { vec3 c; vec3 l; int o; int parte; bool fijo; float n; };
Px lee(ivec2 p) {
  p = clamp(p, ivec2(0), ivec2(tam) - 1);
  vec4 a = texelFetch(quietoI, p, 0), b = texelFetch(vivoI, p, 0);
  float na = (floor(a.b * 255. + .5) * 256. + floor(a.a * 255. + .5)) / 65535., nb = (floor(b.b * 255. + .5) * 256. + floor(b.a * 255. + .5)) / 65535.;
  bool v = b.r > 0. && nb >= na - .5 / LEJOS;
  vec4 i = v ? b : a; int g = int(i.g * 255. + .5);
  vec3 c = v ? texelFetch(vivo, p, 0).rgb : texelFetch(quieto, p, 0).rgb, l = v ? texelFetch(vivoL, p, 0).rgb : texelFetch(quietoL, p, 0).rgb;
  return Px(c, l, int(i.r * 255. + .5), g & 127, g > 127, ((v ? nb : na) - .5) * LEJOS);
}
float brillo(vec3 c) { return 3. * c.r + 6. * c.g + c.b; }
/* Olas que se levantan mar adentro, llegan a la orilla y se deshacen en espuma (WorldGround.surf) */
vec3 ola(float cuadro, bool rota, int banda, float gap) {
  float tt = mod(cuadro, 16.) / 16.;
  if (gap < 2.2 + 1.1 * sin(tt * 6.2832)) return espuma;
  for (int i = 0; i < 2; i++) {
    float at = fract(tt + float(i) * .5), cresta = 3. + 21. * (1. - at);
    if (gap < cresta || gap >= cresta + 1.6 || rota) continue;
    return at > .5 ? espuma : mar[max(banda - 1, 0)];
  }
  return mar[banda];
}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec2 s = vec2(gl_FragCoord.x, tam.y - gl_FragCoord.y);
  Px a = lee(p);
  vec3 c = a.c;
  float cuadro = floor(t / .17);
  if (a.o == 253) {
    int cod = int(a.c.b * 255. + .5) | (int(a.c.g * 255. + .5) << 8);
    c = abierto;
    float gap = cod == 0 ? 99. : float(cod & 255) / 6.;
    ivec2 tl = textureSize(letras, 0);
    float dl = int(s.x) < tl.x && int(s.y) < tl.y ? texelFetch(letras, ivec2(s), 0).r * 255. / 6. : 99.;
    vec2 e = floor(s);
    if (dl < 40. && dl < gap) {
      float r = dl + (float(azar(int(e.x) / 2, int(e.y) / 2)) - 7.5) * .3;
      int banda = r < 8. ? 0 : r < 17. ? 1 : r < 27. ? 2 : r < 38. ? 3 : 4;
      bool rota = azar(int(e.x) / 6, int(e.y) / 4) >= 11;
      float tarde = floor((sin(e.x / 41. + e.y / 37.) + sin(e.y / 31. - e.x / 83.) + 2.) * 6.);
      if (banda < 4) c = ola(cuadro + tarde, rota, banda, dl);
    } else if (cod != 0) c = ola(cuadro + float((cod >> 12) & 15), ((cod >> 10) & 1) == 1, (cod >> 8) & 3, gap);
    else { // rizos sueltos en el mar abierto
      ivec2 k = ivec2(e) / ivec2(46, 18);
      int az = azar(k.x * 7 + 3, k.y * 13 + 1), edad = (int(cuadro) + azar(k.y, k.x) * 5) % 48;
      vec2 en = e - vec2(k * ivec2(46, 18)) - vec2(6 + az * 2, 4 + az / 2);
      float largo = edad < 10 ? 3. + float(min(edad, 9 - edad)) * 1.6 : 0.;
      if (en.y == 0. && en.x >= 0. && en.x < largo || en.y == 1. && en.x >= largo && en.x < largo * 1.6) c = mar[noche > .5 ? 0 : 1];
    }
  } else if (a.o == 254) {
    int cod = int(a.c.r * 255. + .5) | (int(a.c.g * 255. + .5) << 8);
    c = dulce[(cod >> (3 * (int(cuadro) & 3))) & 7];
  } else if (a.o == 0) {
    vec2 q = s - centro;
    for (int i = 0; i < 6; i++) if (sombras[i].z > 0.) {
      vec2 d = vec2(q.x - sombras[i].x - 2., q.y - sombras[i].y);
      if (length(d / vec2(1., pitch)) < sombras[i].z && abs(q.y / pitch * sube / pitch - a.n) < 3.) { c *= vec3(.62, .675, .745); break; }
    }
  }
  if (!(a.fijo && a.o > 0 && a.o < 253)) {
    bool cosa = a.o > 0 && a.o < 253; vec3 l = vec3(9.);
    for (int i = 0; i < 4; i++) {
      Px b = lee(p + ivec2(i == 0 ? 1 : i == 1 ? -1 : 0, i == 2 ? 1 : i == 3 ? -1 : 0));
      if (b.o == 0 || b.o >= 253) continue;
      float delante = b.n - a.n;
      if (!cosa || b.o != a.o) { if (delante > (cosa ? .6 : 0.)) { l = contorno; break; } continue; }
      if (!(a.parte == b.parte ? delante > 9. : delante > .6 || (delante > -.6 && b.parte > a.parte))) continue;
      if (brillo(a.l) < brillo(l)) l = a.l;
      if (!b.fijo && brillo(b.l) < brillo(l)) l = b.l;
    }
    if (l.r <= 1.) c = l;
  }
  salida = vec4(c, 1.);
}`
