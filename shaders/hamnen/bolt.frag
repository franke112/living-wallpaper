#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// A bolt of lightning from the cloud to the sea behind the bridge: a line that breaks off again and again in ever smaller pieces, and thinner branches. Added to the picture (a = 0), behind the town.
layout(std140, binding = 0) uniform buf { mat4 qt_Matrix; float qt_Opacity; float power; float seed; vec4 box; vec4 rTown; vec4 rBridge; };
layout(binding = 1) uniform sampler2D townS;
layout(binding = 2) uniform sampler2D bridgeS;
float h1(float n) { return fract(sin(n*127.1 + 11.7)*43758.5453); }
float jag(float y, float s) { float r = 0., a = 210., c = 340.; for (int i = 0; i < 8; i++) { float u = y/c + s*(1. + float(i)*.37), k = floor(u); r += a*(mix(h1(k + s*7.), h1(k + 1. + s*7.), u - k) - .5); a *= .54; c *= .5; s += 3.71; } return r; }
float behind(sampler2D t, vec4 r, vec2 p) { vec2 q = (p - r.xy)/r.zw; return all(greaterThan(q, vec2(0.))) && all(lessThan(q, vec2(1.))) ? 1. - texture(t, q).r : 1.; }
float line(float x, float y, float s, float lean, float from) { float a = jag(y, s) + lean*(y - from), b = jag(y + 1.5, s) + lean*(y + 1.5 - from), k = (b - a)/1.5; return abs(x - a)/sqrt(1. + k*k); }
void main() {
    vec2 p = qt_TexCoord0*box.zw; float x = p.x - box.z*.5, y = p.y, v = qt_TexCoord0.y, x0 = jag(box.w, seed), d = line(x + x0, y, seed, 0., 0.);      // it hits the sea in the middle of the box
    float g = exp(-d*d*.16)*3.2 + .42*exp(-d/5.5) + .11*exp(-d/38.) + .035*exp(-d/150.);
    for (int i = 0; i < 6; i++) {
        float s = seed + 5.3*float(i + 1), y0 = box.w*(.10 + .62*h1(s)), len = box.w*(.12 + .34*h1(s + 1.)), t = (y - y0)/len; if (t < -.02 || t > 1.) continue;
        float lean = (h1(s + 2.) < .5 ? -1. : 1.)*(.35 + .75*h1(s + 3.)), at = jag(y0, seed) - x0, e = line(x - at + jag(y0, s), y, s, lean, y0), w = (1. - t)*smoothstep(-.02, .0, t)*(.55 + .5*h1(s + 4.)); g += w*(exp(-e*e*.45)*1.3 + .22*exp(-e/4.) + .03*exp(-e/28.));
    }
    g *= power*smoothstep(0., .16, v)*smoothstep(0., .06, qt_TexCoord0.x)*smoothstep(1., .94, qt_TexCoord0.x); if (g < .002) { fragColor = vec4(0.); return; }
    p += box.xy; g *= behind(townS, rTown, p)*behind(bridgeS, rBridge, p); fragColor = vec4(1. - exp(-g*vec3(.86, .92, 1.35)), 0.)*qt_Opacity;
}
