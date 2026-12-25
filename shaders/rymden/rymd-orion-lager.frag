#version 440
// All out: one depth layer of the Trapezium, drawn once when the place comes (behind the black) into a kept texture of its own; rymd-orion-full.frag lays the
// five over each other and lets them slide apart. The baked maps say where the large things are, so the picture is the same place as in Quiet; the depth, the
// light from the stars and the shadows are made here.
// lager: 0 the far wall (finer filaments), 1 thin veils in front of it, 2 dark knots and pillars with bright rims towards the stars, 3 the Bar, 4 the near dust.
// Out: rgb = linear light, a = how much of what lies behind is hidden (premultiplied).
layout(location=0) in vec2 qt_TexCoord0; layout(location=0) out vec4 ut;
layout(std140, binding=0) uniform buf {
    mat4 qt_Matrix; float qt_Opacity; float lager; float halv; vec2 ljus; vec4 sken; vec3 farg;      // ljus: the brightest star, tangent units from the middle; sken: as in rymd-orion.frag
};
layout(binding=1) uniform sampler2D far;
layout(binding=2) uniform sampler2D bar;
layout(binding=3) uniform sampler2D stoft;
#include "noise.glsl"
const vec2 SPANN = vec2(.42, .23625);                                          // half the picture in tangent units (bake/space.cpp)
vec2 tex(vec2 t){ return t/SPANN*.5 + .5; }
vec3 vagg(vec2 t){ vec3 a = texture(far, tex(t)).rgb; return a*a; }
float nara(vec2 t){ vec2 d = t - ljus + vec2(.0218); float r = sken.y/(2.*halv)*.84; float n = 1./(1. + dot(d, d)/(r*r*.25)); return n*n; }
vec3 lyft(vec3 g, vec2 t){ return g + (vec3(1., .86, .82)*sken.x*(.55 + 6.*sqrt(g.g)) + g*sken.z*2.)*nara(t); }      // the same lift near the stars as in Quiet
float strale(vec2 t){ vec2 d = t - ljus; return 1./(1. + pow(dot(d, d)/.022, 1.2)); }           // how strong the stars' light is out there

// ---- 0: the wall, sharper, and with the threads the map is too small for
// The threads are noise drawn out along the lines of equal light (the sheets of gas seen edge on): a short walk both ways along them, the noise averaged on the
// way. Isotropic ridges here made a net, like light on the bottom of a pool.
float psi(vec2 t){ vec3 p = vec3(t*22., 2.3); return sqrt(vagg(t).g) + .11*gn(p) + .06*gn(p*2.03 + 17.1); }
float tradar(vec2 s){
    float sum = 0., n = 0.;
    for (int sida = -1; sida <= 1; sida += 2){
        vec2 q = s, dir = vec2(0.);
        for (int i = 0; i < 10; i++){
            if (i % 5 == 0){
                const float e = .004; vec2 g = vec2(psi(q + vec2(e, 0.)) - psi(q - vec2(e, 0.)), psi(q + vec2(0., e)) - psi(q - vec2(0., e)));
                dir = vec2(-g.y, g.x)/(length(g) + 1e-6)*float(sida);
            }
            q += dir*.0013; float w = 1. - float(i)/10.;
            sum += w*(gn(vec3(q*210., 6.3)) + .55*gn(vec3(q*520., 1.9))); n += w;
        }
    }
    return clamp(sum/n*3.0, -1., 1.);
}
vec4 vaggen(vec2 t){
    vec3 p = vec3(t*11., 3.7);
    vec2 w = vec2(fb(p*1.3, 4), fb(p*1.3 + 9.4, 4));                            // the gas is folded
    vec2 w2 = vec2(fb(p*5. + vec3(w*2., 0.), 4), fb(p*5. + vec3(w*2., 7.), 4));
    vec2 s = t + w2*.0022;
    float e = .0016;
    vec3 g = vagg(s), o = (vagg(s + vec2(e, 0.)) + vagg(s - vec2(e, 0.)) + vagg(s + vec2(0., e)) + vagg(s - vec2(0., e)))*.25;
    g = max(g + (g - o)*1.6, g*.35);                                            // edges crisper
    vec2 ut_ = t - ljus; float ang = atan(ut_.y, ut_.x), rad = length(ut_);      // drawn out away from the stars, as their wind combs the gas
    vec3 pol = vec3(cos(ang)*5.5, sin(ang)*5.5, rad*16.) + vec3(w*1.1, w.x*.6);
    float tr = pow(rid(pol, 5), 4.)*.75*smoothstep(.012, .085, rad);            // long threads; none at the star itself, where they would be rays
    float fint = g.g > 4e-4 ? tradar(s + w*.004)*smoothstep(4e-4, 2e-3, g.g) : 0.;            // most of the sky is black: no walk there
    float kant = smoothstep(.001, .02, length(vagg(s + vec2(.004)) - vagg(s - vec2(.004))));         // where the light changes: the ionised edges
    float korn = fb(vec3((s + w*.01)*95., 5.), 4);
    g *= (.92 + tr*.85 + .14*korn)*(1. + fint*(.15 + .30*kant) + pow(max(fint, 0.), 3.)*(.15 + .75*kant));       // the brightest threads stand out at the fronts
    return vec4(lyft(g, t), 0.);
}
// ---- 1: veils: thin lit gas some way in front, and lanes of dust in it
vec4 slojor(vec2 t){
    vec3 bak = lyft(vagg(t), t); float ljust = clamp(sqrt(dot(bak, vec3(.33)))*1.5, 0., 1.);
    if (ljust < .02) return vec4(0.);
    vec3 c = vec3(0.); float T = 1.; const int N = 36; float j = h21(gl_FragCoord.xy);
    for (int k = 0; k < N; k++){
        float z = (float(k) + j)/float(N); vec3 p = vec3(t*13., z*2.4);
        vec3 w = vec3(fb(p*.8, 3), fb(p*.8 + 5.2, 3), 0.);
        vec3 q = p + w*1.5;
        float moln = fb(q*vec3(1., 1.9, 1.), 4); if (moln < .02) continue;
        float tr = rid(q*vec3(2.6, 4.8, 2.), 4);
        float d = smoothstep(.02, .30, moln)*pow(tr, 3.)*4.;
        float mork = smoothstep(.10, .26, fb(q*1.7 + 31., 4));
        float steg = 1./float(N);
        c += T*vec3(.80, .66, .63)*bak.g*d*steg*.9;                              // glows where the wall behind is lit
        T *= exp(-(d*.35 + mork*5.*ljust)*steg);
    }
    return vec4(c, 1. - T);
}
// ---- 2: knots and pillars
float stav(vec3 p, vec3 a, vec3 b, float ra, float rb){ vec3 ab = b - a; float h = clamp(dot(p - a, ab)/dot(ab, ab), 0., 1.); return length(p - a - ab*h) - mix(ra, rb, h); }
// a small cloud with a tail away from the star (a "proplyd")
float droppe(vec3 p, vec2 c, float z, float r){ vec3 a = vec3(c, z); vec2 ut_ = normalize(c - ljus); return stav(p, a, a + vec3(ut_*r*5.5, 0.), r, r*.15); }
const int ND = 6, NP = 2;
const vec4 DR[ND] = vec4[](vec4(.040, .052, .00, .0030), vec4(-.078, .030, -.01, .0025), vec4(.072, -.022, .012, .0020), vec4(-.038, -.058, .0, .0016), vec4(.022, .098, -.008, .0026), vec4(.112, .060, .006, .0015));      // offset from the star, depth, radius
const vec4 PA[NP] = vec4[](vec4(-.158, .076, .000, .0030), vec4(.070, .122, -.010, .0022));      // tip (offset from the star), depth, radius at the tip
const vec4 PB[NP] = vec4[](vec4(-.350, .200, .025, .022), vec4(.140, .262, -.020, .013));      // base, radius there
float form(vec3 p){
    float d = 1e3;
    for (int i = 0; i < ND; i++) d = min(d, droppe(p, ljus + DR[i].xy, DR[i].z, DR[i].w));
    for (int i = 0; i < NP; i++){
        vec3 a = vec3(ljus + PA[i].xy, PA[i].z), b = vec3(ljus + PB[i].xy, PB[i].z);
        d = min(d, stav(p, a, b, PA[i].w, PB[i].w));
    }
    return d;
}
float tathet(vec3 p, out float d){
    d = form(p); if (d > .016) return 0.;
    float n = fb(p*52., 4) + .5*fb(p*170., 3), s = smoothstep(.0, .05, length(p.xy - ljus) - .02);
    d += n*mix(.0028, .018, clamp((length(p.xy - ljus) - .10)*5., 0., 1.));      // ragged, the far ones more
    return smoothstep(.0016, -.0035, d);
}
vec4 knutar(vec2 t){
    float n2 = 1e3; vec3 pp = vec3(t, 0.);
    for (int i = 0; i < ND; i++) n2 = min(n2, droppe(pp, ljus + DR[i].xy, 0., DR[i].w));
    for (int i = 0; i < NP; i++) n2 = min(n2, stav(pp, vec3(ljus + PA[i].xy, 0.), vec3(ljus + PB[i].xy, 0.), PA[i].w, PB[i].w));
    if (n2 > .024) return vec4(0.);
    vec3 bak = lyft(vagg(t), t); float bakljus = clamp(sqrt(bak.g)*2.2, .15, 1.);
    vec3 c = vec3(0.); float T = 1.; const int N = 128; const float Z0 = -.06, Z1 = .07; float steg = (Z1 - Z0)/float(N), j = h21(gl_FragCoord.xy + 5.);
    for (int k = 0; k < N && T > .01; k++){
        vec3 p = vec3(t, Z0 + (float(k) + j)*steg); float d; float a = tathet(p, d);
        if (d > .014) continue;
        vec3 mot = normalize(vec3(ljus, -.02) - p);
        float skugga = 0., dd;
        skugga += tathet(p + mot*.003, dd)*.003; skugga += tathet(p + mot*.008, dd)*.006; skugga += tathet(p + mot*.017, dd)*.011; skugga += tathet(p + mot*.034, dd)*.022;
        float S = exp(-skugga*520.), L = strale(p.xy);
        // the skin the stars' light boils away: glows just at the surface that faces them
        float hud = exp(-abs(d + .0006)/.0013);
        if (hud > .03){ float h = .0012, f0 = form(p); vec3 nn = normalize(vec3(form(p + vec3(h, 0., 0.)) - f0, form(p + vec3(0., h, 0.)) - f0, form(p + vec3(0., 0., h)) - f0) + 1e-6);
            float vand = smoothstep(-.7, .9, dot(nn, mot)); hud *= vand*vand*mix(S, 1., .25); }
        float flod = exp(-max(d, 0.)/.0035)*smoothstep(-.001, .001, d)*S*L;      // what boils off: a faint breath towards the stars
        c += T*(vec3(1., .70, .60)*(hud*L*190. + flod*9.) + vec3(.50, .36, .34)*a*S*S*L*7.)*steg*(.6 + 1.1*max(fb(p*260., 3), 0.));
        T *= exp(-a*430.*steg);
    }
    return vec4(c, (1. - T)*mix(.80, .96, bakljus));
}
// ---- 3: the Bar: finer folds, a crisp crinkled front where the stars eat into it, and it hides what is behind
vec4 stangen(vec2 t){
    vec2 l = normalize(vec2(.33, -.14)), ner = vec2(-l.y, l.x); vec2 q = vec2(dot(t, l), dot(t, ner));      // ner: across the ridge, away from the stars
    float veck = fb(vec3(q*55., 2.), 4), fin = fb(vec3(q*190., 4.), 4);
    vec2 s = t + ner*(veck*.0035 + fin*.0011);                                    // the crinkle, on the map's own ridge
    vec3 b = texture(bar, tex(s)).rgb; vec3 c = b*b;
    vec3 ovan = texture(bar, tex(s - ner*.0030)).rgb, under = texture(bar, tex(s + ner*.0022)).rgb;
    float kropp = c.r;
    float tr = pow(rid(vec3(q*vec2(70., 210.) + veck*1.5, 6.), 4), 3.);
    c *= .70 + .80*tr + .55*max(fin, -.2) + .25*veck;
    float front = max(dot(under*under - ovan*ovan, vec3(.333)), 0.);
    float L = strale(t)*.6 + .4*exp(-dot(t - ljus, t - ljus)/.09);
    c += vec3(1.25, .92, .78)*front*L*3.2*max(.12, .75 + 1.9*fb(vec3(q*vec2(48., 120.), 1.), 4));
    return vec4(c, smoothstep(.0015, .04, kropp)*.75);
}
// ---- 4: the near dust, frayed at the edge and with something in it
vec4 stoftet(vec2 t){
    vec2 w = vec2(fb(vec3(t*42., 1.), 4), fb(vec3(t*42., 7.), 4)), w2 = vec2(fb(vec3(t*160., 3.), 3), fb(vec3(t*160., 5.), 3));
    vec3 s = texture(stoft, tex(t + w*.005 + w2*.0016)).rgb;
    float kant = 4.*s.r*(1. - s.r);
    float r = clamp(s.r + (fb(vec3((t + w*.01)*120., 2.), 4))*.55*kant, 0., 1.);
    float T = r*r;
    vec3 c = vec3(.030, .017, .012)*s.g*s.g*(.6 + 1.4*max(fb(vec3(t*130., 4.), 4) + .3, 0.));
    // what little light falls on its near side: folds and lumps, barely there
    vec3 q = vec3((t + w*.02)*34., 6.);
    float h0 = fb(q, 5), h1 = fb(q + vec3(normalize(ljus - t)*.10, 0.), 5);
    c += vec3(.020, .0125, .0095)*clamp((h0 - h1)*3.5, 0., 1.)*(1. - T)*(.25 + .75*exp(-dot(t - ljus, t - ljus)/.16));
    return vec4(c, 1. - T);
}
void main(){
    vec2 t = (qt_TexCoord0*2. - 1.)*SPANN;
    int l = int(lager + .5);
    ut = (l == 0 ? vaggen(t) : l == 1 ? slojor(t) : l == 2 ? knutar(t) : l == 3 ? stangen(t) : stoftet(t))*qt_Opacity;
}
