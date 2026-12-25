#version 440
// The Trapezium from close by, every frame: the far wall of the Orion nebula, the Bar, and dust near the camera, three pictures that slide apart as the camera
// drifts (baked by bake/space.py), with the background stars between them and the five hot stars in front.
layout(location=0) in vec2 qt_TexCoord0; layout(location=0) out vec4 ut;
layout(std140, binding=0) uniform buf {
    mat4 qt_Matrix; float qt_Opacity; float korn; float halv; vec2 duk; vec2 drift; vec4 stjarnor; vec4 film_; vec4 sken; vec3 farg;
    vec4 p0; vec4 p1; vec4 p2; vec4 p3; vec4 p4;                                  // x, y, peak, sigma; sken: light of the gas round the stars, its reach (px), how much the far wall is lifted there
};
layout(binding=1) uniform sampler2D far;                                      // light, square root coded
layout(binding=2) uniform sampler2D bar;                                      // the same
layout(binding=3) uniform sampler2D stoft;                                    // r: what comes through, g: the lit side of the dust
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
    vec2 d = p - s.xy; float r2 = dot(d, d), lang = s.w*(s.z > 10. ? 300. : 200.); if (r2 > lang*lang) return vec3(0.);      // too faint to see out here
    float r = sqrt(r2), g = s.w*s.w;
    return farg*(s.z*exp(-r2/(2.*g)) + s.z*.012*exp(-r/(s.w*5.)) + s.z*s.z*.00018*exp(-r/(s.w*40.)));      // the eye's glow, and the brightest light a little of the gas round it
}
vec2 lage(vec2 p, float k){ return (p - .5*duk - drift*k)/(2.*halv*vec2(1., .5625)) + .5; }
void main(){
    vec2 p = qt_TexCoord0*duk;
    vec3 a = texture(far, lage(p, .25)).rgb, b = texture(bar, lage(p, .55)).rgb; vec3 s = texture(stoft, lage(p, 1.)).rgb;
    vec2 dc = p - p0.xy - vec2(-.03, -.03)*duk.x; float nara = 1./(1. + dot(dc, dc)/(sken.y*sken.y*.25)); nara *= nara;
    vec3 gas = a*a; gas += (vec3(1., .86, .82)*sken.x*(.55 + 6.*sqrt(gas.g)) + gas*sken.z*2.)*nara;      // the gas is brightest where the hot stars are, on all sides of them
    vec3 c = gas + stjarnfalt(p - stjarnor.xy)*clamp(1. - gas.g*12., .25, 1.) + b*b;
    c = c*s.r*s.r + vec3(.030, .017, .012)*s.g*s.g;
    c = gaston(c);
    c += punkt(p, p0) + punkt(p, p1) + punkt(p, p2) + punkt(p, p3) + punkt(p, p4);
    ut = vec4(srgb(film(c, film_)) + dither(floor(gl_FragCoord.xy), korn), 1.)*qt_Opacity;
}
