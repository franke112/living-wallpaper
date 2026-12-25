#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// Pass 3d: the sky of the picture, clouds and all, small and soft: what the water mirrors. (Mipmaps are made of it.)
layout(std140, binding = 0) uniform buf { mat4 qt_Matrix; float qt_Opacity; vec4 skyPart; vec4 cam; vec4 slotA; vec4 slotB; vec4 slotK; vec4 live; };
layout(binding = 1) uniform sampler2D clearT;
layout(binding = 2) uniform sampler2D cloudA;
layout(binding = 3) uniform sampler2D cloudB;
layout(binding = 4) uniform sampler2D cnoise;
#include "view.glsl"
#include "photosky.glsl"
void main() { vec2 px = skyPart.xy + qt_TexCoord0*skyPart.zw; vec4 k = cloudsNow(px); fragColor = vec4(clearAt(qt_TexCoord0)*(1. - k.a) + k.rgb, 1.); }
