#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// Pass 4b: coasts, bridge and town as a flat sea would show them, in one picture: from the horizon down, a = coverage
layout(std140, binding = 0) uniform buf { mat4 qt_Matrix; float qt_Opacity; vec4 part; vec4 rFar; vec4 rBridge; vec4 rTown; vec4 lights; vec2 lit; };
layout(binding = 1) uniform sampler2D farT;
layout(binding = 2) uniform sampler2D bridgeT;
layout(binding = 3) uniform sampler2D townT;
layout(binding = 4) uniform sampler2D lightT;
vec4 at(sampler2D t, vec4 r, vec2 px) { vec2 q = (px - r.xy)/r.zw; return any(lessThan(q, vec2(0.))) || any(greaterThan(q, vec2(1.))) ? vec4(0.) : texture(t, q); }
void main() { vec2 px = part.xy + qt_TexCoord0*part.zw; vec4 c = at(farT, rFar, px), b = at(bridgeT, rBridge, px), t = at(townT, rTown, px); c = c*(1. - b.a) + b; c = c*(1. - t.a) + t;
    if (lights.x > 0.) { vec3 l = texture(lightT, qt_TexCoord0).rgb; float s = min(11200., lights.z/max(px.y - lights.w, .1)); c.rgb += l*l*lights.x*mix(lit.x, lit.y, smoothstep(1500., 5000., s))*exp(-lights.y*s); }      // every lamp as a point (bake lights). lights: strength, extinction 1/m, height of the eye over a mirrored lamp times focal length, the horizon's row
    fragColor = c; }
