#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// A storm at the stones (Surge.qml): every wave that arrives (surf.glsl, the same clock as the sea's) runs up between the stones and over them, bursts where it meets them, is thrown in over the walk and runs back. Laid over the finished picture.
// Spray flies as thrown things do: a drop that is at p after t seconds left with the speed (p.x/t, (p.y + g t t/2)/t). So the pattern of a burst is drawn once, over its speeds, and every point of the picture asks which speed would have brought water here.
layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix; float qt_Opacity; vec4 box; vec4 cam; vec4 train; float slant; float period; float hs; float spray; vec2 windTo; float wind; vec3 lit; vec3 lamps; vec3 glow; vec3 balance; vec4 curve; vec4 colour; float vis; float most; float pix; float lampMost;
};      // box: the part of the frame. hs: height of the waves at the stones m. lit: white water in the light of now; lamps: under the lamps, for the measure in stones.frag; glow: the sun through it. most: the walk's height over the sea m. pix: pixels of the frame that a point of the screen covers
layout(binding = 1) uniform sampler2D strandT;
layout(binding = 2) uniform sampler2D net;
layout(binding = 3) uniform sampler2D coastT;
layout(binding = 4) uniform sampler2D stoneT;
#include "film.glsl"
#include "surf.glsl"
const float CELL = 40.;                                                             // pixels of the frame for each burst
vec4 tex(vec2 p, float perPixel) { return textureLod(net, p, max(log2(max(perPixel*1024., 1e-3)), 0.)); }      // perPixel: how much of the pattern a pixel covers
vec4 shoreAt(float x) {                                                             // row of the waterline, pixels a metre there, metres along the shore; w 0: no shore in this column
    float sx = x*.5 - .5, s0 = floor(sx), cx = clamp(x/32., 0., 119.99), c0 = floor(cx); vec4 a = texelFetch(strandT, ivec2(clamp(int(s0), 0, 1919), 0), 0), b = texelFetch(strandT, ivec2(clamp(int(s0) + 1, 0, 1919), 0), 0), c = texelFetch(coastT, ivec2(int(c0), 0), 0), e = texelFetch(coastT, ivec2(int(c0) + 1, 0), 0);
    if (min(min(a.b, b.b), c.w) < .5) return vec4(0.); float y = mix(a.g, b.g, sx - s0); return vec4(y, (y - cam.z)/cam.w, e.w < .5 ? c.z : mix(c.z, e.z, cx - c0), 1.);      // a metre at the distance d is as many pixels as the row says: k = (row - horizon)/height
}
float runs(float q) { return hs*(.30 + 3.0*q*q); }                                  // how high up a wave of strength q would run on a slope without end
void main() {
    vec2 px = box.xy + qt_TexCoord0*box.zw; vec4 here = shoreAt(px.x); if (here.w < .5) discard;
    float k = here.y, l = here.z, Y = (here.x - px.y)/k, d = cam.x/k, fine = pix/k; if (Y < -1.5 || Y > most + min(3. + 9.*hs, 14.)) discard;      // Y: m over the sea if it stood at the waterline
    float hh = (px.x - 1920.)/cam.x, az = cam.y + hh, blow = (windTo.x*cos(az) - windTo.y*sin(az))*wind, od = 0., mist = 0.;      // the wind across the picture
    float drop = 150.*max(.65*pix, 1.)/k;                                           // metres that one tile of drops covers: a drop is about three pixels of a 4K screen
    float top = textureLod(stoneT, qt_TexCoord0, 0.).r;                             // 1: on top of a stone, 0: in the gap between two
    vec2 flat_ = px*.085, go = vec2(train.x*.03125, 0.), warp = vec2(tex(flat_*.055 + .13 + go, pix*.0047).a, tex(flat_*.055 + .61 + go, pix*.0047).a) - .5, fineWarp = vec2(tex(flat_*.23 + .37 + go, pix*.02).a, tex(flat_*.23 + .83 + go, pix*.02).a) - .5;      // nothing flies quite straight
    if (spray > .01) for (int j = -3; j <= 3; j++) {                                // the bursts near enough to reach here
        float c = floor(px.x/CELL) + float(j), own = floor(arrive(shoreAt(clamp((c + .5)*CELL, 1., 3830.)).z)), jit = h11(c*3.1 + own*17.9), xc = (c + .5 + 1.1*(jit - .5))*CELL; vec4 at = shoreAt(clamp(xc, 1., 3830.)); if (at.w < .5) continue;
        float a = arrive(at.z), n = floor(a), q = force(n, at.z), r = h11(c*17.3 + n*5.7), r2 = h11(c*7.7 + n*11.3), near = 1. - smoothstep(.70, 1., abs(px.x - xc)/(3.1*CELL)); if (near <= 0.) continue;
        float R = min(runs(q), most + 1.), up0 = R*(.10 + .70*r2), t = fract(a)*period - .10 - .55*(up0/max(R, .1)), H = min(spray*hs*(.35 + 4.9*pow(.62*q + .38*r, 2.3)), 11.); if (t < .04 || H < .3 || r2*.55 > q) continue;      // up0: it bursts somewhere up among the stones, not in a line; H: how high it flies
        float over = smoothstep(.40, .85, q)*smoothstep(.6, 1.6, H), V = sqrt(19.62*H), X = (px.x - xc)/at.y, seed = h11(c + n*7.), high = smoothstep(1.5, 5., H), slope = (h11(c*5.9 + n) - .5)*1.1 + clamp(blow*.012, -.25, .25);
        float ground = mix(up0, max(up0, most + .35), over*smoothstep(.10, 1.3, t)), Yb = (at.x - px.y)/at.y; if (Yb - ground > 1.15*H + 2.) continue;      // the whole burst goes in over land: what leaves from the stones comes down on the walk
        for (int i = 0; i < 4; i++) {                                               // the wave goes on pushing for a while
            float ti = t - float(i)*.13*(1. + H*.07); if (ti < .04) break; float turn_ = min(ti*1.6, 1.), x = X - blow*.16*ti*ti/(1. + ti) + (warp.x*1.7 + fineWarp.x*.55)*turn_, y = Yb - ground + 4.905*ti*ti + (warp.y*1.1 + fineWarp.y*.4)*turn_; vec2 v = vec2(x, y)/(ti*V);      // v: the speed it left with, as a share of the greatest
            float up = v.y, open_ = mix(.34, .12, high) + up*mix(.80, .60, high), lean = v.x/max(open_, .1) - slope; if (up < -.02 || abs(lean) > 1.8) continue; float dA = fine/(ti*V*max(open_, .1)), dR = fine/(ti*V);
            float tips = tex(vec2(lean*.13 + seed*7., seed*3.1), dA*.13 + .004).a, jet = mix(.25, 1.15, smoothstep(.36, .64, tips))*(1. - .07*float(i)), edge = smoothstep(jet, jet*.42, up)*smoothstep(-.02, .12, up)*exp(-lean*lean*2.)*smoothstep(.03, .22, ti);      // it goes up in tongues
            float a1 = tex(vec2(lean*.34 + seed*5., up*.20 + seed), max(dA*.34, dR*.20)).r, F = ti*V/drop, e2 = floor(log2(max(F, 1e-3))), F0 = exp2(e2), b0 = tex(v*F0 + seed*7., fine/drop*F0/F).b, b1 = tex(v*F0*2. + seed*7., fine/drop*2.*F0/F).b, b = mix(b0, b1, smoothstep(.25, .75, log2(F) - e2));      // the drops: the pattern grows with the burst, so the next finer one takes over and a drop stays as small as it was
            float thin = 1./(1. + .8*ti*ti), much = near*edge*(1.15 - .2*float(i))*thin*(.35 + .75*smoothstep(.30, .75, a1));
            float low = Yb - ground + .5*fineWarp.y, land = smoothstep(-.55, .10, low)*mix(1., 1. - .75*top, smoothstep(1.1, .1, low)*step(Y, most));      // it rises from behind the stones in front of it
            much *= land; od += 1.35*smoothstep(1. - .62*much, 1.18 - .62*much, b)*smoothstep(0., .06, much); mist += .16*much;
        }
        float tm = max(t - .2, 0.), rise = 1. - exp(-tm*2.), hm = H*.55*rise, xm = X - blow*.30*tm; vec2 m = vec2(xm/(1.6 + 1.6*tm + .25*H), (Yb - ground - hm*.6)/(.6 + hm*.75)); float soft = tex(vec2(xm*.021 + seed, (Yb - tm*.8)*.03 + seed*3.), .006).a;      // the finest of it hangs in the air and goes with the wind
        mist += .55*near*exp(-dot(m, m)*1.5)*smoothstep(.1, .7, tm)*exp(-tm*.85)*smoothstep(period, period*.7, t)*smoothstep(.7, 3.5, H)*(.15 + 1.5*smoothstep(.30, .75, soft))*smoothstep(-1., .3, Y);
    }
    // The water that runs up. It fills the gaps between the stones first and goes over their tops last, and stays longest in the gaps on its way back. What gets over the crest of the stones spreads out on the walk and lies there for a while
    float a = arrive(l), n = floor(a), q = force(n, l), t = fract(a)*period, dl = abs(shoreAt(min(px.x + 8., 3830.)).z - l)/8.*pix, w1 = tex(vec2(l*.017, n*.37), max(.003, dl*.05)).a - .5, w2 = tex(vec2(l*.083, n*.61), max(.004, dl*.25)).a - .5, w3 = (tex(vec2(l*.23, n*.23), max(.012, dl*.7)).a - .5)*smoothstep(.30, .12, dl);
    float full = runs(q)*max(1. + 1.3*w1 + 1.5*w2 + 1.1*w3, .15), R = min(full, most + .1), t1 = .45 + .30*sqrt(R), t2 = t1*(1.5 + 1.5*(1. - top)), lev = t < t1 ? R*(1. - (1. - t/t1)*(1. - t/t1)) : R*max(1. - pow((t - t1)/t2, 1.4), 0.);
    float deep = lev - Y - (top - .42)*1.15 + .5*fineWarp.y, back = smoothstep(t1*.8, t1 + t2*.7, t), show = smoothstep(.15, .5, hs)*smoothstep(-1.5, -.5, Y)*smoothstep(0., .25, lev), stoneArea = smoothstep(most + .25, most - .1, Y);
    vec2 g = vec2(px.x/k, Y*1.7 + lev*.35) + warp*1.6 + fineWarp*.5; float lace = .45*tex(g/23. + n*.21, fine/23.).b + .55*tex(g/9.7 + .3, fine/9.7).b, front = smoothstep(1.2, .1, lev - Y)*(1. - back);
    float fresh = tex(g/5.3 + vec2(.2, t*.05), fine/5.3).b, body = .5*lace + .5*fresh;
    od += show*stoneArea*smoothstep(-.12, .40, deep)*mix(mix(.22 + 1.1*smoothstep(.38, .90, body), 1.9*smoothstep(.18, .75, body), front), 1.0*smoothstep(.42, .95, body)*(1. - .8*top), back);      // white where it climbs, clear water with threads of foam behind, and at last only what drips out of the gaps
    float foot = smoothstep(1.3, -.2, Y + (top - .5)*.8 + .7*fineWarp.x)*smoothstep(-.2, .5, lev - Y + .4); od += show*stoneArea*foot*mix(1.5, .7, back)*smoothstep(.25, .75, tex(vec2(px.x/k*.055, Y*.21 + n*.3) + fineWarp*.05, fine*.055).b);      // no line where the sea ends: the foam goes on in among the lowest stones
    // over the crest
    float past = max(full - most, 0.)*spray, tb = t - t1*.75, spread = min(past*.60, 2.6)*(1. - exp(-max(tb, 0.)*1.6)), Yo = Y - most + .1, dry = exp(-max(tb, 0.)*.45), sheet = smoothstep(.05, .45, spread)*smoothstep(0., .40, spread*(1. + .8*w2 + .6*fineWarp.x) - Yo)*smoothstep(-.35, 0., Yo)*step(0., tb); vec2 fl = vec2(px.x/k*.10, Yo*.9 - spread*.6 + n*.3) + fineWarp*.1;
    od += sheet*dry*.9*smoothstep(.42 + .30*(1. - dry), .85, tex(fl, fine*.5).r);
    float a0 = n - 1., wasFull = runs(force(a0, l))*max(1. + 1.3*(tex(vec2(l*.017, a0*.37), .003).a - .5) + 1.5*(tex(vec2(l*.083, a0*.61), .004).a - .5), .15), puddle = smoothstep(0., .7, min((max(wasFull, full*step(t1, t)) - most + .8)*.55, 1.2)*spray*(1. + .8*fineWarp.x) - Yo)*smoothstep(-.35, 0., Yo)*.7;      // the ground is dark where this wave or the one before has been
    float reach = min(hs*(2.4 + 2.4*w1 + 1.4*w2), most + .1), soaked = smoothstep(-.2, .7, reach - Y - (top - .5)*.6)*smoothstep(-.45, .05, Y + .5*fineWarp.x)*smoothstep(.12, .40, hs);
    // Wet stone is dark and shines. Every stone remembers the last four waves: dark at once where the water has been, dry again from the tops down; the lowest are never dry
    for (int i = 0; i < 4; i++) { float m = n - float(i), age = fract(a) + float(i), hi = i == 0 ? (t < t1 ? lev : R) : min(runs(force(m, l))*max(1. + 1.3*(tex(vec2(l*.017, m*.37), .003).a - .5) + 1.5*(tex(vec2(l*.083, m*.61), .004).a - .5), .15), most + .1);
        soaked = max(soaked, smoothstep(-.35, .45, hi + .25 - Y - (top - .5)*.5 + .6*fineWarp.y)*smoothstep(-1.2, -.3, Y)*(1. - age*age*mix(.045, .0625, top))*smoothstep(.12, .40, hs)); }
    float first = texelFetch(strandT, ivec2(clamp(int(px.x*.5), 0, 1919), 0), 0).r; soaked *= smoothstep(most + .4, most - .9, Y + (top - .5)*.9 + 1.8*fineWarp.y + 1.2*warp.x)*smoothstep(1., -2., px.y - first);      // stone only, never the sea in front of it
    float wet = max(.46*soaked, .36*puddle), shine = soaked*smoothstep(.55, 1., top)*.12;
    float al = 1. - exp(-od - .8*mist), haze = exp(-3.912/vis*d); if (al + wet < .004) discard;
    float under = textureLod(stoneT, vec2(qt_TexCoord0.x, (here.x - min(Y, most + .2)*k - box.y)/box.w), 0.).g; vec3 la = lamps*under*under; la /= 1. + max(la.r, max(la.g, la.b))/lampMost;      // after dark it is seen only where the lamps of the walk reach
    vec3 c = (lit + la)*(.92 + .30*exp(-od*.55))*(1. - .22*(1. - top)*stoneArea*exp(-mist)) + glow*exp(-od*.9); al *= haze; wet *= haze*(1. - al); shine *= haze*(1. - al);
    fragColor = vec4(calm(srgb(film(c*balance, curve)), colour)*(al + shine), al + wet)*qt_Opacity;
}
