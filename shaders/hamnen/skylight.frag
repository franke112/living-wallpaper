#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// Pass 3c: the light of the whole sky as four numbers per colour (spherical harmonics, order 1: Y00, x, y, z). 4x1.
layout(std140, binding = 0) uniform buf { mat4 qt_Matrix; float qt_Opacity; };
layout(binding = 1) uniform sampler2D domeT;
void main() {
    int k = int(qt_TexCoord0.x*4.); vec3 s = vec3(0.); const float PI = 3.14159265;
    for (int j = 0; j < 16; j++) for (int i = 0; i < 24; i++) {
        float el = (float(j) + .5)/16.*PI*.5, az = (float(i) + .5)/24.*2.*PI; vec3 d = vec3(sin(az)*cos(el), cos(az)*cos(el), sin(el));
        vec3 L = textureLod(domeT, vec2(az/(2.*PI), 1. - sqrt(el/(PI*.5))), 3.).rgb; s += L*cos(el)*(k == 0 ? .282095 : .488603*(k == 1 ? d.x : k == 2 ? d.y : d.z));
    }
    fragColor = vec4(s*(PI*.5/16.)*(2.*PI/24.), 1.);
}
