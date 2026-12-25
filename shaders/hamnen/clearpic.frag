#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// Pass 3a: above, the clear sky in the picture, without the sun's disc; below, what a cloud in that direction looks like: to the left in full sun (a: how much of it the haze lets through to us), to the right in shade (a: 1 against a low sun)
// In a corner of the upper alpha, that nobody else reads: the moon's face, for final.frag, which has no place left for a picture of its own (Direct3D 11: 16 at the most)
layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix; float qt_Opacity; float vis; float age; float moonOn;
    vec4 cloud; vec4 look; vec4 cam; vec4 part;
    vec3 sunDir; float cirrus; vec3 moonDir; float storm; vec3 sunTop; float steps; vec3 moonTop; float dome;
    vec3 grey; vec3 glow; vec3 glowUp; vec3 airglow; vec2 drift; vec2 windTo; vec4 thin; vec4 thin2; vec4 sunset; vec4 back; vec4 high; vec4 band; vec4 nightC; vec4 bandHue; vec4 blueUp; vec4 blueLow; vec4 blueBand;
};
layout(binding = 1) uniform sampler2D airT;
layout(binding = 2) uniform sampler2D skyS;
layout(binding = 3) uniform sampler2D skyM;
layout(binding = 4) uniform sampler2D cnoise;
layout(binding = 5) uniform sampler2D moonT;
const float LIT = .15, SHADED = .035, SKYLIT = .42;      // shares of the light on a cloud that come to us
#include "air.glsl"
#include "clear.glsl"
#include "view.glsl"
#include "clouds.glsl"
#include "sky.glsl"
#include "moon.glsl"
void cloudLight(vec3 d, out vec4 lit, out vec4 shade) {
    float z = max(d.z, .002), t = shellAt(z, cloud.y), cs = dot(d, sunDir), cm = dot(d, moonDir), low = smoothstep(.16, .03, sunDir.z), dark = smoothstep(-.14, -.20, sunDir.z); vec3 L = vec3(.2126, .7152, .0722);
    vec3 behind = clearSky(vec3(d.xy, z), false), up = (clearSky(vec3(0., 0., 1.), false) + clearSky(normalize(vec3(-sunDir.xy, .5)), false))*.5, sun = cloudSun(cloud.y + cloud.z*.6);
    sun = mix(dot(sun, L)*vec3(1.12, 1., .84), sun, .55 + .45*smoothstep(.04, .22, sunDir.z))*mix(.72, 1., smoothstep(0., .10, sunDir.z));
    vec2 az = normalize(sunDir.xy + 1e-5); vec3 west = clearSky(normalize(vec3(az, .05)), false)*(1. - dark), moon = trans(airT, cloud.y, moonDir.z)*moonTop*moonOn; moon = mix(moon, dot(moon, L)*vec3(.84, 1., 1.22), .8);
    float to = max(.5 + .5*dot(normalize(d.xy + 1e-5), az), 0.), pw = .30 + .70*to*to*to, rose = 1. + sunset.x*smoothstep(-.02, -.09, sunDir.z), against = smoothstep(back.z, back.w, cs)*smoothstep(-.005, .03, sunDir.z)*low;
    vec3 a = sun*(LIT + .35*hg(cs, .65)) + up*.75 + behind*.15, b = sun*SHADED + (up*SKYLIT + behind*.22)*mix(1., .62, low);                      // a white cloud: the sun on it, the sky on it; its underside: the light that has come through, the sky and the ground
    a = mix(a, sun*(LIT + .35*hg(cs, .65)) + up*.55 + behind*.12, low); a += west*thin.z*rose*pw*.95*low; b += west*thin.z*rose*pw*.16*low;                                                       // after the sunset the sky in the west lights them from the side
    a += moon*(.05 + .5*(.7*hg(cm, .6) + .3/(4.*PI))); b += moon*.012; vec3 city = glow*mix(1., nightC.y*cityAt(d.xy), dark); a += city*mix(.25, .60, dark); b += city*mix(.55, 1.70, dark);
    vec3 beta = BR + AN*max(2e-6, 3.912/vis - BR.y), F = exp(-beta*t*exp(-z*t/1800.)*.62);
    b *= mix(1., .55, against); a = mix(behind, a, F); b = mix(behind, b, mix(F, sqrt(F), max(against, low*.6))); float seen = smoothstep(62000., 24000., t);
    float full = max(cloud.w, storm);                                                                                          // a complete cover: grey from within
    if (full > .005) { float s = lid(z); vec3 lamps = lidLamps(d), g = lamps + grey*s; F = exp(-beta*t*mix(.12, .035, storm));
        vec3 far = grey*mix(look.x, s, storm); a = mix(a, mix(far, g*mix(1.42, 1.45, storm), F), full); b = mix(b, mix(far, g*mix(.60, .38, storm), F), full); seen = mix(seen, 1., full); }
    lit = vec4(a, seen); shade = vec4(b, against);
}
void main() {
    vec2 q = vec2(qt_TexCoord0.x, qt_TexCoord0.y*2.); bool below = q.y > 1.; if (below) q = vec2(fract(q.x*2.), q.y - 1.);
    vec3 d = rayAt(part.xy + q*part.zw, cam); d = vec3(d.xy, max(d.z, .0005)); if (!below) { fragColor = vec4(clearSky(d, true), moonMade(moonT, qt_TexCoord0)); return; }
    vec4 lit, shade; cloudLight(d, lit, shade); fragColor = qt_TexCoord0.x < .5 ? lit : shade;
}
