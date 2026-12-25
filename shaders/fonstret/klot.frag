#version 440
#ifdef RGB
#define GAS
#endif
// One globe, ray traced: the camera, its axes and the sun are given in the body's own frame (x = zero meridian, z = north pole), lengths in equatorial radii.
// Built in four kinds: STEN (Mercury, Moon, Mars), JORD, GAS (Venus, Jupiter), RGB (the same, for Uranus and Neptune whose maps are plain pictures), RING (Saturn).
layout(location=0) in vec2 qt_TexCoord0; layout(location=0) out vec4 ut;
layout(std140, binding=0) uniform buf {
    mat4 qt_Matrix; float qt_Opacity; float pix; float avpl; float skala; vec4 ruta; vec3 kam; float relief; vec3 hx; float lager; vec3 hy; float t; vec3 hz; float expo; vec3 sol; float matt; vec3 luft; float flode; vec3 ton; float disig;
    vec4 mane;                                                               // something that throws a shadow on it: place and radius
    float genom;                                                            // 1: only its light is added to what is behind (the Moon in our sky)
};
layout(binding=1) uniform sampler2D karta;
#if defined(STEN) || defined(JORD)
layout(binding=2) uniform sampler2D hojd;
#endif
#ifdef JORD
layout(binding=3) uniform sampler2D natt;
#endif
#ifdef RING
layout(binding=2) uniform sampler2D ringar;
#endif
#include "noise.glsl"
#include "karta.glsl"
float mjukt(float x, float e){ return .5*(x + sqrt(x*x + e)); }                // max(x, 0) with a soft knee: the sun is a disc, air bends light
float skymd(vec3 P, vec4 m){ if (m.w <= 0.) return 1.; float s = dot(m.xyz - P, sol); if (s < 0.) return 1.; float d = length(m.xyz - P - sol*s); return smoothstep(m.w*.72, m.w*1.22, d); }
#ifdef RING
const float R0 = 1.1601, RV = 1.18174;                                         // measured on the strip: B ring, Cassini's division, Encke's gap and the F ring fall where they should
vec4 ringen(float r, float w){ float u = (r - R0)/RV; if (u < 0. || u > 1.) return vec4(0.); vec4 c = textureLod(ringar, vec2(u, .5), log2(max(w/RV*8192., 1.))); return vec4(c.a > .004 ? c.rgb/c.a : vec3(0.), c.a); }
#endif
void main(){
    vec2 q = ruta.xy + qt_TexCoord0*ruta.zw; vec3 rd = normalize(hz + q.x*hx + q.y*hy), S = vec3(1., 1., avpl), o = kam*S, d = rd*S;
    float dd = dot(d, d), t0 = -dot(o, d)/dd; vec3 m = o + d*t0; float h = length(m), fw = pix*max(t0, .001)*1.05, kant = t0 > 0. ? clamp((1. - h)/fw + .5, 0., 1.) : 0.;
    float ts = t0 - sqrt(max(1. - h*h, 0.)/dd); vec3 P = normalize(o + d*ts), n = normalize(P*S), B = P/S;
    vec3 dx = dFdx(P), dy = dFdy(P); float r2 = max(dot(P.xy, P.xy), 1e-5);
    vec2 uv = vec2(.5 + atan(P.y, P.x)/(2.*PI), .5 - asin(clamp(n.z, -1., 1.))/PI);
    vec2 gx = clamp(vec2((P.x*dx.y - P.y*dx.x)/r2/(2.*PI), -dx.z/sqrt(r2)/PI), -.04, .04), gy = clamp(vec2((P.x*dy.y - P.y*dy.x)/r2/(2.*PI), -dy.z/sqrt(r2)/PI), -.04, .04);
    float mu0 = dot(n, sol), mu = max(dot(n, -rd), 0.); vec3 c = vec3(0.), ch = c;
    if (kant > 0.){
        vec3 E = normalize(vec3(-P.y, P.x, 1e-6)), N = cross(n, E); float sm = skymd(B, mane);
#ifdef STEN
        vec3 al = farg(karta, las(karta, uv, gx, gy), skala); al = pow(al, vec3(2.2)); al = max(mix(vec3(dot(al, vec3(.3, .6, .1))), al, matt), 0.)*ton;
        vec4 hj = las(hojd, uv, gx, gy); vec2 s = lutning(hojd, hj)*2. - 1.; s = sign(s)*s*s*.7*relief; vec3 nn = normalize(n - s.x*E - s.y*N);
        float m0 = max(dot(nn, sol), 0.), skarp = smoothstep(-.012, .05, mu0), m1 = max(dot(nn, -rd), .02);
        float sten = 1.55*m0/(m0 + m1 + .04), matta = 1.12*m0*(1. - .1*m0);                                                                 // dust that throws light back (Moon) or spreads it (Mars)
        c = al*mix(sten, matta, clamp(.42 + lager*.5, 0., 1.))*skarp*sm;
        if (lager > 0.){                                                                                                                 // thin, dusty air: pale at the edge, bluish where the sun is low
            float vag = 1. - exp(-lager*.075/(mu + .10)), dag = smoothstep(-.10, .32, mu0); vec3 stoft = mix(vec3(.42, .55, .74), luft, smoothstep(.0, .34, mu0));
            c = c*(1. - vag*.62) + stoft*vag*dag*.62;
        }
#endif
#ifdef GAS
        vec2 u1 = uv, u2 = uv; float w = 0.;
        if (flode > 0.){                                                                                                                 // the winds: two copies that drift and take turns, so nothing ever winds up
            float lat = asin(P.z), T = 90., f1 = fract(t/T), f2 = fract(t/T + .5), jet = (.8*sin(lat*24. + .7) + .5*sin(lat*41.))*exp(-lat*lat*1.6);
            vec3 z = P*vec3(9., 9., 26.); vec2 v = vec2(gn(z + vec3(0., 0., 3.)), gn(z.zxy*1.1 + 9.))*(.35 + .65*exp(-lat*lat*3.)); vec2 k = flode*vec2(jet + v.x, v.y*.38);
            u1 += k*(f1 - .5); u2 += k*(f2 - .5); w = abs(2.*f1 - 1.);
        }
        vec3 al = farg(karta, las(karta, u1, gx, gy), skala); if (w > 0.) al = mix(al, farg(karta, las(karta, u2, gx, gy), skala), w);
        al = pow(al, vec3(2.2));
        if (disig > 0.){                                                                                                                 // Uranus and Neptune: Voyager saw little, so bands and streaks are drawn thinly on top
            float lat = P.z, bd = .5*gn(vec3(lat*7., 3.1, disig)) + .3*gn(vec3(lat*17., 8.4, disig)) + .15*gn(vec3(lat*46., 1.7, disig));
            float st = fb(vec3(P.xy*3.2, lat*30.) + vec3(t*.004, 0., disig*7.), 5); al *= 1. + .16*disig*bd + .10*disig*st;
            float moln = smoothstep(.34, .95, fb(vec3(P.xy*2.3, lat*21.) + vec3(5. - t*.003, disig*3., 0.), 5) + .30*exp(-pow((lat + .42)/.10, 2.)) + .16*exp(-pow((lat - .5)/.07, 2.)) - .12);
            al = mix(al, vec3(.86, .93, 1.), moln*.36*max(disig - .8, 0.)*3.);
        }
        al = max(mix(vec3(dot(al, vec3(.3, .6, .1))), al, matt), 0.)*ton;
        float m0 = mjukt(mu0, .0012 + .010*lager); c = al*1.22*pow(m0, .93)*pow(max(mu, .012), .20)*smoothstep(-.09, .12, mu0 + .05*lager)*sm;                            // darker towards the edge, as real cloud decks are
        float vag = 1. - exp(-lager*.10/(mu + .13)); c = mix(c, luft*pow(m0, .8)*.92, vag*.8);
#endif
#ifdef RING
        vec3 al = pow(farg(karta, las(karta, uv, gx, gy), skala), vec3(2.2)); al *= 1. + .05*fb(vec3(P.xy*4., P.z*70.), 4)*(1. - smoothstep(.0, .02, fw)); al = max(mix(vec3(dot(al, vec3(.3, .6, .1))), al, matt), 0.)*ton;
        float m0 = mjukt(mu0, .004), sk = 1.; float s = -B.z/(abs(sol.z) < 1e-4 ? 1e-4 : sol.z);
        if (s > 0.){ vec3 r = B + sol*s; sk = 1. - .93*ringen(length(r.xy), .006 + .004*s).a; }                                             // the rings' thin shadows on the clouds
        c = al*1.2*pow(m0, .95)*pow(max(mu, .012), .22)*smoothstep(-.09, .12, mu0)*sk*sm; float vag = 1. - exp(-.05/(mu + .12)); c = mix(c, luft*m0*.8*sk, vag*.7);
        c += al*.010*smoothstep(-1., .4, -mu0)*(1. - .6*abs(P.z));                                                                            // ringshine on the night side
#endif
#ifdef JORD
        vec3 al = pow(farg(karta, las(karta, uv, gx, gy), skala), vec3(2.2)); vec4 mo = las(hojd, uv + vec2(t*6e-6, 0.), gx, gy); float hav = molnhav(hojd, mo).y, moln = smoothstep(.04, .92, molnhav(hojd, mo).x);
        al = max(mix(vec3(dot(al, vec3(.3, .6, .1))), al, matt), 0.)*mix(vec3(1.25, 1.18, 1.08), vec3(.62, .92, 1.25), hav);
        vec3 T = sol - n*mu0; float lT = length(T); T /= max(lT, 1e-4); float lang = .0030/max(mu0, .16)*lT;                                      // clouds throw shadows away from the sun
        vec2 st = vec2(dot(T, E)/sqrt(r2)/(2.*PI), -dot(T, N)/PI)*lang; float m2 = smoothstep(.04, .92, molnhav(hojd, las(hojd, uv + st + vec2(t*6e-6, 0.), gx, gy)).x);
        vec3 solf = exp(-vec3(.017, .046, .105)*min(1./(max(mu0, 0.) + .055), 9.)), H = normalize(sol - rd); float m0 = mjukt(mu0, .0016), nh = max(dot(n, H), 0.);
        c = al*m0*1.25*(1. - .58*m2*(1. - moln*.5));
        float ru = .85 + .5*gn(P*60.); c += hav*(1. - moln)*(1. - .8*m2)*vec3(1., .93, .80)*(.030*pow(nh, 26.*ru) + .36*pow(nh, 210.*ru))*(.25 + 1.9*pow(1. - mu, 3.))*smoothstep(0., .12, mu0);   // the sun in the sea
        float bula = clamp((molnhav(hojd, mo).x - molnhav(hojd, las(hojd, uv + st*.55 + vec2(t*6e-6, 0.), gx, gy)).x)*1.5, -.30, .34);
        c = mix(c, vec3(.96, .98, 1.)*(m0*.98 + .02)*(.86 + bula), moln*.93); c *= solf*1.16*sm;
        float nm = smoothstep(.03, -.13, mu0); vec3 li = pow(farg(natt, las(natt, uv, gx, gy), 4.), vec3(2.0)); float lj = dot(li, vec3(.34)); c += nm*(1. - .82*moln)*(vec3(1., .70, .38)*max(lj - .024, 0.)*3.2) + nm*mix(al, vec3(.8), moln)*vec3(.55, .74, 1.)*.0075;
        float dag = smoothstep(-.16, .30, mu0), vag = 1. - exp(-.060/(mu + .085)); vec3 bl = mix(vec3(1., .42, .16), vec3(.20, .46, 1.), smoothstep(-.06, .20, mu0));
        c = c*(1. - vag*vec3(.35, .55, .85)*.75) + bl*vag*dag*.95; c += vec3(.05, .13, .34)*.055*dag;
#endif
        c += al*.0016;
    }
    if (luft.b + luft.r > 0. && kant < 1. && t0 > 0.){                                                                                         // air above the edge
        float H = .0035 + .0045*lager, y = max(h - 1., 0.)/H; vec3 e = normalize(m*S); float mh = dot(e, sol);
#ifdef JORD
        H = .0105; y = max(h - 1., 0.)/H; float g = smoothstep(-.20, .22, mh); vec3 k = mix(vec3(1., .40, .13), vec3(.24, .52, 1.), smoothstep(-.10, .16, mh)); ch = (k*exp(-y)*.95 + vec3(.10, .30, .95)*.35*exp(-y*.34)*smoothstep(1.19, 1.10, h))*g;
#else
        if (y < 8.) ch = luft*lager*.5*exp(-y*1.2)*smoothstep(-.12, .3, mh);
#endif
    }
    vec3 p = film(c*expo)*kant + film(ch*expo)*(1. - kant); float a = kant;                                                                  // the edge is mixed after the film curve, otherwise it gets a dark rim
#ifdef RING
    float tr = -kam.z/(abs(rd.z) < 1e-6 ? 1e-6 : rd.z); vec3 rp = kam + rd*tr; float r = length(rp.xy), rw = max(length(vec2(dFdx(r), dFdy(r))), 1e-5);
    if (tr > 0. && !(tr > ts && kant > .999)){
        vec4 rg = ringen(r, rw); if (rg.a > 0.){
            float s = -dot(rp*S, sol*S)/dot(sol*S, sol*S), sk = 1.; if (s < 0.){ } vec3 np = rp*S + sol*S*max(s, 0.); if (s > 0.) sk = smoothstep(.985, 1.018, length(np));                   // the planet's shadow falls over them
            bool sam = sol.z*kam.z > 0.; float fas = dot(-rd, sol); vec3 k = pow(rg.rgb, vec3(2.0))*vec3(1.04, .98, .88);
            float lj = sam ? .95*sqrt(clamp(abs(sol.z)*2.6, .12, 1.))*(1. + .35*max(fas, 0.)) : (.24*rg.a*(1.15 - rg.a)*3. + .02)*(1. + 1.6*pow(max(-fas, 0.), 4.));                   // from the dark side only what shines through
            k *= 1. + .10*(h11(floor(r*2600.)) - .5)*(1. - smoothstep(0., .0008, rw)); vec3 rc = k*lj*sk*expo + k*.0022; float A = clamp(rg.a*1.02, 0., 1.);
            rc = film(rc); if (tr < ts || kant <= 0.){ p = p*(1. - A) + rc*A; a = a*(1. - A) + A; } else { p += rc*A*(1. - kant); a += A*(1. - kant); }
        }
    }
#endif
    ut = vec4(max(korn(p, gl_FragCoord.xy), 0.)*step(1e-4, p.r + p.g + p.b + a), a*(1. - genom))*qt_Opacity;
}
