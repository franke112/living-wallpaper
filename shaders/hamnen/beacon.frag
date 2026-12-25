#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// A red lamp far away: a small core and its glow in the air. Added to the picture (a = 0).
layout(std140, binding = 0) uniform buf { mat4 qt_Matrix; float qt_Opacity; vec3 tint; float strength; };
void main() { vec2 q = (qt_TexCoord0 - .5)*2.; float r = dot(q, q); fragColor = vec4(tint*strength*(1.2*exp(-r*70.) + .16*exp(-r*9.)*smoothstep(1., .5, r)), 0.); }
