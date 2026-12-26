#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// Pass 6: the sea. Near waves are drawn, far waves are statistics (docs/RENDERING.md "Water"). a = 1. The shader itself is water.glsl; this is Quiet's kind.
#include "seain.glsl"
#include "view.glsl"
#include "gust.glsl"
#include "fog.glsl"
#include "lamps.glsl"
#include "surf.glsl"
#include "water.glsl"
