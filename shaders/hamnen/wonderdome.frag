#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// Pass 3b+: the dome of dome.frag once more, with the great moments of wonder.frag in it: from here the houses, the ground and rough water get their share of the light.
layout(std140, binding = 0) uniform buf { mat4 qt_Matrix; float qt_Opacity; float time; vec4 cam; vec4 part; vec4 kinds; vec4 strike; vec4 strike2; vec4 moods; vec3 sunDir; float bloom; vec3 bowTo; float veil; vec3 beamCol; float fire; vec2 gale; };      // veil: how much of the sky is cloud
layout(binding = 1) uniform sampler2D domeT;
layout(binding = 2) uniform sampler2D cnoise;
layout(binding = 5) uniform sampler2D auroraT;
#include "view.glsl"
#include "wonder.glsl"
void main() {
    float az = qt_TexCoord0.x*TAU, v = 1. - qt_TexCoord0.y, el = v*v*TAU*.25; vec3 d = vec3(sin(az)*cos(el), cos(az)*cos(el), sin(el)), c = textureLod(domeT, qt_TexCoord0, 0.).rgb;
    if (gale.x != 1.) c *= mix(gale.x, gale.y, .42);
    if (kinds.x > .001) { float r = fromSun(d); c = mix(c, mix(fireSky(r), fireLit(r)*.55 + fireShade(r)*.45, veil)*fire, kinds.x*.9); }
    if (kinds.y > .001) c *= 1. - .5*moods.x*kinds.y;
    if (kinds.z > .001) c += northern(d)*kinds.z;
    if (kinds.w > .001) c *= 1. - .6*moods.y*kinds.w*smoothstep(.2, -.6, dot(d.xy, sunDir.xy));
    float s = glowing(d, strike) + glowing(d, strike2); if (s > 0.) c += BOLT*s*.6;
    fragColor = vec4(c, 1.);
}
