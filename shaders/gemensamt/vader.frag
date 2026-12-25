#version 440
// A glass globe with Västra Hamnen in it: Turning Torso, Bo01, the bridge and Öresund, in the weather and light of this moment.
// solh = sun altitude in degrees, dagdel = 0..1 from sunrise to sunset, moln/regn/sno/dimma/aska 0..1, vind m/s, vfran = degrees the wind comes from,
// niva = water level in cm, mfas = moon phase 0..1 (.5 = full), mhojd = moon altitude, enkel 1 = only the sky (small icons).
layout(location=0) in vec2 qt_TexCoord0; layout(location=0) out vec4 fragColor;
layout(std140, binding=0) uniform buf { mat4 qt_Matrix; float qt_Opacity; float ext; float t; float solh; float dagdel; float moln; float regn; float sno; float dimma; float aska;
    float vind; float vfran; float niva; float mfas; float mhojd; float enkel; };
#include "noise.glsl"
float lada(vec2 p, vec2 c, vec2 h){ vec2 d = abs(p - c) - h; return max(d.x, d.y); }
vec3 himmel(float y, float x, float natt, float skym, float gra){            // y 0 = horizon, 1 = top
    vec3 dagf = mix(vec3(.62,.78,.92), vec3(.13,.36,.72), pow(y, .62)), nattf = mix(vec3(.050,.066,.115), vec3(.008,.014,.036), pow(y, .5));
    vec3 k = mix(dagf, nattf, natt); vec3 sk = mix(vec3(1.,.42,.13), vec3(.30,.22,.46), smoothstep(0., .62, y)); k = mix(k, sk, skym*exp(-y*1.5)*.88*(1. - .45*abs(x)));
    vec3 mu = mix(mix(vec3(.60,.64,.69), vec3(.40,.45,.52), y), mix(vec3(.105,.085,.080), vec3(.030,.034,.046), pow(y, .6)), natt); return mix(k, mu, gra);
}
float torso(vec2 p, float bas, out vec2 fasad, out float del){                 // nine cubes, 90 degrees of twist
    float H = .98, h = (bas - p.y)/H; fasad = vec2(0.); del = 0.; if (h < 0. || h > 1.02) return 1.;
    float s = h*9., i = min(floor(s), 8.), f = s - i, a = .35 + radians(90.)*(i + f*.9)/9.; float b = .049*(abs(cos(a)) + abs(sin(a))), lut = (h > .985) ? 1. : 0.;
    float glipa = smoothstep(.905, .93, f)*step(i, 7.5); float x = p.x - .006*sin(a*2.); fasad = vec2(x/b, s*4.); del = cos(a); return max(abs(x) - b*(1. - .30*glipa), h - 1. + .10*(x/b*.12 + .06));
}
vec3 fonster(vec2 g, float andel, float fro){ vec2 i = floor(g), f = fract(g); vec3 h = h33(vec3(i, fro)); float p = smoothstep(.16,.30,f.x)*smoothstep(.90,.76,f.x)*smoothstep(.20,.36,f.y)*smoothstep(.86,.70,f.y); return step(h.x, andel)*p*mix(vec3(1.,.66,.30), vec3(.92,.94,1.), step(.82, h.y))*(.45 + .75*h.z); }
void main(){
    vec2 u = (qt_TexCoord0 - .5)*2.*ext; float r = length(u), aa = fwidth(r); vec2 d = u/max(r, 1e-4); vec3 c = vec3(0.); float disc = 1. - smoothstep(1. - aa, 1. + aa, r);
    float natt = smoothstep(4., -9., solh), skym = exp(-pow((solh + 1.)/6.5, 2.)), gra = smoothstep(.45, 1., moln), vsid = sin(radians(vfran)), lut = -vsid*min(vind/22., .8);
    float blixt = aska*step(.93, h11(floor(t*.45)))*exp(-fract(t*.45)*7.)*(.6 + .4*step(.5, fract(t*9.)));
    if (disc > 0.){
        float rr = min(r, .999), z = sqrt(1. - rr*rr); vec2 p = u*(1. + .20*pow(rr, 3.)); float hz = enkel > .5 ? 1.25 : .34 - clamp(niva, -120., 160.)*.0007, y = clamp((hz - p.y)/1.3, 0., 1.);
        vec3 sky = himmel(y, p.x, natt, skym*(1. - gra*.8), gra);
        // stars, moon, sun
        vec2 sg = p*26.; vec3 sh = h33(vec3(floor(sg), 4.)); sky += pow(natt, 3.)*(1. - gra)*step(sh.x, .20)*exp(-dot(fract(sg) - .2 - .6*sh.yz, fract(sg) - .2 - .6*sh.yz)*90.)*(.35 + .6*sh.z)*vec3(.9,.94,1.);
        if (natt > .05 && mhojd > -1.){
            vec2 mc = enkel > .5 ? vec2(-.14, -.16)*smoothstep(.1, .3, moln) : vec2(.40, mix(.10, -.55, smoothstep(0., 45., mhojd))); float mr = enkel > .5 ? .46 : .115; vec2 m = (p - mc)/mr; float ml = length(m), ma = fwidth(ml);
            float md = 1. - smoothstep(1. - ma, 1. + ma, ml), mz = sqrt(max(0., 1. - ml*ml)), fa = 6.2831853*mfas; vec3 mn = vec3(m, mz);
            float lj = smoothstep(-.04, .22, dot(mn, vec3(sin(fa), 0., -cos(fa)))), hav_ = fb(mn*1.9 + 3.1, 5), kr = vn(mn*9.);
            float ljk = .5 - .5*cos(fa); sky += natt*(1. - gra*.88)*(vec3(.60,.68,.86)*(exp(-max(ml - 1., 0.)*1.5)*.17 + exp(-max(ml - 1., 0.)*.42)*.055)*ljk*(1. - md));
            sky = mix(sky, vec3(.98,.95,.87)*(.98 - .50*smoothstep(-.05,.34,hav_) + .14*(kr - .5)), md*natt*(1. - gra*.80)*(lj*.985 + .015*natt*natt));
        }
        vec2 sc = enkel > .5 ? vec2(-.20, -.22)*smoothstep(.1, .3, moln) : vec2(mix(.78, -.78, dagdel), hz - max(solh, -8.)/62.*1.05 - .02); float sl = length(p - sc), syns = (1. - gra*.93)*smoothstep(-3.5, 1., solh);
        vec3 solf = mix(vec3(1.,.50,.18), vec3(1.,.94,.80), smoothstep(0., 16., solh)); float srad = enkel > .5 ? .34 : .066;
        sky += solf*syns*(smoothstep(srad + .012, srad - .012, sl)*1.7 + exp(-max(sl - srad, 0.)*8.)*.52 + exp(-max(sl - srad, 0.)*2.4)*.20);
        // clouds: two layers, lit from the sun by day and from the streets by night
        float dr = t*(.0035 + vind*.0011)*(vsid > 0. ? -1. : 1.); vec3 ljusm = mix(vec3(.96,.97,1.), vec3(1.,.60,.36), skym*.85), morkm = mix(vec3(.42,.47,.55), vec3(.25,.20,.28), skym*.6);
        ljusm = mix(ljusm, vec3(.135,.125,.140), natt); morkm = mix(morkm, vec3(.036,.038,.052), natt); float tung = max(regn, sno*.5); ljusm *= 1. - .42*tung; morkm *= 1. - .35*tung;
        if (enkel > .5 && moln > .12){
            vec2 q = p - vec2(mix(.34, .02, gra), mix(.30, .02, gra)); float S = mix(.70, 1.18, moln), k = 9.;
            float dm = min(min(length(q - vec2(-.30, .06)*S) - .25*S, length(q - vec2(.02, -.10)*S) - .34*S), min(length(q - vec2(.34, .06)*S) - .23*S, lada(q, vec2(.02, .19)*S, vec2(.32, .02)*S) - .10*S));
            float m = smoothstep(.02, -.02 - fwidth(dm), dm), lj = smoothstep(.36, -.50, q.y/S); sky = mix(sky*(1. - .18*smoothstep(.22, 0., dm)), mix(morkm*1.05 + .02, ljusm*1.06 + natt*.15, lj), m*.97);
            for (int n = 0; n < 4; n++){ float fn = float(n); vec2 o = q - vec2(-.33 + fn*.22, .50 + .11*mod(fn*1.7, 1.))*S; o.x += o.y*.28;
                sky = mix(sky, mix(vec3(.80,.90,1.), vec3(.46,.66,.95), natt), smoothstep(.045, .012, abs(o.x))*smoothstep(.17, .11, abs(o.y))*step(fn, .5 + regn*5.)*step(.02, regn));
                sky = mix(sky, vec3(.95,.97,1.), smoothstep(.085, .035, length(o))*step(fn, .5 + sno*5.)*step(.02, sno)); }
        }
        for (int j = 0; j < 2; j++){
            if (enkel > .5) break; float fj = float(j), sk = 1.7 + fj*1.1; vec3 q = vec3(p.x*sk + dr*(1.6 - fj*.6)*3., p.y*sk*1.9 + fj*7., t*.006 + fj*3.); q.x += .35*gn(q*1.4); float n = fb(q, 6), n2 = fb(q + vec3(.10, .22, 0.), 5);
            float tr = mix(.62, -.55, moln), m = smoothstep(tr, tr + .42, n + .10*fj)*smoothstep(-.02, .10, hz - p.y + .05), b = clamp(.55 + 1.5*(n2 - n) + .25*y, 0., 1.);
            vec3 mf = mix(morkm, ljusm, b); mf += natt*vec3(.150,.085,.040)*exp(-y*3.2)*gra*(1. - enkel); mf += blixt*vec3(.62,.68,1.)*(.5 + n); sky = mix(sky, mf, m*(.90 - .22*fj));
        }
        c = sky; vec3 stadsglod = vec3(1.,.52,.22)*natt;
        if (enkel < .5){
            c += stadsglod*exp(-abs(hz - p.y)*7.5)*.085*(1. - .3*gra); float px = fwidth(p.x)*.75;
            // the bridge, far out in the haze
            float bx = p.x - .57, dy = hz - .052 - .020*exp(-bx*bx*7.); vec3 brof = mix(mix(vec3(.34,.38,.44), himmel(.1, 0., natt, skym, gra), .45), vec3(.030,.032,.044), natt); float bro = smoothstep(px + .0030, .0030 - px*.3, abs(p.y - dy))*step(.10, p.x);
            for (int k = 0; k < 2; k++){ float qx = bx + (float(k)*2. - 1.)*.085, top = dy - .175; bro = max(bro, smoothstep(px + .0040, .0040 - px*.3, abs(abs(qx) - .006))*step(top, p.y)*step(p.y, hz)*.95);
                for (int w = 1; w < 6; w++){ float fw = float(w)/5., yy = dy - (1. - abs(qx)/(.080*fw + .004))*.165*(.45 + .55*fw); bro = max(bro, .50*smoothstep(px*1.2, 0., abs(p.y - yy))*step(yy, dy)*step(abs(qx), .080*fw)); } }
            for (int w = 0; w < 9; w++){ float qx = p.x - .13 - float(w)*.105; bro = max(bro, smoothstep(px + .0025, 0., abs(qx))*step(dy, p.y)*step(p.y, hz)*.8); }
            c = mix(c, brof, clamp(bro, 0., 1.)*(1. - .75*dimma)); float lp = fract(p.x*46.) - .5; c += vec3(1.,.74,.42)*natt*exp(-(lp*lp*30. + pow((p.y - dy)/.006, 2.)))*step(.10, p.x)*.75*(1. - .7*dimma);
            for (int k = 0; k < 2; k++){ vec2 q = p - vec2(.57 + (float(k)*2. - 1.)*.085, dy - .182); c += vec3(1.,.12,.08)*natt*exp(-dot(q, q)*9000.)*(.4 + .6*step(.5, fract(t*.5)))*1.4; }
            // the sea
            if (p.y > hz){
                float dj = p.y - hz, per = 1./(dj + .035), kn = clamp(vind/14., .06, 1.4); vec2 q = vec2(p.x*per*1.15 + lut*t*.05, per*1.6 + t*(.06 + .05*kn));
                float v1 = fb(vec3(q.x*1.6, q.y*2.8, t*.20), 5), v2 = rid(vec3(q.x*3.2, q.y*5.2, t*.26), 4), vag = v1*kn;
                float sp = clamp(1. - dj*1.35, 0., 1.); vec3 sj = himmel(clamp(.05 + dj*.85 + vag*.35, 0., 1.), p.x, natt, skym*(1. - gra*.8), gra)*mix(.74, .40, dj*1.4);
                sj = mix(sj, mix(vec3(.05,.17,.22), vec3(.006,.013,.022), natt), .34 + .20*vag); sj *= 1. + .55*vag;
                sj += vec3(.80,.87,.92)*mix(1., .16, natt)*smoothstep(.80 - .10*kn, .98, v2 + .10*v1)*smoothstep(.45, 1.1, kn)*.80;       // white horses from about 6 m/s
                float gx = exp(-pow((p.x - sc.x + vag*.10)/(.035 + dj*.30), 2.)); sj += solf*syns*gx*(.25 + 1.2*smoothstep(.45,.9,v2))*.75*smoothstep(-2., 3., solh);
                float mx = exp(-pow((p.x - .40 + vag*.08)/(.030 + dj*.16), 2.)); sj += vec3(.75,.82,.95)*natt*(1. - gra*.9)*mx*(.10 + .75*smoothstep(.5,.9,v2))*step(-1., mhojd)*(.5 - .5*cos(6.2831853*mfas))*.55;
                float kx = p.x*30. + vag*2.6; float lk = step(h11(floor(kx) + 3.), .55)*exp(-pow(fract(kx) - .5, 2.)*14.)*step(p.x, .16); sj += stadsglod*lk*exp(-dj*5.5)*(.30 + .75*smoothstep(.35,.8,v2))*.62;  // lights on the water
                float tx = p.x + .30 + vag*.06; sj += vec3(1.,.84,.62)*natt*exp(-tx*tx*420.)*exp(-dj*2.0)*(.10 + .55*smoothstep(.40,.85,v2))*.75;
                c = mix(sj, c, .35*exp(-dj*60.));
            }
            // Bo01 and the houses behind the promenade
            float hx = (p.x + 1.05)*17., hi = floor(hx), hh = .035 + .115*pow(h11(hi + 2.), 1.6) + .05*exp(-pow((p.x + .42)*3.2, 2.)); hh *= smoothstep(.20, .02, p.x)*step(p.x, .19); vec3 husf = mix(vec3(.50,.47,.45), vec3(.76,.72,.66), h11(hi + 9.))*(.45 + .5*h11(hi*3. + 1.));
            husf = mix(husf*mix(vec3(1.), vec3(1.,.66,.46), skym)*mix(1., .62, gra), vec3(.017,.018,.025), natt); float hus = smoothstep(hh + px, hh - px, hz - p.y)*step(p.y, hz + .001)*step(.005, hh);
            husf *= .82 + .18*step(.10, fract(hx)); husf += natt*fonster(vec2(hx*4., (hz - p.y)*56.), .30, hi)*.95; c = mix(c, husf, hus);
            float tr = hz - p.y - .016*(.5 + vn(vec3(p.x*42., 1., 1.))) ; c = mix(c, mix(vec3(.10,.15,.10)*.9, vec3(.010,.013,.013), natt), smoothstep(px, -px, tr)*step(p.y, hz)*step(p.x, .20)*.9);
            for (int k = 0; k < 11; k++){ vec2 q = p - vec2(-.90 + float(k)*.105, hz - .010); c += vec3(1.,.74,.40)*natt*(exp(-dot(q, q)*16000.)*1.1 + exp(-dot(q, q)*900.)*.12); }      // lamps along the quay
            // Turning Torso
            vec2 fas; float del, to = torso(p - vec2(-.30, 0.), hz, fas, del), tm = smoothstep(px, -px, to);
            float sida = smoothstep(-.06, .06, fas.x - del*.55), skug = mix(.96, .60, sida); vec3 tf = vec3(.90,.91,.92)*skug*(.80 + .20*step(.32, fract(fas.y)))*mix(vec3(1.), vec3(1.10,.70,.48), skym)*mix(1., .70, gra);
            tf = mix(tf, vec3(.036,.038,.050)*(.7 + .6*skug), natt); tf += natt*fonster(vec2((fas.x + 1.)*3.5 + del*1.4, fas.y), .30, 3.)*1.05; tf += vec3(.62,.68,1.)*blixt*.35; tf = mix(tf, himmel(.12, 0., natt, skym, gra), .10 + .70*dimma*smoothstep(hz, hz - .9, p.y)); c = mix(c, tf, tm);
            float ry = abs(fas.x + .98 - .10*del); c = mix(c, mix(vec3(.96), vec3(.12,.12,.14), natt), smoothstep(.10, .02, ry)*step(to, .01)*.75);          // the steel spine
            vec2 q = p - vec2(-.30, hz - 1.000); c += vec3(1.,.10,.07)*natt*(exp(-dot(q, q)*7000.)*1.6 + exp(-dot(q, q)*420.)*.30)*(.25 + .75*smoothstep(-.2,.6,sin(t*2.6)));
        }
        // rain, snow, fog, lightning
        for (int j = 0; j < 3; j++){
            if (enkel > .5) break; float fj = float(j), sk = (enkel > .5 ? 5. : 10.) + fj*6.; vec2 q = vec2(p.x + p.y*lut*.9, p.y); 
            if (regn > .01){ vec2 g = vec2(q.x*sk*2.1, q.y*sk*.22 - t*(2.3 + .5*fj)*(enkel > .5 ? 0. : 1.)); float h = h21(vec2(floor(g.x), fj)); g.y += h*9.; float h2 = h21(vec2(floor(g.x), floor(g.y) + fj*31.));
                c += mix(vec3(.62,.70,.80), vec3(.30,.34,.42), natt)*step(h2, .16 + .60*regn)*smoothstep(.5, .28, abs(fract(g.x) - .5)*3.4)*smoothstep(0., .5, fract(g.y))*smoothstep(1., .82, fract(g.y))*(enkel > .5 ? .85 : .42 - .08*fj); }
            if (sno > .01){ vec2 g = vec2(q.x*sk*.62 + .35*sin(p.y*5. + t*.5 + fj*2.), p.y*sk*.62 - t*(.38 + .10*fj)*(enkel > .5 ? 0. : 1.)); vec3 h = h33(vec3(floor(g), fj + 2.)); vec2 e = fract(g) - .25 - .5*h.xy; c += vec3(.92,.95,1.)*mix(1., .60, natt)*step(h.z, .25 + .65*sno)*exp(-dot(e, e)*(130. + 90.*fj))*.85; }
        }
        c = mix(c, himmel(.1, 0., natt, 0., 1.)*1.10, dimma*(.40 + .40*fb(vec3(p.x*1.6 + t*.02, p.y*3., t*.02), 4) + .30*smoothstep(-.4, .5, p.y))); c += blixt*vec3(.40,.46,.70)*.42;
        // glass
        float fr = pow(1. - z, 2.4); c *= 1. - .55*smoothstep(.72, 1., r); c += mix(vec3(.42,.58,.78), vec3(.75,.84,.95), 1. - natt)*fr*(.20 + .26*smoothstep(-.2, 1., dot(d, normalize(vec2(-.6,-.8)))));
        c += vec3(1.,.72,.42)*pow(fr, 1.5)*.42*smoothstep(.35, 1., dot(d, normalize(vec2(.95,.30))));                                                       // the star of the system shines on the edge
        vec2 g = vrid(-.62)*u - vec2(-.02, -.80); float gl = exp(-pow(g.x/.30, 2.) - pow((g.y - .30*g.x*g.x)/.046, 2.)); c += vec3(.86,.93,1.)*gl*.30*(enkel > .5 ? .6 : 1.); g = u - vec2(.52,.66); c += vec3(.86,.93,1.)*exp(-dot(g, g)*340.)*.16;
    }
    // rim, and a small mark where the wind comes from
    float kant = exp(-pow((r - 1.)/(.008 + aa*.5), 2.)); c = c*disc + vec3(.50,.66,.84)*(kant*.42 + (1. - disc)*exp(-(r - 1.)*9.)*.060*smoothstep(ext, 1.05, r)); float al = max(disc, kant*.4);
    if (enkel < .5){ vec2 vr = vec2(sin(radians(vfran)), -cos(radians(vfran))), q = vec2(dot(u, vec2(-vr.y, vr.x)), dot(u, vr)); float w = (q.y - 1.04)*.50, pil = smoothstep(aa, -aa, abs(q.x) - w)*step(1.04, q.y)*smoothstep(1.115 + aa, 1.115 - aa, q.y); c = mix(c, vec3(.80,.90,1.), pil*.88); al = max(al, pil*.88); }
    c += (h21(gl_FragCoord.xy) - .5)/255.*al; fragColor = vec4(max(c, 0.), clamp(al, 0., 1.))*qt_Opacity;
}
