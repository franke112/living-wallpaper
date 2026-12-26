#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// Pass 4d: spring and autumn: the same picture with bare trees and with leaves, mixed (light already multiplied by its coverage, so both may be mixed as they are). k: share of the leaves, share of the green grass, which comes long before them and stays long after
layout(std140, binding = 0) uniform buf { mat4 qt_Matrix; float qt_Opacity; vec2 k; vec3 grass; };      // grass: the summer's grass over the winter's (tools/oneplace.py prints it); 1 for the picture of what stands where
layout(binding = 1) uniform sampler2D bare;
layout(binding = 2) uniform sampler2D leafy;
layout(binding = 3) uniform sampler2D bareM;
layout(binding = 4) uniform sampler2D leafyM;
bool ground(sampler2D m, ivec2 p) { int c = int(texelFetch(m, p, 0).g*255. + .5); return c == 3 || c == 12; }
void main() { ivec2 p = ivec2(qt_TexCoord0*vec2(textureSize(bare, 0))); bool g = ground(bareM, p), h = ground(leafyM, p); int c = int(texelFetch(bareM, p, 0).g*255. + .5); vec4 b = texelFetch(bare, p, 0); float both = g && h ? 1. : 0., dry = g && !h ? 1. : 0.;
    if (c == 3 || c == 4 || c == 13) {                                                // where grass meets scrub the green fades out: a border one pixel wide drew a line round every bush in April
        float s = 0., n = 0., all = 0.; for (int i = 0; i < 24; i++) { float a = float(i)*2.39996, r = 1.6*sqrt(float(i) + .5); vec2 o = vec2(cos(a), sin(a)*.7)*r; ivec2 q = clamp(p + ivec2(round(o)), ivec2(0), textureSize(bareM, 0) - 1); int e = int(texelFetch(bareM, q, 0).g*255. + .5); if (e != 3 && e != 4 && e != 12 && e != 13) continue; all += 1.; bool x = ground(bareM, q); n += x ? 1. : 0.; s += x && ground(leafyM, q) ? 1. : 0.; }
        n /= max(all, 1.); s /= max(all, 1.); dry = n; both = h ? s : 0.; }
    b.rgb *= mix(vec3(1.), grass, k.y*dry*(1. - both)); fragColor = mix(b, texelFetch(leafy, p, 0), mix(k.x, k.y, both)); }      // under a bush that is not yet in leaf the grass is as green as beside it
