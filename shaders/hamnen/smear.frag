#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// Pass 4c: the mirror picture pulled out in height (sigma: rows of the source, step: distance between the 25 samples), for water that is not still
layout(std140, binding = 0) uniform buf { mat4 qt_Matrix; float qt_Opacity; float sigma; vec2 texel; };
layout(binding = 1) uniform sampler2D src;
void main() {
    vec4 s = vec4(0.); float w = 0.; for (int i = -12; i <= 12; i++) { float x = float(i)/12.*2.4, g = exp(-.5*x*x); vec2 q = qt_TexCoord0 + vec2(0., x*sigma*texel.y); if (q.y < 0.) q.y = -q.y;
        vec4 c = q.y > 1. ? vec4(0.) : texture(src, q)*.5 + .25*texture(src, q + vec2(texel.x, 0.)) + .25*texture(src, q - vec2(texel.x, 0.)); s += c*g; w += g; }
    fragColor = s/w;
}
