#version 440
#define FULL
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// Pass 6 in All out: every look at the water is mirrored by itself, and the smallest waves are drawn too. The shader itself is water.glsl.
#include "seain.glsl"
#include "view.glsl"
#include "gust.glsl"
#include "fog.glsl"
#include "lamps.glsl"
#include "surf.glsl"
#include "water.glsl"
