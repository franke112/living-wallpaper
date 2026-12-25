#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// Pass 1a: how much light comes through the air. x: height of the sun as sine (-.2 .. 1: the sun shines on the top of the air until it is 10 degrees down), y: height above the sea (root)
layout(std140, binding = 0) uniform buf { mat4 qt_Matrix; float qt_Opacity; float vis; vec3 ozone; };
#include "air.glsl"
void main() {
    BO = ozone;
    vec2 q = (qt_TexCoord0*vec2(256., 64.) - .5)/vec2(255., 63.); float mu = q.x*1.2 - .2, h = max(1., q.y*q.y*1e5), r = RG + h;
    if (hitsGround(r, mu)) { fragColor = vec4(0., 0., 0., 1.); return; }
    float L = toTop(r, mu), last = 0.; vec3 od = vec3(0.);
    for (int i = 0; i < 40; i++) { float t = L*pow((float(i) + 1.)/40., 2.), tm = (t + last)*.5; vec3 a, e; float m; medium(sqrt(r*r + tm*tm + 2.*r*mu*tm) - RG, a, m, e); od += e*(t - last); last = t; }
    fragColor = vec4(exp(-od), 1.);
}
