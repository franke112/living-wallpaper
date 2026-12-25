#version 440
// A globe of rock, ray traced (the rock body at Alpha Centauri, TRAPPIST-1 e). Drawn into a texture that is kept (Rymden.qml): only drawn again when the
// body has turned or the light changed, so it may cost more per pixel than a shader that runs every frame.
// Out: linear light, premultiplied by the coverage. The film curve comes in rymd-slut.frag.
layout(location=0) in vec2 qt_TexCoord0; layout(location=0) out vec4 ut;
layout(std140, binding=0) uniform buf {
    mat4 qt_Matrix; float qt_Opacity; float foc; float dist; float relief; vec4 ruta; vec2 mitt; float hav; float detalj;
    vec3 mot; vec3 bx; vec3 by; vec3 bz; vec3 sol; vec3 solf; vec3 rim; vec3 rimf; float dimma; float fint;
};
layout(binding=1) uniform sampler2D karta;                                    // slope east, slope north (square root coded), albedo
layout(binding=2) uniform sampler2D hojd;                                     // height: (v - .5)/12 radii
#include "noise.glsl"
const float PI = 3.14159265;
#include "luft.glsl"
const float LH = .0021; const vec3 LB = vec3(.42, .63, 1.0)*9.;                 // the thin air of e, All out: scale height and extinction
vec2 ekv(vec3 q){ return vec2(atan(q.y, q.x)/(2.*PI) + .5, .5 - asin(clamp(q.z, -1., 1.))/PI); }
float hgt(vec3 q, float niva){ return (textureLod(hojd, ekv(q), niva).r - .5)/12.*relief; }
// The craters too small for the map: a few in every cell of a grid through the body, c = the size of a cell. xyz = slope, w = lighter or darker
vec4 sma(vec3 q, float c, float fot){
    vec3 g = vec3(0.); float al = 0.; vec3 i0 = floor(q/c - .5);
    for (int k = 0; k < 8; k++){
        vec3 cell = i0 + vec3(k & 1, (k >> 1) & 1, (k >> 2) & 1), h = h33(cell + 7.3); if (h.x > .7) continue;
        vec3 mid = (cell + .25 + .5*h33(cell + 41.9))*c; float r = c*(.12 + .30*h.y*h.y); vec3 d = q - mid; float x = length(d)/r, syns = smoothstep(1.3, 3.2, r/fot); if (x > 1.9 || syns <= 0.) continue;      // one that is only a pixel or two across would be a row of dots
        vec3 t = d - q*dot(d, q); float l = length(t); if (l < 1e-7) continue;
        float djup = .45 + .55*h.z;                                            // old ones are shallow
        float b = clamp(1.1*fot/r, .10, .45), y = max(x, 1.), lut = mix(.95*x, -.55/(y*y*y*y)*smoothstep(1.9, 1.4, x), smoothstep(1. - b, 1. + b, x))*syns;       // the bowl rises to the rim, the outside falls away; the rim is never sharper than a pixel
        g += t/l*lut*djup; al += syns*((h.z > .9 ? .5*smoothstep(1.7, .6, x) : 0.) - .06*djup*smoothstep(1., .2, x));
    }
    return vec4(g, al);
}
// All out: the height of the same small craters, so that they can throw real shadows. Inside the bowl r*djup*(.475x2 - .292), outside r*djup*.183/x3: the slopes above are its derivative
float smah(vec3 q, float c, float fot){
    float g = 0.; vec3 i0 = floor(q/c - .5);
    for (int k = 0; k < 8; k++){
        vec3 cell = i0 + vec3(k & 1, (k >> 1) & 1, (k >> 2) & 1), h = h33(cell + 7.3); if (h.x > .7) continue;
        vec3 mid = (cell + .25 + .5*h33(cell + 41.9))*c; float r = c*(.12 + .30*h.y*h.y); float x = length(q - mid)/r; if (x > 1.9) continue;
        float syns = smoothstep(1.3, 3.2, r/fot); if (syns <= 0.) continue;
        float y = max(x, 1.), b = clamp(1.1*fot/r, .10, .45);
        g += r*(.45 + .55*h.z)*syns*mix(.475*x*x - .292, .183/(y*y*y)*smoothstep(1.9, 1.4, x), smoothstep(1. - b, 1. + b, x));
    }
    return g;
}
// All out: thin weather over e, in streaks and clumps with clear air between
float skyar(vec3 q, float fot){
    vec3 w = vec3(gn(q*8.), gn(q*8. + 11.), gn(q*8. + 23.));
    vec3 p = vec3(q.xy, q.z*2.1)*15. + w*1.9;
    float a = fb(p, 4) + .17*gn(q*130. + w*9.)*smoothstep(1.2, 3., .008/fot) + .08*gn(q*330. - w*14.)*smoothstep(1.2, 3., .003/fot);
    return smoothstep(-.06, .42, a)*(.30 + .70*smoothstep(-.25, .30, gn(q*3.3 + 5.)));
}
void main(){
    vec2 px = ruta.xy + qt_TexCoord0*ruta.zw; vec3 rd = normalize(vec3(px.x - mitt.x, mitt.y - px.y, foc));
    vec3 C = mot*dist; float t = dot(rd, C); vec3 nara = rd*t - C; float h = length(nara), fw = max(fwidth(h), 1e-6);
    vec3 nk = nara/max(h, 1e-6), qk = vec3(dot(nk, bx), dot(nk, by), dot(nk, bz));
    float kant = clamp((1. + hgt(qk, 0.) - h)/fw + .5, 0., 1.);                    // the mountains stand out at the edge
    if (t < 0. || (kant <= 0. && (dimma <= 0. || h > 1.03))){ ut = vec4(0.); return; }
    // a thin air (e only): a thread of light outside the limb, carried a little past the terminator
    vec3 luft = dimma*vec3(.55, .50, .52)*solf*smoothstep(-.22, .35, dot(nk, sol))*.22*exp(-max(h - 1., 0.)/.0045);
    vec3 kvar = vec3(1.), in_ = vec3(0.); bool vader = fint > 0. && dimma > 0.;
    if (vader) in_ = luften(-C, rd, h < 1., LB, LH, sol, solf, rim, rimf, kvar)*.36*dimma;
    in_ *= h < 1. ? mix(vec3(.80, .70, .60), vec3(1.), smoothstep(.985, 1.002, h)) : vec3(1.);    // less and warmer over the ground, so the night side stays deep
    // the clouds float above the ground: seen a little outside it at the limb, lit a little longer than it, and they shade it
    const float Rc = 1.0024; float tacke = 0.; vec3 moln = vec3(0.), qc = vec3(0.);
    if (vader && h < Rc){
        vec3 nc = normalize(rd*(t - sqrt(max(Rc*Rc - h*h, 0.))) - C); qc = vec3(dot(nc, bx), dot(nc, by), dot(nc, bz));
        float fot_ = max(length(fwidth(qc))*.6, 2e-5), muc = dot(nc, sol);
        tacke = skyar(qc, fot_)*.88*smoothstep(Rc, Rc - .0007, h);
        vec3 ss = vec3(dot(sol, bx), dot(sol, by), dot(sol, bz));
        float tjock = skyar(normalize(qc + ss*.004), fot_);                     // thicker towards the sun: this side lies in its own shade
        float muv = max(dot(nc, -rd), 0.), m = max(muc + .045, 0.);
        moln = solf*markljus(nc*Rc, sol, LB, LH)*(1.15*m/(m + muv + .10)*smoothstep(-.06, .12, muc) + .03*smoothstep(-.09, .05, muc))*(1. - .6*tjock);
    }
    if (kant <= 0.){ ut = (vader ? vec4(in_ + moln*tacke*kvar, 1. - dot(kvar, vec3(.333))*(1. - tacke)) : vec4(luft, 0.))*qt_Opacity; return; }
    float ts = t - sqrt(max(1. - h*h, 0.)); vec3 n = normalize(rd*ts - C);
    vec3 q = vec3(dot(n, bx), dot(n, by), dot(n, bz)), s = vec3(dot(sol, bx), dot(sol, by), dot(sol, bz)), v = -vec3(dot(rd, bx), dot(rd, by), dot(rd, bz)), s2 = vec3(dot(rim, bx), dot(rim, by), dot(rim, bz));
    vec3 dx = dFdx(q), dy = dFdy(q); float r2 = max(dot(q.xy, q.xy), 1e-5);
    vec2 uv = ekv(q);
    vec2 gx = clamp(vec2((q.x*dx.y - q.y*dx.x)/r2/(2.*PI), -dx.z/sqrt(r2)/PI), -.05, .05), gy = clamp(vec2((q.x*dy.y - q.y*dy.x)/r2/(2.*PI), -dy.z/sqrt(r2)/PI), -.05, .05);
    vec3 m = textureGrad(karta, uv, gx*.8, gy*.8).rgb;
    vec2 lut = m.rg*2. - 1.; lut = sign(lut)*lut*lut*relief;
    float al = m.b*m.b, vat = 0.;
    if (hav > 0.){ float mjuk = fint > 0. ? clamp(fwidth(m.b)*2.2, .045, .20) : .045;     // All out: a coast is never harder than two pixels
        vat = smoothstep(.375 + mjuk, .375 - mjuk, m.b); al = mix(al, .30, smoothstep(.56, .44, m.b)*(1. - vat)); lut *= smoothstep(.40, .60, m.b); }      // the last pixel of land has half the sea's darkness in it: without this a black thread runs along every coast (and the cliff's own slope is smaller than a pixel)
    vec3 E = normalize(vec3(-q.y, q.x, 1e-6)), N = cross(q, E), g = E*lut.x + N*lut.y;
    float fot = max(max(length(dx), length(dy))*.75, 1e-6);                     // how much of the body one pixel covers, the long way: towards the limb the small craters must fade before they turn into dots
    if (detalj > 0. && vat < .5){
        float t1 = smoothstep(1.1, 2.6, .0125*.3/fot), t2 = smoothstep(1.1, 2.6, .0052*.3/fot);
        if (t1 > 0.){ vec4 a = sma(q, .0125, fot); g += a.xyz*t1*detalj; al *= 1. + a.w*t1*.6; }
        if (t2 > 0.){ vec4 a = sma(q.yzx, .0052, fot); g += a.zxy*t2*detalj*.8; al *= 1. + a.w*t2*.5; }
        float f = smoothstep(.0009, .0022, .0026/fot*.5); vec3 p = q*420.;
        g += (vec3(gn(p), gn(p + 19.1), gn(p + 47.7)))*.16*detalj*smoothstep(1.5, 3.5, .0024/fot);
        al *= 1. + .10*gn(q*260.)*smoothstep(1.5, 3.5, .0038/fot);
        if (fint > 0.){                                                         // All out: finer rubble and dust, down to the pixel
            float s1 = smoothstep(1.3, 3.0, .0066/fot), s2a = smoothstep(1.3, 3.0, .0024/fot), s3 = smoothstep(1.3, 3.0, .0010/fot);
            vec3 p1 = q*150. + 3.7, p2 = q*930. + 11.3, p3 = q*2100. + 29.;
            g += vec3(gn(p1), gn(p1 + 19.1), gn(p1 + 47.7))*.12*detalj*s1;
            g += vec3(gn(p2), gn(p2 + 19.1), gn(p2 + 47.7))*.21*detalj*s2a;
            float grus = smoothstep(.10, .55, fb(q*95., 3));                    // fields of broken rock
            g += vec3(gn(p3), gn(p3 + 19.1), gn(p3 + 47.7))*(.12 + .30*grus)*detalj*s3;
            al *= (1. + .17*gn(q*58. + 5.)*s1 + .14*gn(p2*.8)*s2a)*(1. + .06*grus);
        }
    }
    g -= q*dot(g, q); vec3 nn = normalize(q - g);
    float mu0 = dot(q, s), m0 = max(dot(nn, s), 0.), m1 = max(dot(nn, v), .03);
    float skugga = 1.;
    if (mu0 < .50 && m0 > 0. && fint > 0.){                                     // All out: the map and the small craters both throw shadows
        vec3 T = s - q*mu0; float lT = max(length(T), 1e-4); T /= lT; float stig = mu0/lT, niva = max(log2(fot/.0015), 0.), skymd = -1.;
        float t1 = smoothstep(1.1, 2.6, .0125*.3/fot)*detalj*step(vat, .5), t2 = smoothstep(1.1, 2.6, .0052*.3/fot)*detalj*.8*step(vat, .5);
        float h0 = hgt(q, niva) + .00012, l0 = 0.; if (t1 > 0.) l0 += t1*smah(q, .0125, fot); if (t2 > 0.) l0 += t2*smah(q.yzx, .0052, fot);
        float j = h21(px);
        for (int k = 1; k <= 14 && (t1 > 0. || t2 > 0.); k++){                  // near by: the small ones, in steps of about a pixel first
            float a = .024*pow((float(k) - j*.7)/14., 1.6); vec3 p = normalize(q + T*a);
            float over = hgt(p, niva) - (h0 + a*stig + .5*a*a); float l = 0.;
            if (t1 > 0.) l += t1*smah(p, .0125, fot); if (t2 > 0.) l += t2*smah(p.yzx, .0052, fot);
            skymd = max(skymd, (over + l - l0 + .00008)/(a*.014 + .00009) - .9);
            if (skymd > 1.) break;
        }
        for (int k = 1; k <= 64 && skymd <= 1.; k++){
            float a = .16*pow((float(k) - j*.6)/64., 2.); if (stig > 0. && h0 + a*stig > .010*relief) break;
            vec3 p = normalize(q + T*a); float over = hgt(p, niva) - (h0 + a*stig + .5*a*a);
            skymd = max(skymd, over/(a*.012 + .00010));
        }
        skugga = 1. - clamp(skymd*.5 + .5, 0., 1.);
    } else if (mu0 < .42 && m0 > 0.){                                                  // long shadows where the sun is low: walk towards it over the height map
        vec3 T = s - q*mu0; float lT = max(length(T), 1e-4); T /= lT; float stig = mu0/lT, niva = max(log2(fot/.0015), 0.), h0 = hgt(q, niva) + .00012, skymd = -1.;
        float j = h21(px)*.6;                                                   // hides the steps
        for (int k = 1; k <= 28; k++){
            float a = .16*pow((float(k) - j)/28., 2.); if (stig > 0. && h0 + a*stig > .010*relief) break;
            vec3 p = normalize(q + T*a); float over = hgt(p, niva) - (h0 + a*stig + .5*a*a);
            skymd = max(skymd, over/(a*.016 + .00012)); if (skymd > 1.) break;
        }
        skugga = 1. - clamp(skymd*.5 + .5, 0., 1.);
    }
    float sten = 1.55*m0/(m0 + m1 + .06), matt = 1.15*m0;
    float ljus = mix(sten, matt, .5)*skugga*smoothstep(-.10, .02, mu0);
    vec3 c = al*ljus*solf + al*max(dot(nn, s2), 0.)*rimf*(1. - .5*max(dot(nn, v), 0.));
    if (vat > 0.){                                                              // open water: dark, and the star shines in it
        vec3 H = normalize(s + v); float nh = max(dot(q, H), 0.), F = .02 + .98*pow(1. - max(dot(v, H), 0.), 5.);
        float vag = .5 + .5*gn(q*55.) + .5*gn(q*170.)*smoothstep(1.5, 3.5, .006/fot);
        c = mix(c, al*max(mu0, 0.)*solf*.6 + solf*F*(pow(nh, 260.)*5. + pow(nh, 40.)*.9)*(.35 + 1.3*vag*vag)*smoothstep(.0, .20, mu0 + .05*vag), vat);       // the sun is no point and the waves shade each other: the light on the sea fades out
    }
    if (vader){
        c *= markljus(n, sol, LB, LH)*(1. - .7*skyar(normalize(q + s*min(.0024/max(mu0, .05), .035)), fot*1.3));
        vec3 alls = mix(c*kant, moln, tacke)*kvar + in_;
        float tak = kant + (1. - kant)*tacke;
        ut = vec4(alls, tak + (1. - tak)*(1. - dot(kvar, vec3(.333))))*qt_Opacity; return;
    }
    c += dimma*vec3(.55, .50, .52)*solf*pow(1. - max(dot(n, -rd), 0.), 4.)*smoothstep(-.22, .45, mu0)*.20;
    ut = vec4(c*kant + luft*(1. - kant), kant)*qt_Opacity;
}
