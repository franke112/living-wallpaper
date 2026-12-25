#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// Pass 1c: the clear sky as seen from the ground for one light (sun or moon). Left half: air and light scattered many times. Right half: haze (its glow round the light is added when it is read).
// x: angle from the light's azimuth 0..180 degrees, y: height 0..90 degrees (root). Multiplied by the light outside the air (top).
layout(std140, binding = 0) uniform buf { mat4 qt_Matrix; float qt_Opacity; float vis; float lampZ; vec3 lamp; vec3 ozone; };
layout(binding = 1) uniform sampler2D airT;
layout(binding = 2) uniform sampler2D airM;
#include "air.glsl"
void main() {
    BO = ozone;
    vec2 q = qt_TexCoord0*vec2(256., 128.); bool haze = q.x > 128.; if (haze) q.x -= 128.; q = clamp((q - .5)/127., 0., 1.);
    float e = q.y*q.y*PI*.5, a = q.x*PI, r = RG + 20.; vec3 d = vec3(sin(a)*cos(e), cos(a)*cos(e), sin(e)), s = vec3(0., sqrt(max(0., 1. - lampZ*lampZ)), lampZ), T = vec3(1.), A = vec3(0.), B = vec3(0.);
    float L = min(toTop(r, max(d.z, 1e-4)), 8e5), last = 0.;
    for (int k = 0; k < 56; k++) {
        float t = L*pow((float(k) + 1.)/56., 2.), tm = (t + last)*.5, dt = t - last; last = t; vec3 p = vec3(0., 0., r) + d*tm, R, ex; float pr = length(p), m; medium(pr - RG, R, m, ex);
        vec3 s2 = exp(-ex*dt), in_ = T*(1. - s2)/max(ex, vec3(1e-12)); float mu = dot(p/pr, s); vec3 Ts = trans(airT, pr - RG, mu), M = multi(airM, pr - RG, mu);
        A += in_*(R*Ts + (R + AN*m)*M*(16.*PI/3.)); B += in_*Ts*AN*m; T *= s2;
    }
    fragColor = vec4((haze ? B : A)*lamp, 1.);
}
