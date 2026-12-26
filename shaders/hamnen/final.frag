#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// Pass 8 and 9 in one: everything put together for each pixel of the screen, film curve, dither. No picture in between: at the card's low clock memory is what costs.
layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix; float qt_Opacity; float base; float discOn; vec4 fit; vec4 cam; vec4 part; vec4 skyPart; vec4 seaPart; vec4 rFar; vec4 rBridge; vec4 rTown; vec4 rShip; vec4 curve;
    vec4 slotA; vec4 slotB; vec4 slotK; vec4 live; vec2 drift; vec2 camXY; vec3 sunDir; float shareSun; vec3 sunIll; float foggy; vec3 fogCol; float fogBeta; float fogUp; vec3 moonDir; float moonOn; vec3 moonIll; float moonR; vec4 moonTurn; vec3 moonSun; float starsOn;
    float seed; float sway; float time; float ships; float dith; float show; vec3 pole; float starTurn; vec4 colour; vec3 balance; float storm; float mist; vec3 fogSun; vec3 sunTint; vec2 green; vec2 land; vec4 rLights; vec4 lights; vec2 lit; vec4 flash; vec4 flashAt;      // flash: light of lightning or fireworks on the houses, w: how far it reaches, 0 = everywhere; flashAt: from where, z: the most of a colour that counts as unlit
};
layout(binding = 1) uniform sampler2D clearT;
layout(binding = 2) uniform sampler2D cloudA;
layout(binding = 3) uniform sampler2D cloudB;
layout(binding = 4) uniform sampler2D seaT;
layout(binding = 5) uniform sampler2D farT;
layout(binding = 6) uniform sampler2D farS;
layout(binding = 7) uniform sampler2D bridgeT;
layout(binding = 8) uniform sampler2D bridgeS;
layout(binding = 9) uniform sampler2D townT;
layout(binding = 10) uniform sampler2D townS;
layout(binding = 11) uniform sampler2D townL;
layout(binding = 12) uniform sampler2D shadeT;
layout(binding = 13) uniform sampler2D shipT;
layout(binding = 14) uniform sampler2D starT;
layout(binding = 15) uniform sampler2D cnoise;
layout(binding = 16) uniform sampler2D lightT;      // the sixteenth picture: Direct3D 11 takes no more
#include "view.glsl"
#include "photosky.glsl"
#include "film.glsl"
#include "fog.glsl"
#include "moon.glsl"
const float PI = 3.14159265;
bool inside(vec4 r, vec2 p) { return all(greaterThanEqual(p, r.xy)) && all(lessThan(p, r.xy + r.zw)); }
// Fog in banks (fogpic.frag, whose picture then takes the place of the stars'): the layers hold only the thin even part of the haze, the rest is laid over them here, by distance.
vec4 air = vec4(0., 0., 0., 1.); vec3 fogHere = vec3(0.);
vec3 mistOver(vec3 c, float a, float s) { if (mist <= 0.) return c; float T = exp(-(s < 350. ? air.r*s/350. : s < 900. ? mix(air.r, air.g, (s - 350.)/550.) : air.g + (air.b - air.g)*(s - 900.)/700.)); return c*T + fogHere*(1. - T)*a; }
vec3 over(vec3 back, sampler2D lit, vec4 s, vec2 q, vec3 ray) {
    vec4 c = texture(lit, q);
    if (shareSun > .01 && c.a > .01) { vec2 P = camXY + ray.xy*100.*exp2(s.g*8.); vec3 q3 = c.a*sunTint; c.rgb *= 1. - q3/(q3 + 1. - c.a + 1e-4)*(1. - textureLod(shadeT, (P + sunDir.xy/max(sunDir.z, .06)*base - drift)/32768., 0.).r); }
    return back*(1. - s.r) + mistOver(c.rgb, s.r, 100.*exp2(s.g*8.));
}
vec3 layer(vec3 back, sampler2D lit, sampler2D shape, vec4 r, vec2 px, vec3 ray) { vec2 q = (px - r.xy)/r.zw; vec4 s = texture(shape, q); return s.r < .003 ? back : over(back, lit, s, q, ray); }
vec3 grain(vec2 p, float s) {                                                        // as dither() in film.glsl (triangular, one step of 8 bits, a pattern of its own for each colour) from one hash instead of six: that was a tenth of all this scene costs in Quiet
    vec3 q = fract(vec3(p.xyx)*vec3(.1031, .1030, .0973) + s*vec3(.137, .311, .713)); q += dot(q, q.yxz + 33.33); q = fract((q.xxy + q.yzz)*q.zyx)*2. - 1.; return sign(q)*(1. - sqrt(1. - abs(q)))/255.;
}
void main() {
    vec2 px = (qt_TexCoord0*fit.xy + fit.zw)*vec2(3840., 2160.); vec3 d = rayAt(px, cam), c = vec3(0.); float hx = (px.x - 1920.)/cam.x, yh = cam.z + cam.x*sqrt(2.*cam.w/7.43e6*(1. + hx*hx));
    float sea = clamp(px.y - yh + .5, 0., 1.);
    if (fogBeta > 0.) { if (mist > 0.) air = texture(starT, vec2(px.x/3840., clamp(px.y/4320., .001, .4985))); fogHere = fogAt(px.x, max(d.z, 0.))*(1. - .76*storm*smoothstep(.10, .34, d.z))*air.a*(1. + fogSun.x*pow(.5 + .5*dot(d, sunDir), fogSun.y))*(1. - fogSun.z*smoothstep(0., .15, -d.z)); }      // lighter where the sun is behind it, darker over the water at our feet
    vec4 st = vec4(0.); vec2 p = px;                                                     // the town first: where it is solid nothing behind it needs to be made
    if (inside(rTown, px)) {
        if (sway > .01) { float s = texture(townL, (px - rTown.xy)/rTown.zw).g; if (s > .02) p += s*sway*vec2(sin(time*1.69995 + px.x*.021 + px.y*.013) + .5*sin(time*2.90074 + px.x*.047), .3*sin(time*2.30034 + px.x*.03)); }
        p = (p - rTown.xy)/rTown.zw; st = texture(townS, p);
    }
    bool open_ = st.r < .995;
    if (sea < 1. && open_) {
        vec2 q = (px - skyPart.xy)/skyPart.zw; c = clearAt(q); vec4 k = cloudsNow(px); float open = 1. - k.a;
        if (starsOn > .001) c += texture(starT, (pxOf(normalize(d + starTurn*cross(pole, d)), cam) - skyPart.xy)/skyPart.zw).rgb*starsOn;
        if (moonOn > .001) { float ang = acos(clamp(dot(d, moonDir), -1., 1.)); if (ang < moonR*1.3) { vec3 mx = normalize(cross(vec3(0., 0., 1.), moonDir)), my = cross(moonDir, mx); vec2 u = vec2(-dot(d, mx), dot(d, my))/moonR; float rr = dot(u, u); if (rr < 1.) {
            vec3 nn = vec3(u, sqrt(1. - rr)); float l = smoothstep(-.03, .12, dot(nn, moonSun)); vec2 tu = vec2(u.x*moonTurn.x + u.y*moonTurn.y, -u.x*moonTurn.y + u.y*moonTurn.x); float al = moonFace(clearT, tu);
            c = mix(c, c + moonIll*(.30 + 1.9*al*al)*l*moonTurn.z, smoothstep(1., .93, rr)); } } }
        if (discOn > .001) { float ang = length(cross(d, sunDir)), rr = ang/.00468; if (dot(d, sunDir) > 0. && rr < 40.) { float seen = .12 + .88*(1. - cloudsNow(pxOf(sunDir, cam)).a); c += discOn*(sunIll/max(sunIll.r, 1e-3)*mix(3., 40., smoothstep(.0, .09, sunDir.z))*min(1., sunIll.r*20.)*(1. - .35*(1. - sqrt(max(0., 1. - rr*rr))))*smoothstep(1.14, .90, rr) + seen*sunIll*(3.5/(1. + rr*rr*.5) + .14*exp(-rr*.13))*smoothstep(40., 25., rr)); } }      // the disc, and the glare of a lens round it as long as the disc itself is seen
        c = c*open + k.rgb;
        if (fogBeta > 0.) { float far = 420./max(d.z + .02, .02); c = mix(c, fogHere, foggy*(1. - exp(-fogBeta*far))); }
        if (inside(rFar, px)) c = layer(c, farT, farS, rFar, px, d);
        if (inside(rBridge, px)) c = layer(c, bridgeT, bridgeS, rBridge, px, d);
    }
    if (sea > 0. && open_) { vec3 w = mistOver(texture(seaT, (px - seaPart.xy)/seaPart.zw).rgb, 1., cam.w/max(-d.z, .002)); c = mix(c, w, sea);
        if (inside(rFar, px)) c = layer(c, farT, farS, rFar, px, d); if (inside(rBridge, px)) c = layer(c, bridgeT, bridgeS, rBridge, px, d); }
    float bare = 1.; if (ships > .5 && open_ && inside(rShip, px)) { vec4 s = texture(shipT, (px - rShip.xy)/rShip.zw); bare = 1. - s.a; c = c*(1. - s.a) + mistOver(s.rgb, s.a, 3000.); }
    if (st.r >= .003) { vec3 back = c; c = over(c, townT, st, p, d); if (flash.g + flash.r + flash.b > 1e-4) { float k = 1.; if (flash.w > 0.) { vec2 v = (px - flashAt.xy)/flash.w; k = 1./(1. + 5.*dot(v, v)); } vec3 own = max(c - back*(1. - st.r), 0.); float l = dot(own, vec3(.3, .6, .1)); c += own/max(l, 1e-4)*min(l, flashAt.z)/flashAt.z*flash.rgb*k*st.r; } }      // where the picture is lit by the sky alone its lightness is the thing's own
    // the lamps themselves (bake lights): far brighter than white. lights: strength, extinction 1/m, height of the eye over a lamp, shimmer. Above the horizon they stand on the bridge.
    if (lights.x > 0. && inside(rLights, px)) { vec3 l = texture(lightT, (px - rLights.xy)/rLights.zw).rgb; if (l.r + l.b > 0.) { float s = min(11200., lights.z*cam.x/max(px.y - yh, .1)), far = smoothstep(1500., 5000., s);
        l *= l*lights.x*mix(lit.x, lit.y, far)*exp(-lights.y*s)*mix(1., bare, far)*(1. + far*lights.w*sin(time*4.7 + px.x*.41)*sin(time*3.1 - px.x*.77)); c += mist > 0. ? mistOver(l, 0., s) : l; } }
    if (mist > 0.) c += texture(starT, vec2(px.x/3840., clamp(.5 + px.y/4320., .5015, .999))).rgb*exp(-air.g*.6);      // round every lamp
    vec3 o = srgb(film(c*balance, curve)); float leaf = smoothstep(0., .07, (o.g - max(o.r, o.b))/max(o.g, 1e-4));      // grass and leaves may keep more of their colour than the other warm hues
    fragColor = vec4(calm(o, vec4(mix(mix(colour.xy, max(colour.xy, land), st.r), green, leaf), colour.zw)) + grain(floor(gl_FragCoord.xy), seed)*dith, 1.);
}
