#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// Pass 7: thick air is never even. Banks of fog (or showers of snow) that drift past, lower and denser over the water. A small picture of the frame, two halves on top of each other:
// upper half: r, g, b = how much of the banks' air (optical depth) lies in front of 350, 900 and 1600 m, a = how light that air is. Lower half: the halos of the town's lamps. final.frag puts them in the picture.
layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix; float qt_Opacity; float mist; vec4 cam; vec4 bank; vec4 bankB; vec2 camXY; vec2 drift; float age; float halo; vec4 rTown;       // mist: 1/m, the mean of the banks. bank: thinnest, densest, extra low over the water, its height m. bankB: height m where it begins to thin, where only bankB.z is left, light
};
layout(binding = 1) uniform sampler2D cnoise;
layout(binding = 2) uniform sampler2D lampT;
#include "view.glsl"
vec4 n3(sampler2D t, vec3 p) {
    float z = fract(p.z)*64. - .5, i = floor(z); vec2 l = fract(p.xy)*128. + 1.; float a = mod(i + 64., 64.), b = mod(i + 65., 64.);
    return mix(textureLod(t, (vec2(mod(a, 8.), floor(a/8.))*130. + l)/1040., 0.), textureLod(t, (vec2(mod(b, 8.), floor(b/8.))*130. + l)/1040., 0.), z - i);
}
void main() {
    vec2 h = vec2(qt_TexCoord0.x, fract(qt_TexCoord0.y*2.)), px = h*vec2(3840., 2160.);
    if (qt_TexCoord0.y > .5) {
        if (halo <= 0.) { fragColor = vec4(0.); return; } vec2 q = (px - rTown.xy)/rTown.zw, e = 7./rTown.zw; if (any(lessThan(q, vec2(-.06))) || any(greaterThan(q, vec2(1.06)))) { fragColor = vec4(0.); return; }
        vec3 s = vec3(0.); float w = 0.; for (int j = -5; j <= 5; j++) for (int i = -5; i <= 5; i++) { vec2 o = vec2(i, j); float r = length(o); if (r > 5.6) continue; float g = exp(-r*.95)*smoothstep(5.8, 3.6, r); vec2 u = q + o*e; w += g; if (all(greaterThan(u, vec2(0.))) && all(lessThan(u, vec2(1.)))) s += g*textureLod(lampT, u, 0.).rgb; }
        fragColor = vec4(s/w*halo, 1.); return;
    }
    vec3 d = rayAt(px, cam); float od = 0., s = 0., lw = 0., lm = 0.; vec3 o = vec3(0.);
    for (int k = 0; k < 20; k++) {
        float ds = k < 5 ? 70. : k < 11 ? 91.667 : k < 17 ? 116.667 : 300., m = s + ds*.5, z = cam.w + d.z*m; s += ds;
        vec2 P = camXY + d.xy*m - drift; float zz = max(z, 0.); vec2 w = n3(cnoise, vec3(P/8192., zz/2400. + age)).gb - .5;      // bends the banks: no outline follows the noise's own squares
        float n = n3(cnoise, vec3((P + w*500.)/4096., zz/900. + age*3.)).b*.62 + n3(cnoise, vec3((P.yx + w.yx*300.)/2048., zz/520. + age*4.)).b*.38, b = smoothstep(.36, .64, n);
        float wisp = n3(cnoise, vec3((P - w.yx*420.)/vec2(1024., 1170.29), zz/90. + age*9.)).b; b = clamp(b + (wisp - .5)*1.5*(1. - abs(2.*b - 1.)*.6), 0., 1.);      // the edges of the banks are torn: wisps of a hundred metres
        float r = mix(bank.x, bank.y, b)*mix(1., bankB.z, smoothstep(bankB.x, bankB.y, z)) + bank.z*exp(-zz/bank.w)*(.55 + .9*b); od += r*mist*ds;
        float t = exp(-od*1.3)*ds; lw += t; lm += t*b; if (k == 4) o.r = od; if (k == 10) o.g = od; if (k == 16) o.b = od;
    }
    fragColor = vec4(o, 1. - bankB.w*(lm/lw - .5));                                      // thin air lets more light down from above
}
