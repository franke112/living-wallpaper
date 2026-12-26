#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// Pass 3d: the sky of the picture, clouds and all, small and soft: what the water mirrors. (Mipmaps are made of it.)
layout(std140, binding = 0) uniform buf { mat4 qt_Matrix; float qt_Opacity; vec4 skyPart; vec4 cam; vec4 slotA; vec4 slotB; vec4 slotK; vec4 live; float shine; };      // shine: 1 when something burns in front of the sky (Wonders.qml)
layout(binding = 1) uniform sampler2D clearT;
layout(binding = 2) uniform sampler2D cloudA;
layout(binding = 3) uniform sampler2D cloudB;
layout(binding = 4) uniform sampler2D cnoise;
layout(binding = 5) uniform sampler2D glowT;
#include "view.glsl"
#include "photosky.glsl"
void main() { vec2 px = skyPart.xy + qt_TexCoord0*skyPart.zw; vec4 k = cloudsNow(px); vec3 c = clearAt(qt_TexCoord0)*(1. - k.a) + k.rgb; if (shine > 0.) c += (textureLod(glowT, qt_TexCoord0, 1.).rgb*7. + textureLod(glowT, qt_TexCoord0, 3.).rgb*7.)*shine; fragColor = vec4(c, 1. - k.a); }      // a: how open the sky is there
