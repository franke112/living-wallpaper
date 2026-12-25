#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// Pass 4: one baked layer in the light of now. rgb = light times coverage, haze included. a = share of it that comes straight from the sun (the last pass takes it away under a cloud's shadow),
// or, for the mirror pictures (mirror = 1), the coverage.
layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix; float qt_Opacity; float mirror; float lampScale; float exposure;
    vec4 rect; vec4 cam; vec4 windowsOn; vec4 pick; vec4 pickB;
    vec3 sunDir; float sunH; vec3 sunIll; float sunMix; vec3 moonDir; float shade; vec3 moonIll; float towerOn;
    vec3 fogCol; float foggy; float vis; float wet; float snowOn; float lampsOn;
    vec4 set1; vec4 set2; vec4 lowPart; vec3 ambTint; float fogUp;
    vec3 lampTint; vec3 homeDeep; vec3 homePale; vec3 shopTint; float lampMost; float windowMost; float mist; float blur; float hazeFrom; float clock;
    vec4 season; vec4 leafLook; vec4 sunLook;
};
layout(binding = 1) uniform sampler2D albedoT;
layout(binding = 2) uniform sampler2D normalT;
layout(binding = 3) uniform sampler2D shapeT;
layout(binding = 4) uniform sampler2D shT;
layout(binding = 5) uniform sampler2D miscT;
layout(binding = 6) uniform sampler2D windowT;
layout(binding = 7) uniform sampler2D lifeT;
layout(binding = 8) uniform sampler2D lampT;
layout(binding = 9) uniform sampler2D sunA;
layout(binding = 10) uniform sampler2D sunB;
layout(binding = 11) uniform sampler2D skySH;
layout(binding = 12) uniform sampler2D domeT;
layout(binding = 13) uniform sampler2D lowT;
#include "view.glsl"
#include "fog.glsl"
// season: new leaves 0-1, autumn colours 0-1, grass that goes yellow 0-1, how low the sun stands 0-1 (1: the last hour of light). leafLook: strength of the new green, of the autumn, metres (pixels) between two crowns' colours, how much light a leaf lets through
// sunLook: how much of a low sun blades of grass catch, a pane's own lean (sine), how sharply it mirrors the sun, how bright a pane that does is
// set1: snow albedo, wet dark, ground bounce, window light cd/m2.  set2: lamp gain, saturation
const float PI = 3.14159265;
vec3 lin(vec3 c) { return mix(c/12.92, pow((c + .055)/1.055, vec3(2.4)), step(.04045, c)); }
// Somebody comes home, somebody goes to bed: every flat has a clock of its own, and each 16 to 44 minutes it draws again whether its lamp is on. As the share falls, fewer are left. r: the flat's own rank, 0-1.
float rnd(uint a, uint b) { uint h = a*374761393u + b*668265263u + 1274126177u; h = (h ^ (h >> 13))*1274126177u; h = (h ^ (h >> 16))*2246822519u; return float((h ^ (h >> 13)) & 65535u)/65535.; }
float rankNow(vec2 w, float share) { uint id = uint(w.x*255. + .5)*256u + uint(w.y*255. + .5); uint slot = uint(clock/mix(16., 44., rnd(id, 1u)) + rnd(id, 2u)); return w.x + min(.26, 1.5*share)*(rnd(id, slot + 7u) - .5); }
float hash2(vec2 p) { return rnd(uint(int(p.x) + 4096), uint(int(p.y) + 4096)); }
float soft(vec2 p) { vec2 i = floor(p), f = p - i; f = f*f*(3. - 2.*f); return mix(mix(hash2(i), hash2(i + vec2(1., 0.)), f.x), mix(hash2(i + vec2(0., 1.)), hash2(i + 1.), f.x), f.y); }
// The leaves of the season: the photo is from June. New leaves are light and yellowish; in autumn every crown turns in its own time, to its own colour, and the low bushes keep most of their green.
vec3 leaves(vec3 al, vec2 px) {
    al.b = min(al.b, .92*al.g); al *= min(1., .36/max(dot(al, vec3(.2126, .7152, .0722)), 1e-3));      // no blue of the sky in the twigs, no strip of bright grass at their foot
    float g = dot(al, vec3(.2126, .7152, .0722)), a = soft(px/leafLook.z), b = soft(px/(leafLook.z*.31) + 17.), high = smoothstep(1570., 1480., px.y); if (mirror > .5) high = .5;
    al = mix(al, g*1.32*vec3(1.00, 1.12, .24), season.x*leafLook.x*(.45 + .55*a)*(.55 + .45*high));
    float t = clamp(season.y*1.45 - 1.05*(1. - .55*high)*(.35 + a) + .30*(b - .5), 0., 1.); t *= mix(.35, 1., smoothstep(-.12, .08, (al.g - al.r)/max(al.g, 1e-3)));      vec3 c = mix(vec3(1.12, 1.03, .30), mix(vec3(1.62, .90, .13), mix(vec3(2.02, .74, .11), vec3(2.05, .70, .30), smoothstep(.72, .95, b)), smoothstep(.45, .85, a)), smoothstep(.25, .85, t));
    return mix(al, g*mix(1.1, 1.85, t)*c, t*leafLook.y);
}
vec3 dome(vec3 d, float lod) { return textureLod(domeT, vec2(atan(d.x, d.y)/(2.*PI), 1. - sqrt(asin(clamp(d.z, 0., 1.))/(PI*.5))), lod).rgb; }
void main() {
    ivec2 p = ivec2(qt_TexCoord0*vec2(textureSize(shapeT, 0))); vec4 sh = texelFetch(shapeT, p, 0); if (sh.r < .003) { fragColor = vec4(0.); return; }
    vec3 al = lin(texelFetch(albedoT, p, 0).rgb), n = texelFetch(normalT, p, 0).rgb*2. - 1., mi = texelFetch(miscT, p, 0).rgb, sk = texelFetch(shT, p, 0).rgb, li = texelFetch(lifeT, p, 0).rgb, wi = texelFetch(windowT, p, 0).rgb;
    vec2 px = rect.xy + qt_TexCoord0*rect.zw; vec3 d = rayAt(px, cam); float dist = 100.*pow(2., sh.g*8.);
    float gl = dot(al, vec3(.2126, .7152, .0722)); al = mix(vec3(gl), al, set2.y);
    int cls = int(mi.g*255. + .5); float green = cls == 3 ? smoothstep(.02, .30, (al.g - max(al.r, al.b))/max(al.g, 1e-3)) : 0.;
    if (cls == 13) al = leaves(al, px); else if (green > 0.) al *= mix(vec3(1.), mix(vec3(1.08, .98, .84), vec3(1.10, 1.12, .60), season.x)*mix(vec3(1.), vec3(1.62, 1.26, .66), season.z)*mix(vec3(1.), vec3(1.55, 1.32, .75), season.w), green);
    float sn = clamp(snowOn*1.25 - (1. - mi.b)*.45, 0., 1.)*smoothstep(.05, .35, mi.b)*mix(.30, 1., smoothstep(.012, .085, gl)); if (cls == 4 || cls == 13) sn = max(sn, snowOn*.75*smoothstep(.035, .16, gl)*(.6 + .4*n.z));      // the photo's own dark gaps between stones and tufts stay dark, bare twigs carry a little
    float dark_ = max(.02, max(al.r, max(al.g, al.b))); al = mix(al, vec3(.97, 1., 1.03)*set1.x*(.80 + .24*smoothstep(.03, .26, gl)), sn*.985); float snowLamp = mix(1., max(1., .8*max(al.r, max(al.g, al.b))/dark_), sn), wt = wet*li.b*(1. - sn); al *= mix(1., set1.y, wt);
    vec4 T = vec4(sk.r, sk.gb*2. - 1., mi.r*2. - 1.); vec3 amb = max(vec3(0.), T.x*texelFetch(skySH, ivec2(0, 0), 0).rgb + T.y*texelFetch(skySH, ivec2(1, 0), 0).rgb + T.z*texelFetch(skySH, ivec2(2, 0), 0).rgb + T.w*texelFetch(skySH, ivec2(3, 0), 0).rgb)*ambTint;
    float ha = dot(texelFetch(sunA, p, 0).rgb, pick.xyz), hb = dot(texelFetch(sunB, p, 0).rgb, pickB.xyz), kl = mix(ha, hb, sunMix); ha = ha > .853 ? 95. : ha*ha*90.; hb = hb > .853 ? 95. : hb*hb*90.;
    bool ground = cls == 3 || cls == 12;                                        // grass and tarmac: the edge of a shadow is soft, and the ground around it lights it up a little
    float w = .7 + blur + (ground ? 3.6 : 0.), la = smoothstep(ha - w, ha + w, sunH), lb = smoothstep(hb - w, hb + w, sunH), lit = mix(la, lb, sunMix); if (abs(ha - hb) < 12.) { float m = mix(ha, hb, sunMix); lit = smoothstep(m - w, m + w, sunH); }
    if (ground) lit = mix(.13, 1., lit);
    float nl = max(dot(n, sunDir), 0.); if (ground || cls == 10) nl = mix(nl, sqrt(nl), (cls == 10 ? .8 : mix(.25, 1., green))*sunLook.x*(1. - sn));      // blades stand up and catch a sun that only grazes the ground, and a round stone always has a side to it
    vec3 sun = al/PI*sunIll*nl*lit;
    vec3 sunB = al*sunIll*max(sunDir.z, 0.)*set1.z*(.5 - .5*n.z)/PI*(1. - smoothstep(0., 1., sn)*.0),
         moon = al/PI*moonIll*max(dot(n, moonDir), 0.)*.7;
    if (cls == 13) { sun = al/PI*sunIll*kl*kl*mix(vec3(1.), leafLook.w*vec3(1.12, 1.06, .62), season.w); sunB *= .25 + .75*T.x/.282; }     // leaves turn every way and let light through: their sun pictures hold the answer itself
    vec3 c = al*amb + moon;
    // glass and wet ground mirror the sky
    float len = length(n); vec3 nn = n/max(len, .05), r = reflect(d, nn); float gz = sh.b*(1. - li.r*.0);
    if (gz > .02) { float f = .05 + .95*pow(1. - clamp(-dot(d, nn), 0., 1.), 5.); vec3 e = r.z > 0. ? dome(r, 2.) : dome(vec3(r.xy, .02), 3.)*.35; float open = clamp(T.x*1.25 + .1, 0., 1.);
        c = mix(c, c*.35, gz*.6); sun *= 1. - gz*.6; c += e*(f + .06)*gz*open; vec3 hv = normalize(sunDir - d), pn = nn; uint id = uint(wi.r*255. + .5)*256u + uint(wi.g*255. + .5); if (cls == 1) pn = normalize(nn + sunLook.y*(vec3(rnd(id, 5u), rnd(id, 6u), rnd(id, 9u))*2. - 1.));      // no two panes hang quite alike: a few of them catch the sun, never the whole wall
        sun += sunIll*lit*gz*f*pow(max(dot(hv, pn), 0.), sunLook.z)*sunLook.w; }
    if (wt > .02 && n.z > .4) { vec3 up = vec3(0., 0., 1.); float f = .02 + .98*pow(1. - clamp(-d.z, 0., 1.), 5.); vec3 rr = reflect(d, up); c += dome(normalize(rr + vec3(0., 0., .15)), 4.)*f*wt*.45*clamp(T.x*1.4, 0., 1.); }
    // evening
    float through = exp(-mist*dist);                                                       // banks of fog that final.frag lays over the picture: how much a lamp or window may shine is decided behind them
    float lum = 0.; vec3 lam = texelFetch(lampT, p, 0).rgb; lam *= lam; lam = mix(lam, max(lam.r, max(lam.g, lam.b))*vec3(1., .88, .70), sn)*snowLamp*lampTint*lampScale*exposure*lampsOn*set2.x; lam /= 1. + max(lam.r, max(lam.g, lam.b))*through/lampMost;
    if (li.r > .01) { int kind = int(wi.b*255. + .5); float share = kind == 1 ? windowsOn.x : kind == 2 ? windowsOn.y : kind == 3 ? windowsOn.z : kind == 4 ? windowsOn.w : towerOn;
        float on = 1. - smoothstep(share*1.02 - .004, share*1.02, rankNow(wi.rg, share) + .003); vec3 warm = mix(homeDeep, homePale, fract(wi.g*7.3)); if (kind == 2 || kind == 4) warm = mix(warm, shopTint, .7);
        float x = set1.w*exposure; c += warm*on*li.r*(.10 + .90*wi.g*wi.g)*x/(1. + x*through/windowMost); }                 // no window burns out completely, and each has its own lamp: most are dim, a few are bright
    c += lam;
    sunB *= shade; vec3 tot = c + sun*shade + sunB; float share = dot(sun, vec3(.3, .6, .1))/max(dot(c + sun + sunB, vec3(.3, .6, .1)), 1e-6); if (mirror < .5) tot = c + sun + sunB;
    // haze: far things melt into the sky just above them
    vec3 be = (vec3(5.8e-6, 13.6e-6, 33.1e-6)*.8 + mix(vec3(.84, 1., 1.24), vec3(1.), foggy)*max(2e-6, 3.912/vis - 13.6e-6)), tr = exp(-be*dist*dist/(dist + hazeFrom)); vec2 hp = vec2(px.x, cam.z - 26.); vec3 hz = mix(textureLod(lowT, (hp - lowPart.xy)/lowPart.zw, 2.).rgb, fogAt(px.x, abs(d.z)), foggy);
    tot = tot*tr + hz*(1. - tr); share *= clamp(dot(tr, vec3(.33))*dot(c + sun + sunB, vec3(.33))/max(dot(tot, vec3(.33)), 1e-6), 0., 1.);
    fragColor = vec4(tot*sh.r, mirror > .5 ? sh.r : share);
}
