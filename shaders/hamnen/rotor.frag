#version 440
// The three blades of a wind turbine, far out: thinner than a pixel, so their coverage is what counts. Into the picture on the water (linear, premultiplied).
layout(location=0) in vec2 qt_TexCoord0;
layout(location=0) out vec4 fragColor;
layout(std140, binding=0) uniform buf {
    mat4 qt_Matrix; float qt_Opacity; float turn; float squash; float radius; float dist; float vis; float foggy; float horizonY;
    vec4 box; vec2 hub; vec4 lowPart; vec4 rBridge; vec4 rFar; vec3 fogCol; vec3 tint;
};
layout(binding=1) uniform sampler2D skyLow; layout(binding=2) uniform sampler2D bridgeS; layout(binding=3) uniform sampler2D farS;
#include "life.glsl"
void main() {
    vec2 px = box.xy + qt_TexCoord0*box.zw, p = px - hub;
    p.x /= max(.12, squash);                                             // the rotor seen from the side is narrow
    float r = length(p), a = 0.;
    for (int i = 0; i < 3; i++) {
        float w = turn + 2.0943951*float(i); vec2 d = vec2(sin(w), -cos(w));
        float t = clamp(dot(p, d), 0., radius), e = length(p - d*t);
        float wide = mix(3.2, 1.1, t/radius)*radius/46.5;                // the blade in pixels: 93 m from tip to tip, 3 m wide at the root, 1 m at the tip. Thinner than a pixel: a veil
        a = max(a, clamp(max(wide, 1.)*.5 - e + .5, 0., 1.)*min(1., wide)*smoothstep(radius + .6, radius - .6, t));
    }
    a = max(a, smoothstep(1.3, .3, r));                                  // the hub
    a *= behind(bridgeS, rBridge, px, dist)*behind(farS, rFar, px, dist);
    if (a <= .001) discard;
    fragColor = vec4(haze(tint*a, a, px.x, dist), a)*qt_Opacity;
}
