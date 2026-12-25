#version 440
// An aeroplane a few miles away: a small dark or sunlit shape by day, its lamps by night, the white line behind it high up in clear air. In px of the 3840x2160 frame.
layout(location=0) in vec2 qt_TexCoord0;
layout(location=0) out vec4 fragColor;
layout(std140, binding=0) uniform buf {
    mat4 qt_Matrix; float qt_Opacity; float air; float lampsOn; float beat; vec4 box; vec4 hull; vec4 wing; vec4 finAt; vec4 trail; vec4 lamps; vec3 tint; vec3 sun; vec3 balance; vec4 curve; vec4 colour; vec4 rTown; vec4 rBridge; vec4 cam; vec4 skyPart; vec4 slotA; vec4 slotB; vec4 slotK; vec4 live; float above;
};      // box: the item in the frame.  finAt: fin, then the plane itself.  trail: where the line behind it ends, its strength, thickness of the hull px.  lamps: landing, port side seen, seen from behind, size of a lamp
layout(binding=1) uniform sampler2D townS;
layout(binding=2) uniform sampler2D bridgeS;
layout(binding=3) uniform sampler2D clearT;
layout(binding=4) uniform sampler2D cloudA;
layout(binding=5) uniform sampler2D cloudB;
layout(binding=6) uniform sampler2D cnoise;
#include "film.glsl"
#include "photosky.glsl"
float line(vec2 p, vec2 a, vec2 b, float r) { vec2 d = b - a; float h = clamp(dot(p - a, d)/max(dot(d, d), 1e-6), 0., 1.); return length(p - a - d*h) - r; }
float open_(sampler2D s, vec4 r, vec2 px) { vec2 q = (px - r.xy)/r.zw; return any(lessThan(q, vec2(0.))) || any(greaterThan(q, vec2(1.))) ? 1. : 1. - textureLod(s, q, 0.).r; }
float pulse(float t, float w) { return smoothstep(0., .05, t)*exp(-max(t - .05, 0.)/w); }
void main() {
    vec2 px = box.xy + qt_TexCoord0*box.zw, p = px - finAt.zw; float free = open_(townS, rTown, px)*open_(bridgeS, rBridge, px); if (free < .01) discard;
    if (above > .001) free *= mix(1., pow(1. - cloudsNow(px).a, 1.5), above);                  // behind the clouds when it flies over them
    float r = trail.w, a = clamp(.5 - line(p, hull.xy, hull.zw, r), 0., 1.); a = max(a, .85*clamp(.5 - line(p, wing.xy, vec2(0.), r*.42), 0., 1.)*min(1., r*1.4 + .3)); a = max(a, .85*clamp(.5 - line(p, wing.zw, vec2(0.), r*.42), 0., 1.)*min(1., r*1.4 + .3)); a = max(a, clamp(.5 - line(p, hull.zw, finAt.xy, r*.5), 0., 1.));
    a *= air; vec3 c = tint*.42 + sun*.35;
    if (trail.z > .001) { vec2 d = trail.xy; float L = length(d), s = dot(p, d)/L, w = .7 + 1.9*sqrt(clamp(s/L, 0., 1.)), n = dot(p, vec2(-d.y, d.x)/L), k = smoothstep(4., 16., s)*smoothstep(L, L*.25, s)*exp(-n*n/(w*w))*trail.z*(.85 + .15*sin(s*.021 + 2.*sin(s*.0071))); c = mix(tint*1.15 + sun*.55, c, a/max(a + k*(1. - a), 1e-4)); a = a + k*(1. - a); }
    vec3 o = calm(srgb(film(c*balance, curve)), colour)*a, l = vec3(0.);
    if (lampsOn > .001) {
        float z = lamps.w*1.18, t = fract(beat/1.27)*1.27; vec2 q = p - hull.xy*.3; float e = dot(q, q);
        l += lamps.x*(vec3(1., .97, .90)*exp(-e/(2.6*z*z)) + vec3(.55, .52, .47)*.30/(1. + e/(5.*z*z))*smoothstep(26.*z, 8.*z, sqrt(e)));
        vec2 w = lamps.y > .5 ? wing.xy : wing.zw; e = dot(p - w, p - w); l += (1. - lamps.x)*.60*(lamps.y > .5 ? vec3(1., .13, .08) : vec3(.10, .95, .45))*exp(-e/(1.1*z*z)); e = dot(p - hull.zw, p - hull.zw); l += lamps.z*.40*vec3(1., .95, .85)*exp(-e/(1.1*z*z));
        l += (.80 - .35*lamps.x)*(pulse(t, .07) + .8*pulse(t - .20, .07)*step(.20, t))*vec3(.92, .96, 1.)*exp(-dot(p, p)/(1.7*z*z)) + .60*pulse(fract(beat/1.05 + .4)*1.05, .16)*vec3(1., .10, .06)*exp(-dot(p - finAt.xy, p - finAt.xy)/(1.6*z*z));
        l *= lampsOn; }
    if (a + l.r + l.g < .003) discard;
    fragColor = vec4(o + l, a)*free*qt_Opacity;
}
