#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// Made once: 128x128x64 noise that repeats in all three directions, laid out as 8x8 pictures with a border of one pixel (1040x1040).
// r: billows (Perlin-Worley), g: small billows for the edges, b: soft large fbm, a: fine wisps
layout(std140, binding = 0) uniform buf { mat4 qt_Matrix; float qt_Opacity; };
uint uh(ivec3 c, int s) { uint h = uint(c.x + c.y*131 + c.z*17161 + s*7919 + 1)*374761393u; h ^= h >> 13; h *= 1274126177u; h ^= h >> 16; h *= 2246822519u; return h ^ (h >> 15); }
vec3 r3(ivec3 c, int s) { uint h = uh(c, s); return vec3(float(h & 1023u), float((h >> 10) & 1023u), float((h >> 20) & 1023u))/1023.; }
float perlin(vec3 p, int n, int s) {
    ivec3 i = ivec3(floor(p)); vec3 f = fract(p), w = f*f*f*(f*(f*6. - 15.) + 10.); float v[8];
    for (int k = 0; k < 8; k++) { ivec3 o = ivec3(k & 1, (k >> 1) & 1, k >> 2); v[k] = dot(r3((i + o + n*4) % n, s)*2. - 1., f - vec3(o)); }
    return mix(mix(mix(v[0], v[1], w.x), mix(v[2], v[3], w.x), w.y), mix(mix(v[4], v[5], w.x), mix(v[6], v[7], w.x), w.y), w.z);
}
float worley(vec3 p, int n, int s) { ivec3 i = ivec3(floor(p)); vec3 f = fract(p); float m = 1.; for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) for (int z = -1; z < 2; z++) { ivec3 o = ivec3(x, y, z); vec3 d = vec3(o) + r3((i + o + n*4) % n, s) - f; m = min(m, dot(d, d)); } return 1. - min(1., sqrt(m)); }
float pf(vec3 p, int n, int s) { float a = .5, v = 0.; for (int k = 0; k < 5; k++) { v += a*perlin(p*float(n), n, s + k); n *= 2; a *= .5; } return v; }
void main() {
    vec2 px = floor(qt_TexCoord0*1040.); ivec2 t = ivec2(px/130.); vec2 l = mod(px - vec2(t)*130. - 1. + 128., 128.); vec3 p = vec3((l + .5)/128., (float(t.y*8 + t.x) + .5)/64.);
    float w1 = worley(p*4., 4, 11)*.625 + worley(p*8., 8, 12)*.25 + worley(p*16., 16, 13)*.125, w2 = worley(p*8., 8, 21)*.55 + worley(p*16., 16, 22)*.3 + worley(p*32., 32, 23)*.15;
    float pe = clamp(pf(p, 4, 31)*1.1 + .5, 0., 1.);
    fragColor = vec4(clamp((pe - (w1 - 1.))/(1. - (w1 - 1.)), 0., 1.), w2, clamp(pf(p, 4, 41)*1.15 + .5, 0., 1.), clamp(pf(p, 8, 51)*1.2 + .5, 0., 1.));
}
