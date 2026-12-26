#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// The last pass of a place (ui/platser/Plats.qml): sky, moon, stars and clouds as in hamnen/final.frag, then the land, or the photograph of a city, the sand in the air, the film curve and the grain.
layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix; float qt_Opacity; float base; float discOn; vec4 fit; vec4 cam; vec4 skyPart; vec4 rLand; vec4 curve; vec4 slotA; vec4 slotB; vec4 slotK; vec4 live; vec2 drift; vec2 camXY; vec3 sunDir; float shareSun; vec3 sunIll; float foggy;
    vec3 fogCol; float fogBeta; float fogUp; vec3 moonDir; float moonOn; vec3 moonIll; float moonR; vec4 moonTurn; vec3 moonSun; float starsOn; float seed; float time; float dith; vec3 pole; float starTurn; vec4 colour; vec3 balance; float storm; vec3 sunTint; float heat; vec4 flash; vec4 flashAt; vec2 land; float blowing; float scaleD; float bloom; vec4 around; float photo; float early; float glitter; vec3 pulse;
};      // heat: pixels the hot air bends; blowing: 1 with sand in the air; scaleD: how the distance is written: log2(m/scaleD)/11; pulse: the red lamps on the roofs, three sets; photo: 1 where the land is a photograph (photo.frag: light as the screen shows it); early: how much is seen of the photograph whose outline is shape.b; glitter: how much lamps far away tremble
layout(binding = 1) uniform sampler2D clearT; layout(binding = 2) uniform sampler2D cloudA; layout(binding = 3) uniform sampler2D cloudB; layout(binding = 5) uniform sampler2D landT; layout(binding = 6) uniform sampler2D landS;
layout(binding = 7) uniform sampler2D driftT; layout(binding = 8) uniform sampler2D starT; layout(binding = 9) uniform sampler2D cnoise; layout(binding = 10) uniform sampler2D shadeT; layout(binding = 11) uniform sampler2D redT; layout(binding = 12) uniform sampler2D haloT;
#include "view.glsl"
#include "photosky.glsl"
#include "film.glsl"
#include "fog.glsl"
#include "moon.glsl"
const float PI = 3.14159265;
vec3 grain(vec2 p, float s) { vec3 q = fract(vec3(p.xyx)*vec3(.1031, .1030, .0973) + s*vec3(.137, .311, .713)); q += dot(q, q.yxz + 33.33); q = fract((q.xxy + q.yzz)*q.zyx)*2. - 1.; return sign(q)*(1. - sqrt(1. - abs(q)))/255.; }
void main() {
    vec2 px = (qt_TexCoord0*fit.xy + fit.zw)*vec2(3840., 2160.); vec3 d = rayAt(px, cam), c = vec3(0.), shown = vec3(0.);
    vec2 p = (px - rLand.xy)/rLand.zw; vec4 st = vec4(0.); if (heat > .01) { float k = exp(-abs(px.y - cam.z)/95.); if (k > .02) p.xy += k*heat*vec2(sin(time*7.1 + px.y*.23 + 2.*sin(px.x*.011)), sin(time*9.3 + px.x*.09 + 3.*sin(px.y*.07 + time*2.2)))/rLand.zw; }
    if (p.y > 0. && p.y < 1.) st = texture(landS, p); st.r = mix(st.r, st.b, early); vec3 fogHere = fogBeta > 0. ? fogAt(px.x, max(d.z, 0.))*(1. - .76*storm*smoothstep(.10, .34, d.z)) : vec3(0.);
    if (st.r < .996) {
        vec2 q = (px - skyPart.xy)/skyPart.zw; c = clearAt(q); vec4 k = cloudsNow(px); float open = 1. - k.a;
        if (starsOn > .001) c += texture(starT, (pxOf(normalize(d + starTurn*cross(pole, d)), cam) - skyPart.xy)/skyPart.zw).rgb*starsOn*(.90 + .10*sin(time*6.283*1.7 + dot(floor(px*.12), vec2(12.99, 78.23))));
        if (moonOn > .001) { float ang = acos(clamp(dot(d, moonDir), -1., 1.)); c += moonIll*(.9*exp(-ang*22.) + .35*exp(-ang*6.))*.12; if (ang < moonR*1.3) { vec3 mx = normalize(cross(vec3(0., 0., 1.), moonDir)), my = cross(moonDir, mx); vec2 u = vec2(-dot(d, mx), dot(d, my))/moonR; float rr = dot(u, u); if (rr < 1.) {
            vec3 nn = vec3(u, sqrt(1. - rr)); float l = smoothstep(-.03, .12, dot(nn, moonSun)); vec2 tu = vec2(u.x*moonTurn.x + u.y*moonTurn.y, -u.x*moonTurn.y + u.y*moonTurn.x); float al = moonFace(clearT, tu); c = mix(c, c + moonIll*(.30 + 1.9*al*al)*l*moonTurn.z, smoothstep(1., .93, rr)); } } }
        if (discOn > .001) { float ang = length(cross(d, sunDir)), rr = ang/.00468; if (dot(d, sunDir) > 0. && rr < 90.) { float seen = .12 + .88*(1. - cloudsNow(pxOf(sunDir, cam)).a); c += discOn*(sunIll/max(sunIll.r, 1e-3)*mix(3., 40., smoothstep(.0, .09, sunDir.z))*min(1., sunIll.r*20.)*(1. - .35*(1. - sqrt(max(0., 1. - rr*rr))))*smoothstep(1.14, .90, rr) + seen*sunIll*(3.5/(1. + rr*rr*.5) + .16*exp(-rr*.10) + .05*exp(-rr*.035))*smoothstep(90., 50., rr)); } }
        c = c*open + k.rgb; if (fogBeta > 0.) { float far = mix(420., 34., smoothstep(-.10, .06, sunDir.z))/max(d.z + .02, .02); c = mix(c, fogHere, foggy*(1. - exp(-fogBeta*far))); }
    }
    if (photo > .5) { if (st.r > .003) { vec4 l = texture(landT, p)/max(st.r, .004); shown = l.rgb; if (flash.r + flash.g + flash.b > 1e-4) { float k = 1.; if (flash.w > 0.) { vec2 v = (px - flashAt.xy)/flash.w; k = 1./(1. + 5.*dot(v, v)); } vec3 f = flash.rgb*k/flashAt.z; if (flash.w > 0.) { float e = max(f.r, max(f.g, f.b)); f *= f/max(e, 1e-4)*k*k*.30; }      /* fireworks: their own colour, and only on the houses near them; white light on a navy town is grey */ shown += l.a*f*1.2/(1. + f); }
        if (glitter > .001) { float far = smoothstep(.66, .80, st.g)*smoothstep(.04, .30, max(shown.r, shown.g)); vec2 q = floor(px/3.); float h = fract(sin(dot(q, vec2(12.9898, 78.233)))*43758.5453); if (far > .01) shown *= 1. + glitter*far*(sin(time*(2.1 + 3.7*h) + h*61.) + .5*sin(time*(5.3 + 4.1*h) + h*17.)); }      // lamps miles away tremble in the air
        if (pulse.x + pulse.y + pulse.z > .0005) shown += dot(textureLod(redT, p, 0.).rgb, pulse)*vec3(1., .10, .06); } }
    else if (st.r > .003) {
        vec4 l = texture(landT, p); if (shareSun > .01 && l.a > .01) { vec2 P = camXY + d.xy*scaleD*exp2(st.g*11.); vec3 q3 = l.a*sunTint; l.rgb *= 1. - q3/(q3 + 1. - l.a + 1e-4)*(1. - textureLod(shadeT, (P + sunDir.xy/max(sunDir.z, .06)*base - drift)/32768., 0.).r); }
        vec3 back = c; c = back*(1. - st.r) + l.rgb;
        if (flash.r + flash.g + flash.b > 1e-4) { float k = 1.; if (flash.w > 0.) { vec2 v = (px - flashAt.xy)/flash.w; k = 1./(1. + 5.*dot(v, v)); } float m = dot(l.rgb, vec3(.3, .6, .1)); c += l.rgb/max(m, 1e-4)*min(m, flashAt.z)/flashAt.z*flash.rgb*k; }
    }
    if (bloom > .001 && px.y > around.y && px.y < around.y + around.w) c += textureLod(haloT, (px - around.xy)/around.zw, 0.).rgb*bloom*(1. - st.r);      // halo.frag
    if (blowing > .5 && p.y > 0. && p.y < 1.) { vec4 s = texture(driftT, p); c = c*(1. - s.a) + s.rgb; }
    vec3 o = srgb(film(c*balance, curve)); o = calm(o, vec4(mix(colour.xy, max(colour.xy, land), photo > .5 ? 0. : st.r), colour.zw)); if (photo > .5) o = mix(o, srgb(shown), st.r); fragColor = vec4(o + grain(floor(gl_FragCoord.xy), seed)*dith, 1.);
}
