#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// Pass 4d, only in fog after dark: the lamps of the town alone, a quarter as large: what is brighter than the fog itself. fogpic.frag makes their halos of it.
layout(std140, binding = 0) uniform buf { mat4 qt_Matrix; float qt_Opacity; vec2 texel; float least; };
layout(binding = 1) uniform sampler2D townT;
void main() { vec3 s = vec3(0.); for (int j = 0; j < 2; j++) for (int i = 0; i < 2; i++) { vec3 c = texture(townT, qt_TexCoord0 + (vec2(i, j)*2. - 1.)*texel).rgb; float y = max(c.r, max(c.g, c.b)); s += c*smoothstep(least, least*2.5, y)*(.35 + .65*min(y*.8, 3.)); } fragColor = vec4(s*.25, 1.); }
