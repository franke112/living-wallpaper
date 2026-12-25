#version 440
// All out, every frame: the five kept layers of the Trapezium (rymd-orion-lager.frag) over each other, each sliding as far as its distance says, with the
// background stars behind the gas and the five hot stars in front.
layout(location=0) in vec2 qt_TexCoord0; layout(location=0) out vec4 ut;
layout(std140, binding=0) uniform buf {
    mat4 qt_Matrix; float qt_Opacity; float korn; float halv; vec2 duk; vec2 drift; vec4 stjarnor; vec4 film_; vec4 sken; vec3 farg;
    vec4 p0; vec4 p1; vec4 p2; vec4 p3; vec4 p4;
};
layout(binding=1) uniform sampler2D l0;
layout(binding=2) uniform sampler2D l1;
layout(binding=3) uniform sampler2D l2;
layout(binding=4) uniform sampler2D l3;
layout(binding=5) uniform sampler2D l4;
#include "noise.glsl"
#include "film.glsl"
#include "gas.glsl"
vec3 stjarnfalt(vec2 p){
    const float R = 74.; vec2 q = p/R, cell = floor(q); vec3 h = h33(vec3(cell, 17.)); if (h.z > stjarnor.z) return vec3(0.);
    vec2 pos = (cell + .06 + .88*h.xy)*R; vec2 d = p - pos; float r2 = dot(d, d); if (r2 > 14.) return vec3(0.);
    vec3 k = h33(vec3(cell, 61.)); float m = k.x*k.x; float ljus = .0022 + stjarnor.w*.55*m*m*m + (k.y > .965 ? stjarnor.w*(k.y - .965)*13. : 0.);
    vec3 f = k.z < .5 ? mix(vec3(1., .72, .48), vec3(1., .92, .84), k.z*2.) : mix(vec3(1., .92, .84), vec3(.70, .80, 1.), k.z*2. - 1.);
    return f*ljus*exp(-r2/1.28);
}
vec3 punkt(vec2 p, vec4 s){
    vec2 d = p - s.xy; float r2 = dot(d, d), lang = s.w*(s.z > 10. ? 300. : 200.); if (r2 > lang*lang) return vec3(0.);
    float r = sqrt(r2), g = s.w*s.w;
    return farg*(s.z*exp(-r2/(2.*g)) + s.z*.012*exp(-r/(s.w*5.)) + s.z*s.z*.00018*exp(-r/(s.w*40.)));
}
vec2 lage(vec2 p, float k){ return (p - .5*duk - drift*k)/(2.*halv*vec2(1., .5625)) + .5; }
vec3 over(vec3 c, vec4 l){ return c*(1. - l.a) + l.rgb; }
void main(){
    vec2 p = qt_TexCoord0*duk;
    vec4 a = texture(l0, lage(p, .20));
    vec3 c = a.rgb + stjarnfalt(p - stjarnor.xy)*clamp(1. - a.g*12., .25, 1.);
    c = over(c, texture(l1, lage(p, .36)));
    c = over(c, texture(l2, lage(p, .52)));
    vec2 q3 = lage(p, .62); vec4 s = texture(l3, q3); c = over(c, s);
    c = over(c, texture(l4, lage(p, 1.)));
    c = gaston(c);
    c += punkt(p, p0) + punkt(p, p1) + punkt(p, p2) + punkt(p, p3) + punkt(p, p4);
    ut = vec4(srgb(film(c, film_)) + dither(floor(gl_FragCoord.xy), korn), 1.)*qt_Opacity;
}
