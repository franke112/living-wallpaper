#version 440
// All out, every frame, at Betelgeuse: the stars far off, the supergiant from its kept texture, and the dust from another, which slides a little faster
// because it is nearer.
layout(location=0) in vec2 qt_TexCoord0; layout(location=0) out vec4 ut;
layout(std140, binding=0) uniform buf {
    mat4 qt_Matrix; float qt_Opacity; float korn; vec2 duk; vec2 drift; vec4 film_; vec4 rect; vec4 rect2; vec4 stjarnor;
};
layout(binding=1) uniform sampler2D klot;
layout(binding=2) uniform sampler2D stoft;
#include "noise.glsl"
#include "film.glsl"
vec3 stjarnfalt(vec2 p){
    const float R = 74.; vec2 q = p/R, cell = floor(q); vec3 h = h33(vec3(cell, 17.)); if (h.z > stjarnor.z) return vec3(0.);
    vec2 pos = (cell + .06 + .88*h.xy)*R; vec2 d = p - pos; float r2 = dot(d, d); if (r2 > 14.) return vec3(0.);
    vec3 k = h33(vec3(cell, 61.)); float m = k.x*k.x; float ljus = .0022 + stjarnor.w*.55*m*m*m + (k.y > .965 ? stjarnor.w*(k.y - .965)*13. : 0.);
    vec3 f = k.z < .5 ? mix(vec3(1., .72, .48), vec3(1., .92, .84), k.z*2.) : mix(vec3(1., .92, .84), vec3(.70, .80, 1.), k.z*2. - 1.);
    return f*ljus*exp(-r2/1.28);
}
vec4 lager(sampler2D s, vec2 p, vec4 r){ vec2 uv = (p - r.xy)/r.zw; return uv.x <= 0. || uv.y <= 0. || uv.x >= 1. || uv.y >= 1. ? vec4(0.) : textureLod(s, uv, 0.); }
void main(){
    vec2 p = qt_TexCoord0*duk; vec4 k = lager(klot, p - drift, rect); vec3 c = vec3(0.);
    if (k.a < 1.) c = stjarnfalt(p - stjarnor.xy);
    c = c*(1. - k.a) + k.rgb;
    vec4 s = lager(stoft, p - drift*1.35, rect2);
    c = c*exp(-s.a*vec3(.72, 1.0, 1.3)) + s.rgb;
    ut = vec4(srgb(film(c, film_)) + dither(floor(gl_FragCoord.xy), korn), 1.)*qt_Opacity;
}
