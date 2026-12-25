#version 440
// Small things over the finished picture: kind 0 the cloth of a flag on its (baked) pole, kind 1 a gull. Drawn in px of the 3840x2160 frame.
layout(location=0) in vec2 qt_TexCoord0;
layout(location=0) out vec4 fragColor;
layout(std140, binding=0) uniform buf {
    mat4 qt_Matrix; float qt_Opacity; float kind; float beat; float lift; float fly; vec2 size; vec2 cloth; vec2 at; vec3 tint; vec3 balance; vec4 curve; vec4 colour;
};      // size: the quad.  cloth: flag (signed reach to the side, height), gull (half span, -).  at: the pole's top or the bird in the quad.  tint: the light on it.  fly: 0 hangs .. 1 stands out
#include "film.glsl"
void main() {
    vec2 p = qt_TexCoord0*size - at; float a; vec3 albedo;
    if (kind < .5) {
        float u = p.x/cloth.x, H = cloth.y;
        if (u < 0. || u > 1.1) discard;
        float w = u*7. - beat, down = (1. - fly)*u*H*1.3, wave = sin(w)*u*H*.14*(.4 + fly);
        float v = (p.y - down - wave)/H;
        a = clamp(v*H + .5, 0., 1.)*clamp((1. - v)*H + .5, 0., 1.)*clamp((1. - u)*abs(cloth.x) + .5, 0., 1.);
        float cross_ = max(clamp((.09 - abs(u - .375))*abs(cloth.x) + .5, 0., 1.), clamp((.11 - abs(v - .5))*H + .5, 0., 1.));
        albedo = mix(vec3(.02, .13, .34), vec3(.62, .45, .03), cross_)*(.75 + .2*cos(w)*u);
    } else {
        float hw = cloth.x, x = abs(p.x)/hw, h1 = (.45*lift + .12)*hw, h2 = lift*hw;
        float y = x < .45 ? h1*x/.45 : mix(h1, h2, (x - .45)/.55), thick = mix(.17, .045, x)*hw;
        a = clamp(thick - abs(p.y + y) + .5, 0., 1.)*smoothstep(1., .9, x);
        a = max(a, clamp((1. - length(p/vec2(.20, .17)/hw))*.17*hw + .5, 0., 1.));
        albedo = vec3(mix(.14, .05, smoothstep(.6, .85, x)));                        // against the sky a gull is a dark shape, the tips darkest
    }
    if (a <= .002) discard;
    vec3 c = calm(srgb(film(albedo*tint*balance, curve)), colour);
    fragColor = vec4(c*a, a)*qt_Opacity;
}
