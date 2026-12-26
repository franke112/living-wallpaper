// Pass 6, the sea itself, in two kinds (FULL: All out), so that Quiet does not pay for what it never draws
const float PI = 3.14159265;
vec2 turn(vec2 p, float a) { float c = cos(a), s = sin(a); return vec2(c*p.x + s*p.y, -s*p.x + c*p.y); }
vec3 dome(vec3 d, float lod) { return textureLod(domeT, vec2(atan(d.x, d.y)/(2.*PI), 1. - sqrt(asin(clamp(d.z, 0., 1.))/(PI*.5))), lod).rgb; }
float Phi(float x) { float t = 1./(1. + .33267*abs(x)), p = exp(-.5*x*x)*.39894228*t*(.4361836 + t*(-.1201676 + t*.937298)); return x > 0. ? 1. - p : p; }
vec4 big(vec2 p, float l, vec2 k) {                                                 // the great waves; in a storm two seas that cross a little, in patches: no crest comes back beside itself
    vec4 a = textureLod(w0, p/tiles.x, l); if (k.y < .02) return a; vec4 b = textureLod(w0, turn(p, .23)/tiles.x + .37, l); vec2 g = turn(b.xy, -.23), s = a.xy*k.x + g*k.y;
    return vec4(s, a.z*k.x + b.z*k.y, k.x*k.x*max(0., a.w - dot(a.xy, a.xy)) + k.y*k.y*max(0., b.w - dot(b.xy, b.xy)) + dot(s, s));
}
// Towards the shore the waves turn in, slow down, rise and break, whatever the wind, and follow its bends: known for the point of the sea (solid.frag): how far off the stones are, which way is straight out from them, and where along the shore it is.
bool surfOn = false; float shoreS = 0., shoreL = 0.; vec2 outward = vec2(0.), shoreP = vec2(0.);
float ashore(vec2 p) { return max(shoreS + dot(p - shoreP, outward), 0.); }        // metres out from the stones
vec4 surfAt(float s) {                                                              // height, slope outwards, where in the wave (0 = the crest, before it < 0), how high this one is
    float S = s + 5.*(1. - exp(-s/9.)), ph = S*train.y + arrive(shoreL), n = floor(ph + .5), f = (ph - n)*6.2831853, A = train.z*(.30 + 1.15*force(n, shoreL))*(1. - smoothstep(.25, 1., s/train.w))*(.55 + .45*exp(-s/30.) + .4*exp(-s/12.)), g = f + .55*(cos(f) - 1.), b = .5 + .5*cos(g);
    return vec4(A*(2.*pow(b, 2.2) - .75), -A*2.2*pow(b, 1.2)*sin(g)*(1. - .55*sin(f))*6.2831853*train.y*(1. + .5556*exp(-s/9.)), g, A);
}
vec2 crest(vec2 p, float l0, float l1, vec2 two, vec2 bend, vec2 D) { vec4 a = big(p, l0, two), b = textureLod(w1, turn(p + bend*9., .73)/tiles.y, l1); vec2 r = vec2(a.z + b.z, dot(a.xy + b.xy, D)); if (surfOn) { vec4 f = surfAt(ashore(p)); r += vec2(f.x, f.y*dot(outward, D)); } return r; }      // height, and slope away from the eye
vec4 mirrorAt(vec2 px, float s) {                                                   // s: sigma of the pull in frame rows
    vec2 q = (px - mirPart.xy)/mirPart.zw; if (q.y < 0.) q.y = -q.y; q = clamp(q, vec2(0.), vec2(1.)); float l = clamp(log2(max(s, 1.)/8.)/2. + 1., 0., 3.);   // 0: sharp, 1: 8, 2: 32, 3: 128 rows
    vec4 a = l < 1. ? textureLod(mir0, q, 0.) : l < 2. ? textureLod(mir1, q, 0.) : textureLod(mir2, q, 0.), b = l < 1. ? textureLod(mir1, q, 0.) : l < 2. ? textureLod(mir2, q, 0.) : textureLod(mir3, q, 0.); return mix(a, b, l < 1. ? l*l : l < 2. ? l - 1. : l - 2.);
}
float shelterAt(vec2 P) {                                                          // 0..1: the wind comes over the town and the headland: calm water under the shore, waves farther out. shore: the outermost point, and the way the shore runs from there
    vec2 nl = vec2(shore.w, -shore.z), u = -windTo; float c = dot(u, nl); if (c < .02) return 0.; float s = max(dot(shore.xy - P, nl), 0.)/c, w = dot(P + u*s - shore.xy, shore.zw); return (lee.y*exp(-s/lee.x) + (.93 - lee.y)*exp(-s/90.))*smoothstep(-70., 130., w)*smoothstep(.02, .25, c);
}
// Glints: which facets lie under this point of the picture. The slope that the small waves add, in standard deviations, turns slowly in every cell, each at its own pace: a facet lights up and goes out softly.
vec4 h4(ivec2 c) { uint h = uint(c.x*1597 + c.y*51749)*374761393u; h ^= h >> 13; h *= 1274126177u; h ^= h >> 16; uint g = h*2246822519u; g ^= g >> 15; return vec4(h & 65535u, h >> 16, g & 65535u, g >> 16)/65535.; }
vec2 facet(ivec2 c) { vec4 n = h4(c); float p = 6.2831853*(time/1800.*floor(glint2.y*(.65 + .7*fract(n.x*7.31 + n.w*3.7))) + n.y*5.3); n = (n - .5)/.214; return n.xy*cos(p) + n.zw*sin(p); }
vec2 facets(vec2 px, float azTo) {                                                  // cells grow towards the camera; centred on the light, so that they hardly lean
    float y = max(px.y - cam.z, 0.), sc = 1. + y*glint2.x; vec2 q = vec2((px.x - 1920. - cam.x*tan(clamp(azTo, -1.2, 1.2)))/(glint.x*sc), log(sc)/(glint2.x*glint.y)); q.x += .5*floor(mod(q.y, 2.));
    ivec2 i = ivec2(floor(q)); vec2 f = fract(q); f = f*f*(3. - 2.*f); return mix(mix(facet(i), facet(i + ivec2(1, 0)), f.x), mix(facet(i + ivec2(0, 1)), facet(i + 1), f.x), f.y);
}
vec3 lane(vec3 ill, vec2 want, vec2 m, float vs, vec2 xi, float E1, float part_) {               // light from facets that must lean `want`
    vec2 ds = want - m - sqrt(vs*part_)*xi; vs *= 1. - part_; vec3 g = ill*(exp(-.5*dot(ds, ds)/vs)/(6.2831853*vs*max(E1, .01))); return g/(1. + max(g.r, max(g.g, g.b))/glint.w);
}
float cover_(float a, float t, float s) { return smoothstep(t - s, t + s, a*(1. + 2.*s) - s); }      // foam of thickness a on the pattern t
// foam at Q: how much of it covers the water, and how thick it is times that. zA: height of the great waves there, zB: of the middle ones, sB: slope of the larger waves, sA: of all of them
vec2 foamOn(vec2 Q, float zA, float zB, vec2 sB, vec2 sA, vec2 D, vec2 uvB, vec2 fq, vec2 sq, vec2 two, vec4 lodF, float kF, float kMid, float softN, float softO, float edge, float th) {
    vec3 F = textureLod(foamA, Q/tiles.x, lodF.x).rgb*two.x*two.x; if (two.y > .02) F += textureLod(foamA, turn(Q, .23)/tiles.x + .37, lodF.x).rgb*two.y*two.y;
    F += textureLod(foamB, uvB, lodF.y).rgb*clamp(.55 + zA/max(hs, .1)*1.6, .15, 1.2); F *= kF; if (max(F.r*foamy.y, max(F.g*1.4, F.b*foamy.z)) < .015) return vec2(0.);
    vec4 L = textureLod(foamT, fq, lodF.z); float band = smoothstep(.44, .66, textureLod(foamT, sq, lodF.w).a); F.rg *= mix(1., smoothstep(-.5, 1.5, zB/.09), edge);      // the wind draws old foam out into long bands; new foam sits on the small crests that ride on the great ones
    float fr = cover_(min(F.r*foamy.y, lacy.x), L.r, softN), br = cover_(min(F.g*1.4, lacy.y), mix(L.r, L.b, .3), softN), ol = cover_(min(F.b*foamy.z*band*3., lacy.z), mix(L.r, L.b, .5), softO);
    float f = max(max(fr*(.70 + .3*F.r), br), ol*lacy.w)*mix(1., smoothstep(0., .09, th + dot(sB, D)*capil.z), edge); return f*vec2(1., .45*L.g + .45*(1. - L.b) + .3*br - 1.1*(dot(sA, D) + .02));      // no foam on the very edge of a crest: seen flat it would be a loose line of a pixel or two
}
// Far out a row of the picture covers many waves, but what is seen are the crests that stand in front of one another: the sea stays grainy to the horizon. So the small waves are followed only at `most` metres a row,
// and beyond that the way out is counted in rows. x: the way in the tile, y: metres of it a metre covers, z: how much of the slope still shows.
vec3 packed_(float d, float most, float fades) { float hF = cam.w*cam.x, dk = sqrt(most*hF); if (d < dk) return vec3(d, 1., 1.); float r = dk/d; return vec3(dk*(2. - r), r*r, pow(r, 2.*fades)); }
float wrapA(float a) { return mod(a + PI, 2.*PI) - PI; }
struct Ray { vec2 px; float th; float az; vec2 D; vec3 bd; vec3 sunF; vec3 moonF; vec2 wantS; vec2 wantM; vec2 xiS; vec2 xiM; };
#ifdef FULL
const int LANES = 7;
#else
const int LANES = 5;
#endif
int lanes = 0; vec3 laneF[LANES]; vec2 laneW[LANES], laneX[LANES];                  // the shore's lamps whose glitter reaches this point
vec4 optics(Ray q, vec2 m, float var, vec2 mg, float vg) {                          // what the eye meets in water of mean slope m and variance var: light, and how much of it is seen. mg, vg: the same for the glitter
    // facets turned towards the eye count more, facets turned away are hidden
    float sg = sqrt(var), mv = dot(m, q.D), mc = dot(m, vec2(q.D.y, -q.D.x)), a = q.th + mv, r = a/sg, ph = .39894228*exp(-.5*r*r), Ph = Phi(r), E1 = max(sg*(ph + r*Ph), 1e-5), E2 = var*((r*r + 1.)*Ph + r*ph), ga = clamp(E2/E1, .0005, 1.2), e = max(2.*ga - q.th, .0004);
    float Fr = .02 + .98*pow(1. - sin(min(ga, 1.5)), 5.); Fr *= mix(1., look.z, clamp(sg*8., 0., 1.));
    float spread = clamp(mirrorSoft*sg*min(1., ga/sg + .3), 0., 1.);
    // the mirrored sky, then town and bridge in front of it
    float dx = cam.x*2.*mc*ga, ey = cam.x*tan(min(e, 1.4)); vec2 sp = vec2(q.px.x + dx, cam.z - ey); float slod = clamp(log2(max(spread*cam.x*.5/4., 1.)), 0., 7.); vec3 R = vec3(sin(q.az + 2.*mc*ga)*cos(e), cos(q.az + 2.*mc*ga)*cos(e), sin(e));
    vec3 near = textureLod(lowT, clamp((sp - lowPart.xy)/lowPart.zw, vec2(.002), vec2(.998)), slod).rgb, sky = near; float up = smoothstep(.16, .27, e + spread*.35); if (up > 0.) sky = mix(near, dome(R, clamp(log2(max(spread*81., 1.)), 0., 5.)), up); sky *= seaTint;
    vec4 mr = mirrorAt(vec2(q.px.x + dx, cam.z + ey), spread*cam.x*.55); mr.rgb += mr.a*flashSea; vec3 col = (sky*(1. - mr.a) + mr.rgb)*Fr + q.bd*(1. - Fr)*clamp(1. - look.w*mv, .35, 1.8);
    float ch = glint.z*mix(foamLen.z, 1., smoothstep(0., 280., q.px.y - cam.z));      // far away many facets share a pixel: less chance, a more even shimmer
    if (q.sunF.x > 0.) col += lane(q.sunF, q.wantS, mg, vg, q.xiS, E1, ch)*(1. - mr.a); if (q.moonF.x > 0.) col += lane(q.moonF, q.wantM, mg, vg, q.xiM, E1, ch)*(1. - mr.a);
    for (int i = 0; i < lanes; i++) col += lane(laneF[i], laneW[i], mg, vg, laneX[i], E1, ch*.5);
    return vec4(col, E1);
}
void main() {
    vec4 stones = texelFetch(solidT, ivec2(qt_TexCoord0*vec2(textureSize(solidT, 0))), 0); if (mod(stones.r, 2.) > .5) { fragColor = vec4(0., 0., 0., 1.); return; }      // the town stands in front of it here
    vec2 px = part.xy + qt_TexCoord0*part.zw; float hh = atan((px.x - 1920.)/cam.x), az = cam.y + hh; vec2 D = vec2(sin(az), cos(az)); const float RE = 7.43e6;
    float t = max((px.y - cam.z)*cos(hh)/cam.x, sqrt(2.*cam.w/RE)*1.0005), q = sqrt(max(t*t - 2.*cam.w/RE, 0.)), d = RE*(t - q), th = q;                       // th: the angle at which the flat sea is seen, there
    vec2 P = camXY + D*d; float along = d/max(th, .0004)/cam.x*pic.x, across = d/cam.x*pic.x;                    // size of this pixel on the sea
    vec3 res = vec3(textureSize(w0, 0).x, textureSize(w1, 0).x, textureSize(w2, 0).x)/tiles.xyz; float lB = log2(res.y*tiles.y/128.);      // points per metre in the three tiles of waves
    vec2 bend = vec2(textureLod(cnoise, (fract(P/113.)*128. + 1.)/1040., 0.).b, textureLod(cnoise, (fract(P/113.)*128. + 131.)/1040., 0.).b) - .5;
    vec2 two = vec2(1., 0.); if (hs > .3) { float n = textureLod(cnoise, (fract(turn(P, 1.1)/743.)*128. + 521.)/1040., 0.).b, f = 1.5708*smoothstep(.34, .66, n)*smoothstep(.3, .5, hs); two = vec2(cos(f), sin(f)); }
    if (train.z > .01) {
        ivec2 last_ = textureSize(solidT, 0) - 1; vec2 c = qt_TexCoord0*vec2(last_ + 1) - .5, f = fract(c); ivec2 i = ivec2(floor(c)); vec4 a = texelFetch(solidT, clamp(i, ivec2(0), last_), 0), b = texelFetch(solidT, clamp(i + ivec2(1, 0), ivec2(0), last_), 0), e = texelFetch(solidT, clamp(i + ivec2(0, 1), ivec2(0), last_), 0), g = texelFetch(solidT, clamp(i + 1, ivec2(0), last_), 0);
        if (max(max(a.b, b.b), max(e.b, g.b)) < 500.) { vec4 m = mix(mix(a, b, f.x), mix(e, g, f.x), f.y); shoreS = m.b; shoreL = m.a; shoreP = camXY + D*d; float t = m.g + cam.y + PI; outward = vec2(sin(t), cos(t)); surfOn = shoreS < train.w; }
    }
    float near_ = 1. - smoothstep(foamLen.w*.19, foamLen.w, along); if ((hs > .15 || surfOn) && near_ > .01) {                               // high waves hide what is behind them: the ray goes down through the heights until it meets the water
        float top = max(hs*.85, surfOn ? train.z*2.2 : 0.)*near_, za = top, fa = -1., ga = 0., zh = 0., l0 = max(log2(max(across, along*.25)*res.x), 0.), l1 = max(log2(max(across, along*.25)*res.y), 1.3 + lB);
        
#ifdef FULL
        const int n = 14;
#else
        const int n = 9;
#endif
        float dz = 2.*top/float(n - 1); for (int i = 0; i < n; i++) {
            float z = top - dz*float(i); vec2 s = crest(P - D*z/th, l0, l1, two, bend, D)*near_; float f = s.x - z, g = dz*(s.y/th + 1.);
            if (f < 0. && i > 0 && ga > 0. && g < 0.) {                             // under the surface neither here nor there, but the slopes say that a crest stands between: ask at its top
                float u = ga/(ga - g), w = 1. - u, top_ = w*w*((1. + 2.*u)*fa + u*ga) + u*u*((3. - 2.*u)*f - w*g); if (top_ > 0.) { float zq = za - dz*u, fq = crest(P - D*zq/th, l0, l1, two, bend, D).x*near_ - zq; if (fq >= 0.) { z = zq; f = fq; } } }
            if (f >= 0.) { zh = mix(za, z, fa/(fa - f)); float h = crest(P - D*zh/th, l0, l1, two, bend, D).x*near_ - zh; zh = h >= 0. ? mix(za, zh, fa/(fa - h)) : mix(zh, z, h/(h - f)); break; }      // once more, closer: smooth edges
            za = z; fa = f; ga = g; }
        P -= D*zh/th;
    }
    float gs = gustFar(P, windTo, gustDrift, gustLen, along), calm = 1. - shelterAt(P), U = max(.25, (wind + (gust - wind)*gs)*calm), k = U/max(wind, .3), kShort = clamp(pow(k, 1.3), .15, 2.2), kMid = clamp(mix(1., k, .45), .4, 1.5);
    // slopes: mean and variance over the pixel. The tiles are bent a little and the small waves come in patches, so that nobody sees a tile twice
    float patch_ = textureLod(cnoise, (fract(turn(P, .5)/vec2(271., 137.))*128. + 391.)/1040., 0.).b;
    patch_ = mix(patch_, .5, smoothstep(18., 60., along)); kShort *= clamp(.35 + 1.3*patch_, .3, 1.5)*look.y*mix(1., foamLen.y, smoothstep(8., 18., U)); float grown = mix(.16, 1., smoothstep(.05, .34, calm)); kMid *= clamp(.7 + .6*patch_, .6, 1.3)*look.x*grown;      // grown: a wind off the land has had no way to raise waves yet, close under it
    two *= (.35 + .65*calm)*grown; vec4 run = vec4(0.); float shallow = 0., offS = 0.; if (surfOn) { offS = ashore(P); run = surfAt(offS); shallow = 1. - smoothstep(.15, 1., offS/breaks()); two *= 1. - .5*shallow; }
#ifdef FULL
    int R = int(glint2.w); float nearS = 1. - smoothstep(.8, 2.6, along); if (R > 0 && nearS > .01) {      // the small waves have a front and a back too: the same search once more, among their heights
        vec2 u0 = turn(P + bend*11., 1.46)/tiles.z, u1 = turn(D, 1.46)/tiles.z; vec4 b = textureLod(w1, turn(P + bend*9., .73)/tiles.y, lB); float l2 = max(log2(max(across, along*.25)*res.z), 0.) + calmer, hk = kShort*nearS*capil.z, top = .16*min(U/7., 1.4)*hk, tt = max(th + dot(b.xy*kMid, D), .45*th), za = top, fa = -1., zh = 0., dz = 2.*top/float(R);
        for (int i = 0; i <= R; i++) { float z = top - dz*float(i), f = textureLod(w2, u0 - u1*(z/tt), l2).z*hk - z; if (f >= 0.) { zh = i == 0 ? z : mix(za, z, fa/(fa - f)); break; } za = z; fa = f; }
        P -= D*zh/tt;
    }
#endif
    float dP = dot(P - camXY, D); vec3 c1 = packed_(dP, crests.x, crests.z), c2 = packed_(dP, crests.y, crests.w); c2.z *= mix(1.45, 1., c1.z); vec2 P1 = camXY + D*c1.x, P2 = camXY + D*c2.x;
    int N = int(samples); vec2 uv1 = turn(P1 + bend*9., .73)/tiles.y, uv2 = turn(P2 + bend*11., 1.46)/tiles.z, D1 = turn(D, .73)/tiles.y, D2 = turn(D, 1.46)/tiles.z;
    float st = along/float(N), fp = max(across, st*.75), iN = 1./float(N); vec3 lod = max(log2(max(vec3(fp, max(across*c1.x/dP, st*c1.y*.5), max(across*c2.x/dP, st*c2.y*.5))*res, vec3(1e-3))), vec3(0.)); lod.x += smoothstep(8., 40., along);      // the long waves far out would be lines across the whole picture
#ifdef FULL
    vec2 uv3 = turn(P + bend*5., 2.36)/(tiles.z*.3237), D3 = turn(D, 2.36)/(tiles.z*.3237); float l3 = max(log2(max(fp*res.z/.3237, 1e-3)), 0.), k3 = kShort*wrinkles*(1. - smoothstep(1., 5., along)); lod.z += calmer;
#endif
    float slick = smoothstep(.7, 2.6, U), cap = (capil.x + capil.y*U)*slick + .0000035 + rain*.012, sz = capil.z*capil.z;
    vec2 shp = P + sunDir.xy/max(sunDir.z, .06)*cloudBase - drift; float shade = shareSun >= 0. ? textureLod(shadeT, shp/32768., 0.).r : 1.; vec3 E = (sunIll*max(sunDir.z, 0.)*shade + skyAmb*PI)/PI;      // white paper here
    // the parts of the glitter that are the same for every wave: which way a facet must lean, and how much of the light it sends on
    Ray ray; ray.px = px; ray.th = th; ray.az = az; ray.D = D; ray.sunF = ray.moonF = vec3(0.); ray.wantS = ray.wantM = ray.xiS = ray.xiM = vec2(0.);
    vec3 V = normalize(vec3(-D, max(th, .001))); float vMost = .5*(cap + .06*k + sz*(kShort*kShort + 1.)*.02);
    if (sunIll.x > 1e-4 && sunDir.z > -.02) { vec3 h = normalize(V + vec3(sunDir.xy, max(sunDir.z, .0005))); ray.wantS = -h.xy/h.z; if (dot(ray.wantS, ray.wantS) < 18.*vMost) { vec3 gold = mix(dot(sunIll, vec3(.2126, .7152, .0722))*vec3(1.12, 1., .74), sunIll, .30 + .70*smoothstep(.04, .26, sunDir.z)); ray.sunF = gold*(shade*(.02 + .98*pow(1. - clamp(dot(V, h), 0., 1.), 5.))/(4.*pow(h.z, 4.))) + 1e-9; ray.xiS = facets(px, wrapA(atan(sunDir.x, sunDir.y) - cam.y)); } }
    if (moonGlit > .01 && moonDir.z > 0.) { vec3 h = normalize(V + moonDir); ray.wantM = -h.xy/h.z; if (dot(ray.wantM, ray.wantM) < 18.*vMost) { ray.moonF = moonIll*(shade*(.02 + .98*pow(1. - clamp(dot(V, h), 0., 1.), 5.))/(4.*pow(h.z, 4.))) + 1e-9; ray.xiM = facets(px, wrapA(atan(moonDir.x, moonDir.y) - cam.y)); } }
    if (lampLight > 0.) {                                                          // each lamp has a lane of its own towards us: here a lamp stands at a real distance, not at the sky's
        int first = 0; for (int i = 1; i < LAMPS; i++) if (abs(LAMP[i].w - px.x) < abs(LAMP[first].w - px.x)) first = i;
        float reach = 5.*(.004 + .0052*U + rain*.02 + sz*.004);
        for (int j = 0; j < 2*LANES + 1 && lanes < LANES; j++) { int i = first + ((j & 1) == 1 ? (j + 1)/2 : -j/2); if (i < 0 || i >= LAMPS) continue;
            vec3 to = LAMP[i].xyz - vec3(P, 0.); float d2 = dot(to, to); vec3 h = normalize(V + to/sqrt(d2)); vec2 w = -h.xy/h.z; float r = dot(w, w)/reach; if (r > 1.) continue;
            laneF[lanes] = LAMPI[i]*(lampLight*(1. - smoothstep(.6, 1., r))/d2*(.02 + .98*pow(1. - clamp(dot(V, h), 0., 1.), 5.))/(4.*pow(h.z, 4.))); laneW[lanes] = w; laneX[lanes] = facets(px, wrapA(atan(LAMP[i].x - camXY.x, LAMP[i].y - camXY.y) - cam.y)); lanes++; }
    }
    bool lit = ray.sunF.x > 0. || ray.moonF.x > 0. || lanes > 0; float vS = lit ? textureLod(w2, vec2(.5), 12.).w*kShort*kShort*sz : 0.;      // vS: how steep the smallest waves are; the glitter follows them only in part (glint2.z), the rest is chance: calm
    // foam
    float Uf = max(U, mix(U, wind*calm, .7)), kF = foamy.x > 0. ? pow(Uf/max(wind, 1.), 1.7) : 0., foam = 0., thick = 0.; bool white = kF > .02;        // a wave goes on breaking through a short lull
#ifdef FULL
    const float rough = 0.; float ST = st;
#else
    const float rough = .15; float ST = along*1.25;      // one look for the whole pixel: a softer edge, or it would be a staircase
#endif
    vec2 fq = (P - foamDrift)/24., sq = vec2(dot(P, windTo), dot(P, vec2(-windTo.y, windTo.x)))/sweep, Ds = vec2(dot(D, windTo), dot(D, vec2(-windTo.y, windTo.x)))/sweep; vec4 lodF = vec4(0.); if (white) lodF = max(log2(max(across*1.4, ST*mix(.14, .25, smoothstep(2., 14., along)))*vec4(vec2(textureSize(foamA, 0).x)/tiles.xy, 1024./24., 1024./sweep.y)), vec4(0.));
    float softN = foamy.w + rough + .55*smoothstep(1.5, 6., lodF.z), softO = foamy.w + rough + .55*smoothstep(1.5, 6., lodF.w), edge = near_*smoothstep(.15, .5, hs);
    vec2 m = vec2(0.), mg = vec2(0.); float v = 0., s2 = 0., hgt = 0., zA = 0.; vec2 mB = vec2(0.); vec4 sum = vec4(0.);
    for (int i = 0; i < N; i++) {
        float o = (float(i) + .5)*st - .5*along; vec4 a = big(P + D*o, lod.x, two), b = textureLod(w1, uv1 + D1*o*c1.y, lod.y), c = textureLod(w2, uv2 + D2*o*c2.y, lod.z); a.xy *= mix(crests.z*.6, 1., c1.z); if (surfOn) { vec4 r = surfAt(ashore(P + D*o)); a.xy += r.y*outward; a.z += r.x; a.w += r.y*r.y; } b.xyz *= c1.z; c.xyz *= c2.z;
        vec2 sB = a.xy + b.xy*kMid, sS = c.xy*kShort; float vi = max(0., a.w - dot(a.xy, a.xy)) + max(0., b.w - dot(b.xy, b.xy))*kMid*kMid + max(0., c.w - dot(c.xy, c.xy))*kShort*kShort, hi = a.z + b.z*kMid;
#ifdef FULL
        if (k3 > .01) { vec4 c3 = textureLod(w2, uv3 + D3*o, l3); sS += turn(c3.xy, -.9)*k3; vi += max(0., c3.w - dot(c3.xy, c3.xy))*k3*k3; }      // All out: the same small waves once more, a third as long and across the others
#endif
#ifdef FULL
        if (white) { vec2 f = foamOn(P + D*o, a.z, b.z, sB, sB + sS, D, uv1 + D1*o, fq + D*o/24., sq + Ds*o, two, lodF, kF, kMid, softN, softO, edge, th)*iN; foam += f.x; thick += f.y; }
#endif
#ifdef FULL
        {                                                         // All out: every look at the water is mirrored by itself: broken streaks, sharp edges
            ray.bd = (body + stirred*shallow + foamLen.x*vec3(.90, 1., .92)*smoothstep(.45, 1.3, hs))*E*(1. + .6*max(hi, 0.)/max(hs, .3)); float w = .5*(vi*sz + cap); vec4 r = optics(ray, (sB + sS)*capil.z, w, (sB + sS*glint2.z)*capil.z, w + .5*vS*(1. - glint2.z*glint2.z) + .000012); sum += vec4(r.rgb*r.a, r.a);
        }
#else
        { vec2 s = sB + sS; m += s*iN; mB += sB*iN; zA += a.z*iN; mg += (sB + sS*glint2.z)*iN; s2 += dot(s, s)*iN; v += vi*iN; hgt += hi*iN; }
#endif
    }
    vec3 col;
#ifdef FULL
    col = sum.rgb/sum.a;
#else
    if (white) { vec2 f = foamOn(P, zA, hgt - zA, mB, m, D, uv1, fq, sq, two, lodF, kF, kMid, softN, softO, edge, th); foam = f.x; thick = f.y; }      // once for the whole pixel
    {
        ray.bd = (body + stirred*shallow + foamLen.x*vec3(.90, 1., .92)*smoothstep(.45, 1.3, hs))*E*(1. + .6*max(hgt, 0.)/max(hs, .3));                                    // light from the depth; high waves are full of air: lighter, greener
        float w = .5*(v + max(0., s2 - dot(m, m))*sz + cap); col = optics(ray, m*capil.z, w, mg*capil.z, w + .5*vS*(1. - glint2.z*glint2.z) + .000012).rgb;
    }
#endif
    if (surfOn && train.z > .12) {                                                 // the wave breaks as it comes in: white over the crest and down its front, a net of foam behind it, and the water before the stones is never still
        float l = max(log2(max(across*1.4, along*.2)*1024./24.), 0.); vec4 L = textureLod(foamT, fq + vec2(0., .13), l), M = textureLod(foamT, fq*.31 + .4, max(l - 1.7, 0.));
        float big_ = smoothstep(.16, .75, run.w)*(1. - smoothstep(.35, .95, offS/breaks())), head = smoothstep(-1.9, -.5, run.z)*(1. - smoothstep(.1, 1.1, run.z)), tail = run.z > 0. ? exp(-run.z*.75) : exp((-6.28 - run.z)*-.75 - 4.7), churn = exp(-offS/(2. + 9.*train.z))*smoothstep(.12, .7, train.z);
        float much = max(max(head*big_*1.15, tail*big_*.62*(.55 + .9*M.a)), churn*(.5 + .7*M.a)), f = cover_(min(much, .97), mix(L.r, L.b, .35), softN + .06); if (f > foam) { thick = f*(.45*L.g + .45*(1. - L.b) + .22*head); foam = f; }
    }
    if (rain > .02) {                                                              // rain on the sea: the nearest water is 142 m away and a drop's splash there is less than a pixel. What is seen is a skin that turns matt and a little lighter, with a grain so fine that it is new every moment
        vec2 cell = floor(gl_FragCoord.xy*vec2(.5, 1.)); vec3 h = fract(vec3(cell.xyx)*vec3(.1031, .1030, .0973)); h += dot(h, h.yzx + 33.33); h = fract((h.xxy + h.yzz)*h.zyx);
        float beat = time*12. + h.x, id = mod(floor(beat), 1009.); vec3 g = fract(vec3(cell.x + id*7.13, cell.y + id*3.71, cell.x - id*5.37)*vec3(.1031, .1030, .0973)); g += dot(g, g.yzx + 33.33); float r = fract((g.x + g.y)*g.z);
        float close_ = exp(-(d - 140.)/330.), hard = rain*(.55 + .9*patch_); col = mix(col, foamCol*E, hard*(.045 + close_*.30*smoothstep(1. - .16*hard, 1., r)*(1. - fract(beat))));
    }
    if (foam > .001) {                                                              // foam lies on the wave: lit and shaded with it, thick and white where the crest has just broken, a thin veil where it is old. Hardly as blue as the sky that lights it
        float tk = thick/foam, day = dot(sunIll, vec3(.2126, .7152, .0722))*max(sunDir.z, 0.)*shade/PI, all_ = max(dot(E, vec3(.2126, .7152, .0722)), 1e-6), part = clamp(day/all_, 0., 1.);
        float lie = 1. - part*clamp(1.1*dot(m, sunDir.xy)/max(sunDir.z, .3), -.45, .45) - (1. - part)*clamp(1.5*dot(m, D), -.30, .30);
        col = mix(col, foamCol*clamp(.62 + 1.0*tk, .55, 1.30)*lie*mix(E, vec3(all_), .22), clamp(foam, 0., .97)*mix(.48, 1., smoothstep(.18, .62, tk)));
    }
    if (stones.r > 1.5) {                                                            // where the sea meets the stones: a dark wet line in calm water, white water in wind
        float sw = fract(arrive(shoreL)), wash = surfOn ? smoothstep(0., .10, sw)*exp(-sw*2.6) : .5, high = surf.x + surf.y*max(train.z*1.3, .02)*(.55 + .9*wash), reach = clamp(high*cam.x*cam.w/(d*d) + 1.6, 2.2, 13.), rim = 0.;
        for (int j = 1; j <= 8; j++) { float dy = reach*float(j)/8.; vec2 q = (px - vec2(0., dy) - rTown.xy)/rTown.zw; if (q.y < 1. && q.y > 0. && q.x > 0. && q.x < 1. && textureLod(townS, q, 0.).r > .5) { rim = 1. - float(j - 1)/8.; break; } }
        if (rim > 0.) { col *= 1. - surf.z*rim*rim; float much = surf.w*smoothstep(.03, .75, train.z)*(.35 + .85*wash);
            if (much > .01) { float l = max(log2(max(across*1.4, along*.14)*1024./24.), 0.); col = mix(col, foamCol*1.05*E, cover_(min(much*rim, .93), mix(textureLod(foamT, fq, l).r, .5, .35), .22)*.95); } }
    }
    vec3 be = (vec3(5.8e-6, 13.6e-6, 33.1e-6)*.8 + mix(vec3(.84, 1., 1.24), vec3(1.), foggy)*max(2e-6, 3.912/vis - 13.6e-6)), tr = exp(-be*d); vec3 hz = mix(textureLod(lowT, (vec2(px.x, cam.z - 26.) - lowPart.xy)/lowPart.zw, 2.).rgb, fogAt(px.x, 0.), foggy);
    fragColor = vec4(col*tr + hz*(1. - tr), 1.);
}
