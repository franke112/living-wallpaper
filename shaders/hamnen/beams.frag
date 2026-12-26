#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// Sunbeams through gaps in the clouds: every point looks towards the sun and counts how much of the bank (wonder.glsl) stands in the way. 480x185 points of the sky in the picture, one number each; wonder.frag lays them over the sky, and the sea mirrors them.
layout(std140, binding = 0) uniform buf { mat4 qt_Matrix; float qt_Opacity; float time; vec4 cam; vec4 part; vec3 sunDir; vec4 kinds; vec4 moods; vec3 bowTo; };
layout(binding = 1) uniform sampler2D cnoise;
layout(binding = 5) uniform sampler2D auroraT;
#include "view.glsl"
#include "wonder.glsl"
void main() {
    vec3 d = rayAt(part.xy + qt_TexCoord0*part.zw, cam); float x = sideOf(d), e = asin(clamp(d.z, -1., 1.)), sx = sideOf(sunDir), se = asin(clamp(sunDir.z, -1., 1.)); vec2 to = vec2(x - sx, e - se); float l = length(to), j = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))), od = 0.;
    float past = min(l, .20); vec2 u = to/max(l, 1e-4);                                 // only the bank close to the sun throws shadows; what is further down lies in the light
    for (int i = 0; i < 26; i++) { float s = (float(i) + j)/26.*past; od += bank(sx + u.x*s, se + u.y*s); }
    float a = atan(u.x, -u.y), fine = nz(vec3(a*1.9 + 3., .37, time/1800.*22.)).b*.6 + nz(vec3(a*6.5, .71, time/1800.*41.)).b*.4;      // gaps finer than the bank's own
    float open = exp(-od/26.*past*24.)*2.4*smoothstep(.34, .62, fine + .10*smoothstep(.1, .0, od/26.)), down = smoothstep(.15, .75, -u.y + .25);
    fragColor = vec4(min(open, 1.4)*down*smoothstep(.015, .10, l)*exp(-l*1.7), 0., 0., 1.);
}
