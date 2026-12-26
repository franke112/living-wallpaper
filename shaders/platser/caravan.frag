#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// A caravan (ui/platser/Caravan.qml): camels with loads and riders, and the one who leads them, walking. Drawn from round parts, the far ones first, each lit by sun, sky and lanterns.
layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix; float qt_Opacity; float dir; float focal; float low; vec4 box; vec4 rLand; vec4 curve; vec4 colour; vec3 balance; float lantern; vec3 amb; float air; vec3 sun; float beat; vec3 toSun; float seed; vec3 fogCol; float level;
    vec4 a0; vec4 a1; vec4 a2; vec4 a3; vec4 a4; vec4 a5; vec4 a6; vec4 a7; vec4 a8; vec4 a9;
};      // a: x, y of the feet and pixels to a metre, then kind (1 loaded, 2 ridden, 3 on foot) + where in the step. low: our height over the sand/distance, 0: no shadow to see. toSun: right (the way they walk), up, towards us
layout(binding = 1) uniform sampler2D farT;
#include "film.glsl"
float hash(float x) { return fract(sin(x*127.1 + seed*3.7)*43758.5453); }
vec4 C = vec4(0.); float S = 1.; vec2 U = vec2(0.), L0 = vec2(0.); float lampOn = 0., inner = 0.;      // inner: how deep inside the whole animal, m
void part(vec2 v, float d, vec3 al, float dim) {                    // v: from the middle of the part to here, 1 at its edge; d metres outside it
    float k = clamp(.5 - d*S, 0., 1.); if (k <= 0.) return; float r2 = min(dot(v, v), 1.); vec3 n = vec3(v, sqrt(1. - r2)); n = normalize(n + vec3(0., 0., .15));
    vec3 c = al*(amb*(.50 + .38*n.y + .12*n.z)*mix(.5, 1., smoothstep(.5, 1.5, U.y)) + sun*.318*max(dot(n, toSun), 0.))*dim; inner = max(inner, -d);
    if (lampOn > 0.) { vec2 q = L0 - U; float e = dot(q, q); c += al*vec3(1., .52, .17)*lampOn*(.35 + .65*max(dot(n, normalize(vec3(q, .25))), 0.))/(e*7. + .35); }
    C = vec4(mix(C.rgb, c, k), C.a + (1. - C.a)*k); }
void cap(vec2 a, vec2 b, float ra, float rb, vec3 al, float dim) { vec2 q = U - a, e = b - a; float h = clamp(dot(q, e)/max(dot(e, e), 1e-5), 0., 1.), r = mix(ra, rb, h); vec2 v = (q - e*h)/r; part(v, (length(v) - 1.)*r, al, dim); }
void egg(vec2 c, vec2 r, vec3 al, float dim) { vec2 v = (U - c)/r; float l = length(v); part(v, (l - 1.)*l/max(length(v/r), 1e-3), al, dim); }
void bale(vec2 c, vec2 r, float round_, vec3 al, float dim) { vec2 q = abs(U - c) - r + round_; float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - round_; vec2 v = (U - c)/r; part(v*max(abs(v.x), abs(v.y))*.75, d, al, dim); }
void leg(vec2 hip, float t, float stride, float bend, float up, float thick, vec3 al, float dim) {
    t = fract(t); float w = clamp((t - .62)/.38, 0., 1.), x = t < .62 ? 1. - 2.*t/.62 : -1. + 2.*w*w*(3. - 2.*w); vec2 f = vec2(hip.x + stride*x + bend*.04, .05 + .17*sin(3.1416*w)*step(.62, t)), m = (hip + f)*.5, e = f - hip; float h2 = dot(e, e)*.25, l = up*.4835;
    vec2 knee = m + bend*normalize(vec2(-e.y, e.x))*sqrt(max(l*l - h2, .0004)); cap(hip, knee, thick*1.9, thick*.95, al, dim); cap(knee, f + vec2(-.01, .05), thick*.92, thick*.62, al, dim); egg(f + vec2(.045, 0.), vec2(.115, .06), al*.8, dim); }
vec3 cloth(float r) { return r < .30 ? vec3(.36, .045, .030) : r < .52 ? vec3(.030, .055, .20) : r < .72 ? vec3(.52, .40, .25) : r < .87 ? vec3(.42, .20, .035) : vec3(.05, .16, .13); }
void person(vec2 o, float step_, float r, bool walks) {
    vec3 robe = r < .4 ? vec3(.55, .52, .46) : r < .75 ? vec3(.035, .060, .19) : vec3(.10, .085, .075), wrap = r < .4 ? vec3(.030, .055, .20) : vec3(.58, .54, .46), skin = vec3(.16, .085, .05);
    if (walks) { float a = 6.2832*step_; cap(o + vec2(0., .55), o + vec2(.27*sin(a), .06 + .07*max(cos(a), 0.)), .09, .05, robe*.8, .8); cap(o + vec2(0., .55), o + vec2(-.27*sin(a), .06 + .07*max(-cos(a), 0.)), .09, .05, robe*.8, 1.); cap(o + vec2(.02*sin(a*2.), .42), o + vec2(0., 1.28), .25, .16, robe, 1.); cap(o + vec2(.36, 1.42), o + vec2(.42 + .05*sin(a), .04), .018, .018, vec3(.12, .07, .04), 1.); cap(o + vec2(.03, 1.24), o + vec2(.35, 1.05), .07, .045, robe, 1.); }
    else { cap(o + vec2(-.02, .02), o + vec2(0., .58), .22, .15, robe, 1.); cap(o + vec2(.02, .05), o + vec2(.34, -.26), .12, .075, robe, 1.); cap(o + vec2(.03, .52), o + vec2(.33, .26), .07, .045, robe, 1.); }
    vec2 h = o + (walks ? vec2(.03, 1.52) : vec2(.03, .82)); cap(h + vec2(-.03, -.16), h, .10, .10, wrap, 1.); egg(h + vec2(.035, .01), vec2(.095, .115), skin, 1.); egg(h + vec2(-.005, .09), vec2(.145, .095), wrap, 1.); }
void camel(float t, float r, float kind) {
    vec3 fur = r < .30 ? vec3(.42, .27, .145) : r < .62 ? vec3(.33, .190, .090) : r < .85 ? vec3(.25, .135, .062) : vec3(.55, .42, .275); float a = 6.2832*t, bob = .022*sin(2.*a); vec2 o = vec2(0., bob);
    // both legs of one side go together: that is the camel's walk
    leg(vec2(.46, 1.20) + o, t + .5, .47, -1., 1.24, .062, fur*.72, .62); leg(vec2(-.66, 1.20) + o, t + .56, .47, 1., 1.24, .066, fur*.72, .62);
    vec2 n1 = vec2(1.06 + .02*sin(a), 1.29) + o, n2 = vec2(1.34 + .035*sin(a + .6), 1.62) + o, n3 = vec2(1.43 + .055*sin(a + .9), 2.03 + .02*sin(2.*a + 1.)) + o;
    cap(vec2(-.96, 1.55) + o, vec2(-1.06 + .03*sin(a), 1.02) + o, .035, .022, fur*.7, .8); cap(vec2(.42, 1.47) + o, n1, .33, .155, fur, .98); cap(n1, n2, .150, .110, fur, 1.); cap(n2, n3, .110, .088, fur, 1.); cap(n3 + vec2(-.05, .10), n3 + vec2(-.10, .19), .032, .018, fur*.7, 1.); cap(n3 + vec2(-.01, .03), n3 + vec2(.33, -.075), .118, .066, fur, 1.); egg(n3 + vec2(.08, .065), vec2(.022, .018), vec3(.01), 1.);
    egg(vec2(-.52, 1.43) + o, vec2(.50, .39), fur, 1.); egg(vec2(.34, 1.45) + o, vec2(.50, .43), fur, 1.); cap(vec2(-.50, 1.45) + o, vec2(.34, 1.47) + o, .385, .41, fur, 1.); egg(vec2(-.12, 1.80) + o, vec2(.44, .36), fur, 1.);
    leg(vec2(.46, 1.20) + o, t, .47, -1., 1.24, .066, fur, 1.); leg(vec2(-.66, 1.20) + o, t + .06, .47, 1., 1.24, .072, fur, 1.);
    vec3 k1 = cloth(hash(r*91.)), k2 = cloth(hash(r*57. + 2.)); vec2 q = U - o; float band = step(.5, fract(q.x*7.)); vec3 rug = mix(k1, mix(k2, vec3(.5, .42, .3), .4), band*step(.02, abs(q.y - 1.62)));
    if (q.y < 1.98) bale(vec2(-.12, 1.63) + o, vec2(.47, .36), .10, rug, 1.);
    if (kind < 1.5) { bale(vec2(-.16, 1.52) + o, vec2(.40, .27), .13, mix(k2, vec3(.34, .24, .14), .55), 1.); bale(vec2(-.12, 2.04) + o, vec2(.46, .17), .12, mix(k1, vec3(.40, .30, .19), .5), 1.); cap(vec2(-.46, 2.10) + o, vec2(.26, 2.13) + o, .085, .085, mix(k2, vec3(.45, .36, .24), .3), 1.); cap(vec2(-.30, 1.30) + o, vec2(-.30, 2.18) + o, .014, .014, vec3(.10, .07, .04), 1.); cap(vec2(.06, 1.30) + o, vec2(.06, 2.18) + o, .014, .014, vec3(.10, .07, .04), 1.); }
    else person(vec2(-.10, 2.08) + o + vec2(.02*sin(a), 0.), t, hash(r*33. + 5.), false); }
void main() {
    vec2 px = box.xy + qt_TexCoord0*box.zw; vec4 A[10] = vec4[10](a0, a1, a2, a3, a4, a5, a6, a7, a8, a9); vec4 sum = vec4(0.); vec3 glow = vec3(0.); float shadow = 0., far = 1e6;
    { vec2 p = (px - rLand.xy)/rLand.zw; if (p.y > 0. && p.y < 1. && p.x > 0. && p.x < 1.) { vec4 q = texture(farT, p); far = 10.*exp2((q.r*65280. + q.g*255.)/65535.*11.); } }
    for (int i = 0; i < 10; i++) { vec4 a = A[i]; if (a.z < .5) continue; vec2 u = (px - a.xy)/a.z; u = vec2(u.x*dir, -u.y); if (abs(u.x) > 6. || u.y < -1. || u.y > 3.4) continue; float D = focal/a.z, kind = floor(a.w), t = fract(a.w), r = hash(float(i) + 1.);
        float open_ = far > 10.5 && far < D*.93 ? 0. : 1.; bool lit = lantern > .001 && (i % 3 == 0); S = a.z; U = u; C = vec4(0.); inner = 0.; L0 = kind > 2.5 ? vec2(.40, .78) : vec2(.80, 1.02); L0.x += .05*sin(6.2832*t); lampOn = lit ? lantern : 0.;
        if (abs(u.x) < 2.2) { if (kind > 2.5) person(vec2(0.), t, r, true); else camel(t, r, kind); C.rgb += vec3(.34, .24, .15)*sun*.30*max(-toSun.z, 0.)*max(0., 1. - inner*a.z/(1.2 + .030*a.z))*(.35 + .65*smoothstep(-.6, .8, toSun.x*sign(u.x) + toSun.y + (u.y - 1.4)*.5)); C *= open_; sum = vec4(C.rgb*C.a + sum.rgb*(1. - C.a), C.a + sum.a*(1. - C.a)); }
        if (lit) { vec2 q = u - L0; float e = dot(q, q), sp = .5/a.z; float f = .86 + .14*sin(beat*9. + float(i)*2.)*sin(beat*5.3); glow += open_*lantern*f*(vec3(1., .62, .26)*6.*exp(-e/(.0032 + sp*sp)) + vec3(1., .47, .14)*(.10/(1. + e*16.))*smoothstep(3.0, .5, sqrt(e))); if (low > 0.) { vec2 g = vec2(u.x - L0.x, u.y/max(low, .012)); glow += open_*lantern*f*vec3(.50, .19, .055)*.55/(1. + dot(g, g)*.55)*smoothstep(.22, .0, u.y); } }
        if (low > 0. && toSun.y > .02 && u.y < .5) { float z = -u.y/low, h = abs(toSun.z) < .04 ? -1. : z*toSun.y/-toSun.z; if (h > -.1 && h < 2.7) { float x = u.x + toSun.x/toSun.y*max(h, 0.); float s = h < 1.15 ? max(smoothstep(.16, .05, abs(x - .46)), smoothstep(.16, .05, abs(x + .66))) : smoothstep(1.02, .85, abs(x + .08))*smoothstep(2.6, 2.2, h + abs(x)*.5); if (kind > 2.5) s = smoothstep(.26, .12, abs(x))*step(h, 1.7); shadow = max(shadow, s*open_*.62*smoothstep(-.1, .05, h)); } }
    }
    vec3 c = sum.rgb*air + fogCol*(1. - air)*sum.a; if (sum.a + shadow + glow.r < .002) discard;
    float sunny = dot(sun, vec3(.3, .6, .1))*.318*max(toSun.y, 0.); shadow *= sunny/(sunny + dot(amb, vec3(.3, .6, .1)) + 1e-6)*air;
    vec3 o = sum.a > .001 ? calm(srgb(film(c/sum.a*balance, curve)), colour)*sum.a : vec3(0.); vec3 g = srgb(film(glow*air*balance, curve)); o += g*(1. - sum.a*.6); float al = sum.a + (1. - sum.a)*shadow;
    fragColor = vec4(o, max(al, 0.))*level*qt_Opacity;
}
