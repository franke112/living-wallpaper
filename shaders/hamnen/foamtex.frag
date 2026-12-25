#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// Made once, 1024x1024 with mipmaps, repeats: the pattern of sea foam. r: how much foam must lie here before it shows (0 at the walls between the bubbles, 1 in the middle of the holes), g: lumps in thick foam, b: the same as r but finer, a: soft patches
layout(std140, binding = 0) uniform buf { mat4 qt_Matrix; float qt_Opacity; };
vec2 h2(ivec2 c, int n, int s) { c = (c % n + n) % n; uint h = uint(c.x + c.y*773 + s*7919 + 1)*374761393u; h ^= h >> 13; h *= 1274126177u; h ^= h >> 16; h *= 2246822519u; h ^= h >> 15; return vec2(float(h & 65535u), float(h >> 16))/65535.; }
float soft(vec2 p, int n, int s) { p *= float(n); ivec2 i = ivec2(floor(p)); vec2 f = fract(p); f = f*f*f*(f*(f*6. - 15.) + 10.); return mix(mix(h2(i, n, s).x, h2(i + ivec2(1, 0), n, s).x, f.x), mix(h2(i + ivec2(0, 1), n, s).x, h2(i + ivec2(1, 1), n, s).x, f.x), f.y); }
float fbm(vec2 p, int n, int s) { return soft(p, n, s)*.5 + soft(p, n*2, s + 1)*.27 + soft(p, n*4, s + 2)*.15 + soft(p, n*8, s + 3)*.08; }
float share(float x) { x = clamp(x, -3., 3.); return .5 + .5*tanh(.8*x + .036*x*x*x); }      // of a normal distribution: foam of thickness a covers a of the water
float wall(vec2 p, int n, int s) {      // 0 on the wall between two cells, about 1 in the middle of a cell
    p *= float(n); ivec2 i = ivec2(floor(p)); vec2 f = fract(p); float a = 9., b = 9.;
    for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 d = vec2(x, y) + h2(i + ivec2(x, y), n, s) - f; float l = dot(d, d); if (l < a) { b = a; a = l; } else b = min(b, l); }
    return clamp((sqrt(b) - sqrt(a))*1.25, 0., 1.);
}
void main() {
    vec2 p = qt_TexCoord0, w = vec2(fbm(p, 12, 1), fbm(p, 12, 9)) - .5, q = p + w*.055, q2 = p + w*.03 + (vec2(soft(p, 60, 21), soft(p, 60, 22)) - .5)*.012;
    float big = fbm(p + w*.05, 5, 31), a = wall(q, 15, 41), b = wall(q2, 38, 42), c = wall(q2, 90, 43), r = a*.42 + b*.30 + c*.16 + (big - .5)*.45 + .10, r2 = b*.40 + c*.34 + (big - .5)*.40 + .12;
    fragColor = vec4(share((r - .39)/.165), clamp(.5 + (fbm(q2, 40, 51) - .5)*1.6 - .25*c, 0., 1.), share((r2 - .364)/.155), big);
}
