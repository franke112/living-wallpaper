#version 440
// All out: Betelgeuse alone (the dust is a volume of its own, rymd-ros-stoft.frag), drawn into a kept texture once a second. Convection: the few great
// patches of the Quiet picture, and inside them cells that slowly rise, spread and sink (each a whole number of turns in half an hour: you never see it
// move, only that it has changed after a minute). Darker and redder towards the limb, and a thin ragged outer air.
// Out: linear light and how much of what lies behind is hidden.
layout(location=0) in vec2 qt_TexCoord0; layout(location=0) out vec4 ut;
layout(std140, binding=0) uniform buf {
    mat4 qt_Matrix; float qt_Opacity; float t; vec4 ruta; vec4 skiva; vec4 farg; vec4 moln;      // as in rymd-ros.frag
};
#include "noise.glsl"
const mat3 VRID = mat3(.36, .48, -.80, -.80, .60, .0, .48, .64, .60);
float f5(vec3 p){ float s = 0., a = .5; p = VRID*p; for (int i = 0; i < 5; i++){ s += a*gn(p); p = VRID*p*2.03 + 7.1; a *= .52; } return s; }
float f3(vec3 p){ return .62*gn(VRID*p) + .26*gn(VRID*(VRID*p*1.9 + 7.1)) + .09*gn(p*3.7 + 3.3); }
const float VARV = 6.2831853/1800.;
// cells whose middles wander in small circles: x = distance to the nearest middle, y = to the next, z = the nearest one's own brightness
vec3 celler(vec3 p){
    vec3 i = floor(p), f = fract(p); float d1 = 9., d2 = 9., v = 0.;
    for (int k = -1; k <= 1; k++) for (int j = -1; j <= 1; j++) for (int l = -1; l <= 1; l++){
        vec3 g = vec3(l, j, k), h = h33(i + g + 19.7); vec3 n = floor(1. + 3.*h33(i + g + 3.1));      // turns in half an hour: 1, 2 or 3
        vec3 o = g + .5 + .36*sin(t*VARV*n + 6.2831853*h) - f; float d = dot(o, o);
        if (d < d1){ d2 = d1; d1 = d; v = sin(t*VARV*n.x*2. + 6.2831853*h.z); } else if (d < d2) d2 = d;
    }
    return vec3(sqrt(d1), sqrt(d2), v);
}
void main(){
    vec2 px = ruta.xy + qt_TexCoord0*ruta.zw; vec2 d = (px - skiva.xy)/skiva.z; d.y = -d.y;
    float r = length(d), hel = max(farg.r, max(farg.g, farg.b)); vec3 ton = farg.rgb/max(hel, 1e-4);
    vec3 e = vec3(d/max(r, 1e-4), 0.);
    float rand_ = 1. + .022*f5(e*3.1 + vec3(0., 0., t*.00006)) + .0025*gn(e*13. + t*.0002) + .004*f5(e*24. + vec3(0., 0., sin(t*VARV*2.)*.6));
    float x = r/rand_;
    vec3 c = vec3(0.); float a = 0.;
    float mjuk = .040;
    if (x < 1. + mjuk){
        float mu = 1. - x*x; mu = sqrt(.5*(mu + sqrt(mu*mu + .0012))); mu = min(mu, 1.);      // no surface, so no sharp edge: the limb thins out over some 40 px
        vec3 p = vec3(d/rand_, mu);
        vec3 drift = vec3(t*.00007, -t*.00005, t*.00003);
        vec3 w = vec3(f3(p*1.3 + drift), f3(p*1.3 + 11. - drift), f3(p*1.3 + 23.));
        float stor = f3(p*1.15 + w*.8 + drift*1.4 + vec3(3.1, 1.2, 5.7));
        float liten = f5(p*7. + w*2. - drift*3.);
        float v = clamp(stor*2.2, -1., 1.);
        // the cells, bent by the gas round them so that no border is straight
        vec3 vik = vec3(f5(p*3.3 + w), f5(p*3.3 + 5. - w), f5(p*3.3 + 9.));
        vec3 A = celler(p*4.6 + vik*.9), B = celler(p*13. + vik*1.8 + w);
        float ga = (A.y - A.x), gb = (B.y - B.x);
        float cell = .14*(smoothstep(-.05, .70, ga) - .55) + .075*A.z*smoothstep(.0, .6, ga)
                   + .070*(smoothstep(-.1, .65, gb) - .55) + .045*B.z*smoothstep(.0, .5, gb);
        float finn = f5(p*31. + vik*3. + vec3(0., 0., sin(t*VARV*3.)*.5));
        float ljus = 1. + .60*v + cell*(.85 + .5*v) + .06*liten + .11*finn*(.6 + .8*max(liten + .3, 0.)) + .035*gn(p*95. + vik*4.);
        float het = smoothstep(-.6, .8, v + cell*2.2);
        vec3 f = farg.rgb*mix(vec3(.90, .68, .55), vec3(1.05, 1.17, 1.27), het);
        vec3 mork = pow(vec3(max(mu, .02)), vec3(.10, .16, .22))*(1. - skiva.w*(1. - mu)*vec3(.90, 1.00, 1.07));
        a = 1. - smoothstep(1. - mjuk, 1. + mjuk, x);
        c = f*ljus*mork*a;
    }
    // the outer air: thin gas in slow plumes and arcs, and the eye's own glow
    float ut_ = max(x - 1., 0.);
    if (x > .95 && x < 1.9){
        vec3 q = vec3(e.xy*(3.2 + 1.3*ut_), ut_*4.);
        vec3 w = vec3(f5(q*.9), f5(q*.9 + 9.), f5(q*.9 + 17.));
        float plym = smoothstep(-.05, .55, f5(q*1.3 + w*1.4 + vec3(0., 0., sin(t*VARV)*.25)));
        float trad = pow(rid(vec3(e.xy*7. + w.xy*1.6, ut_*9. + w.z*2.), 4), 3.);
        float fall = exp(-ut_/.085);
        c += ton*vec3(1., .80, .66)*hel*fall*(plym*.085 + trad*plym*.11 + trad*.012)*(1. - a)*smoothstep(1. - mjuk, 1. + mjuk, x);
    }
    c += ton*farg.w*(exp(-ut_/.05)*.8 + .2*exp(-ut_/.3))*(1. - a)*smoothstep(1.0 - mjuk, 1. + mjuk, x);
    ut = vec4(c, a)*qt_Opacity;
}
