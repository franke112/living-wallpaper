#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// Pass 4d: spring and autumn: the same picture with bare trees and with leaves, mixed (light already multiplied by its coverage, so both may be mixed as they are). k: share of the leaves, share of the green grass, which comes long before them and stays long after
layout(std140, binding = 0) uniform buf { mat4 qt_Matrix; float qt_Opacity; vec2 k; };
layout(binding = 1) uniform sampler2D bare;
layout(binding = 2) uniform sampler2D leafy;
layout(binding = 3) uniform sampler2D bareM;
layout(binding = 4) uniform sampler2D leafyM;
bool ground(sampler2D m, ivec2 p) { int c = int(texelFetch(m, p, 0).g*255. + .5); return c == 3 || c == 12; }
void main() { ivec2 p = ivec2(qt_TexCoord0*vec2(textureSize(bare, 0))); fragColor = mix(texelFetch(bare, p, 0), texelFetch(leafy, p, 0), ground(bareM, p) && ground(leafyM, p) ? k.y : k.x); }
