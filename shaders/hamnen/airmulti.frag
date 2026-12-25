#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// Pass 1b: light scattered many times: second order, then a geometric series
layout(std140, binding = 0) uniform buf { mat4 qt_Matrix; float qt_Opacity; float vis; vec3 ozone; };
layout(binding = 1) uniform sampler2D airT;
#include "air.glsl"
void main() {
    BO = ozone;
    vec2 q = (qt_TexCoord0*vec2(128., 32.) - .5)/vec2(127., 31.); float mus = (q.x*2. - 1.)*abs(q.x*2. - 1.), h = q.y*1e5, r = RG + h + 1.; vec3 L2 = vec3(0.), F = vec3(0.), s = vec3(sqrt(max(0., 1. - mus*mus)), 0., mus);
    for (int a = 0; a < 8; a++) for (int b = 0; b < 8; b++) {
        float ct = 1. - 2.*(float(a) + .5)/8., ph = 2.*PI*(float(b) + .5)/8., st = sqrt(1. - ct*ct); vec3 d = vec3(st*cos(ph), st*sin(ph), ct); bool gr = hitsGround(r, ct);
        float Lm = gr ? -r*ct - sqrt(r*r*(ct*ct - 1.) + RG*RG) : toTop(r, ct); vec3 T = vec3(1.);
        for (int k = 0; k < 20; k++) {
            float t = Lm*(float(k) + .5)/20., dt = Lm/20.; vec3 p = vec3(0., 0., r) + d*t, R, e; float pr = length(p), m; medium(pr - RG, R, m, e);
            vec3 sc = R + AN*m, s2 = exp(-e*dt), in_ = (1. - s2)/max(e, vec3(1e-12)); L2 += T*sc*trans(airT, pr - RG, dot(p/pr, s))*in_/(4.*PI); F += T*sc*in_; T *= s2;
        }
        if (gr) { vec3 p = normalize(vec3(0., 0., r) + d*Lm); float c = dot(p, s); L2 += T*trans(airT, 0., c)*max(0., c)*(.1/PI); }
    }
    fragColor = vec4(L2/64./(1. - F/64.), 1.);
}
