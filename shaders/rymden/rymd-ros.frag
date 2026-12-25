#version 440
// Betelgeuse: a red supergiant seen as a disc (no hard surface: a few huge bright and dark patches, a soft ragged limb), half behind a black clump of its own dust.
// Drawn into a texture that is kept (Rymden.qml). Out: linear light and how much of what lies behind is hidden.
layout(location=0) in vec2 qt_TexCoord0; layout(location=0) out vec4 ut;
layout(std140, binding=0) uniform buf {
    mat4 qt_Matrix; float qt_Opacity; float t; vec4 ruta; vec4 skiva; vec4 farg; vec4 moln;      // skiva: centre, radius (px), limb darkening; farg: colour*light, halo; moln: centre, half axes (px)
};
#include "noise.glsl"
const mat3 VRID = mat3(.36, .48, -.80, -.80, .60, .0, .48, .64, .60);              // turned for every octave: the noise has a grid, and its lines must never lie on top of each other
float f5(vec3 p){ float s = 0., a = .5; p = VRID*p; for (int i = 0; i < 5; i++){ s += a*gn(p); p = VRID*p*2.03 + 7.1; a *= .52; } return s; }
float f3(vec3 p){ return .62*gn(VRID*p) + .26*gn(VRID*(VRID*p*1.9 + 7.1)) + .09*gn(p*3.7 + 3.3); }      // for the great patches: hardly anything small
void main(){
    vec2 px = ruta.xy + qt_TexCoord0*ruta.zw; vec2 d = (px - skiva.xy)/skiva.z; d.y = -d.y;
    float r = length(d), hel = max(farg.r, max(farg.g, farg.b)); vec3 ton = farg.rgb/max(hel, 1e-4);
    // the edge is not a circle: the great cells lift the surface here and there
    vec3 e = vec3(d/max(r, 1e-4), 0.);
    float rand_ = 1. + .022*f5(e*3.1 + vec3(0., 0., t*.00006)) + .0025*gn(e*13. + t*.0002);
    float x = r/rand_;
    vec3 c = vec3(0.); float a = 0.;
    float mjuk = .055;
    if (x < 1. + mjuk){
        float mu = 1. - x*x; mu = sqrt(.5*(mu + sqrt(mu*mu + .0012))); mu = min(mu, 1.);      // no surface, so no sharp edge: the limb thins out over some 40 px
        vec3 p = vec3(d/rand_, mu);
        vec3 drift = vec3(t*.00007, -t*.00005, t*.00003);
        vec3 w = vec3(f3(p*1.3 + drift), f3(p*1.3 + 11. - drift), f3(p*1.3 + 23.));
        float stor = f3(p*1.15 + w*.8 + drift*1.4 + vec3(3.1, 1.2, 5.7));      // the three or four great patches
        float liten = f5(p*7. + w*2. - drift*3.);
        float v = clamp(stor*2.2, -1., 1.);
        float ljus = 1. + .66*v + .05*liten + .02*gn(p*46. + w*4. + drift*9.);
        vec3 f = farg.rgb*mix(vec3(.92, .72, .60), vec3(1.05, 1.16, 1.24), smoothstep(-.6, .8, v));    // hot is yellower, cold is redder
        float mork = 1. - skiva.w*(1. - mu);
        a = 1. - smoothstep(1. - mjuk, 1. + mjuk, x);
        c = f*ljus*mork*a;
    }
    // a faint breath round it: thin gas and the eye's own glow
    float ut_ = max(x - 1., 0.);
    c += ton*farg.w*(exp(-ut_/.05)*.8 + .2*exp(-ut_/.3))*(1. - a)*smoothstep(1.0 - mjuk, 1. + mjuk, x);
    // the dust: a clump that was thrown out, black, torn at the edges; what comes through is redder
    vec2 m = (px - moln.xy)/moln.zw;
    if (dot(m, m) < 5.){
        vec3 q = vec3(m*vec2(moln.z/moln.w, 1.)*1.4, 2.7);
        vec3 w = vec3(f5(q*.9), f5(q*.9 + 9.), 0.);
        vec3 q2 = q + w*.55;
        float tat = 1. - length(m + w.xy*.55) + 1.15*f5(q2*1.6) + .40*f5(q2*4.3);
        float tau = 6.5*smoothstep(.0, 1.0, tat) + .7*smoothstep(-.6, .4, tat);
        vec3 T = exp(-tau*vec3(.72, 1.0, 1.3));
        float tg = exp(-tau);
        // its side towards the star catches a little of the light
        vec2 mot = normalize(skiva.xy - px)*.035; vec2 m2 = (px + mot*moln.w*2. - moln.xy)/moln.zw; vec3 q3 = vec3(m2*vec2(moln.z/moln.w, 1.)*1.4, 2.7) + w*.55;
        float tat2 = 1. - length(m2 + w.xy*.55) + 1.15*f5(q3*1.6) + .40*f5(q3*4.3);
        float kant = clamp((tat - tat2)*2.2, 0., 1.)*(1. - tg)*(.4 + .6*max(f5(q2*8.) + .5, 0.));
        c = c*T + ton*vec3(1., .75, .6)*hel*.028*kant*exp(-max(length(px - skiva.xy)/skiva.z - 1., 0.)/.45);
        a = 1. - (1. - a)*tg;
    }
    ut = vec4(c, a)*qt_Opacity;
}
