#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// Pass 3a+, only while something great happens in the sky (Wonders.qml): the picture of clearpic.frag once more, with it. Above the clear sky (a: the moon's map, left as it is), below the two colours a cloud has: what is added to all three lies in front of the clouds, what is added to the first behind them.
layout(std140, binding = 0) uniform buf { mat4 qt_Matrix; float qt_Opacity; float time; vec4 cam; vec4 part; vec4 kinds; vec4 strike; vec4 strike2; vec4 moods; vec3 sunDir; float bloom; vec3 bowTo; float veil; vec3 beamCol; float fire; vec4 smokeLight; vec4 lightAt; vec4 puff0; vec4 puff1; vec4 puff2; vec4 puff3; vec4 puff4; vec4 puff5; vec2 gale; };      // puff: the smoke of a shell: x, y, radius (pixels of the frame), how thick
layout(binding = 1) uniform sampler2D clearT;
layout(binding = 2) uniform sampler2D cnoise;
layout(binding = 3) uniform sampler2D raysT;      // beams.frag
layout(binding = 4) uniform sampler2D glowT;      // what burns in front of the sky: fireworks, bolts, shooting stars
layout(binding = 5) uniform sampler2D auroraT;
#include "view.glsl"
#include "wonder.glsl"
vec3 smoke(vec3 c, vec2 p, vec4 s, float k) {
    if (s.w <= .003) return c; vec2 v = (p - s.xy)/s.z; float r = dot(v, v); if (r > 1.9) return c;
    vec4 a = nz(vec3(v*.21 + k*.37, time/1800.*20. + k*.2)), b = nz(vec3(v*.55 + (a.gb - .5)*.5 - k*.21, time/1800.*36. + k*.3)), e = nz(vec3(v*1.5 + (b.gb - .5)*.3, k*.4 + time/1800.*50.)); float d = (a.b*.45 + b.b*.35 + e.b*.2 - .34)*2.2 - r*.42; d = clamp(d, 0., 1.)*s.w;
    vec2 o = (p - lightAt.xy)/smokeLight.w; return mix(c, smokeLight.rgb*(.55 + 1.2*(b.b - .3))/(1. + 2.2*dot(o, o)) + c*.35, d*.72);
}
vec3 haze(vec2 q) {      // their light in the air round them: two sizes, each of twelve looks at a small copy, so that its squares are not seen
    vec3 c = vec3(0.); for (int i = 0; i < 12; i++) { float a = float(i)*2.39996, r = sqrt((float(i) + .5)/12.); vec2 o = vec2(cos(a), sin(a))*r; c += textureLod(glowT, q + o*vec2(.011, .0286), 2.5).rgb*.42 + textureLod(glowT, q + o*vec2(.048, .125), 4.).rgb*.62; } return c/12.;
}
void main() {
    vec2 q = vec2(qt_TexCoord0.x, qt_TexCoord0.y*2.); bool below = q.y > 1., lit = qt_TexCoord0.x < .5; if (below) q = vec2(fract(q.x*2.), q.y - 1.);
    vec4 was = textureLod(clearT, qt_TexCoord0, 0.); vec3 c = was.rgb, d = rayAt(part.xy + q*part.zw, cam); d = vec3(d.xy, max(d.z, .0005));
    if (gale.x != 1. && below) { float e = asin(clamp(d.z, 0., 1.)), slot = exp(-e*e*340.); c = lit ? c*gale.y*mix(vec3(.80, .97, 1.08), vec3(1.06, 1.18, .98)*1.25, slot)*(1. - .35*smoothstep(.12, .30, e)) : c*gale.x*vec3(.86, .98, 1.10)*(1. + .8*slot); }      // black underneath, and that sick pale light under its edge
    if (kinds.x > .001) { float r = fromSun(d); r = max(r + (nz(vec3(sideOf(d)*.8, d.z*1.6, .3)).b - .5)*.16*smoothstep(.02, .2, r), 0.); vec3 to = below ? lit ? fireLit(r) : fireShade(r) : fireSky(r); c = mix(c, to*fire, kinds.x*(below ? .94 : .90)); }
    if (kinds.y > .001) { float x = sideOf(d), e = asin(clamp(d.z, 0., 1.)), m = bank(x, e), near = acos(clamp(dot(d, sunDir), -1., 1.)), glare = exp(-near*near*70.);      // darker clouds than the day has, silver where the sun is close behind their edge
        float L = dot(c, vec3(.2126, .7152, .0722)); c = mix(c, vec3(L)*vec3(.90, .98, 1.10), .35*kinds.y)*(1. - moods.x*kinds.y*(below ? lit ? .72 : 1. : .60)); vec3 body = mix(vec3(.090, .105, .130), vec3(.24, .235, .23), smoothstep(.0, .25, e - .08)*.4 + .5*exp(-near*5.));
        c = mix(c, body + beamCol*glare*(1. - m)*2.4, m*kinds.y*.96); c += beamCol*kinds.y*(m*(1. - m)*4.*(.05 + 1.5*exp(-near*9.)) + texture(raysT, q).r); }
    if (kinds.z > .001) { vec3 a = northern(d)*kinds.z; c += !below ? a : dot(a, vec3(.3333))*vec3(.05, .16, .09)*(lit ? 1. : .35); }
    if (kinds.w > .001) { vec4 b = bow(d); c *= mix(1., b.a*(1. - moods.y*(below ? lit ? .75 : 1. : .8)), kinds.w); c += b.rgb*kinds.w*smoothstep(-.01, .03, d.z); }
    float s = glowing(d, strike) + glowing(d, strike2); if (s > 0.) c += BOLT*s*(below ? lit ? 1. : .16 : .5);
    if (bloom > 0.) { vec2 p = part.xy + q*part.zw; c = smoke(c, p, puff0, 1.); c = smoke(c, p, puff1, 2.); c = smoke(c, p, puff2, 3.); c = smoke(c, p, puff3, 4.); c = smoke(c, p, puff4, 5.); c = smoke(c, p, puff5, 6.); }
    if (bloom > 0.) c += haze(q)*bloom*(below ? .8 : 1.);
    fragColor = vec4(c, was.a);
}
