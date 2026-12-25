#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// Where the town hides the sea wholly: 1 in blocks of 8 pixels of the frame that are solid town, with some pixels to spare (leaves sway). No sea is made there. g: some town just above: the waterline (water.glsl)
layout(std140, binding = 0) uniform buf { mat4 qt_Matrix; float qt_Opacity; vec4 part; vec4 rTown; };
layout(binding = 1) uniform sampler2D townS;
void main() {
    vec2 px = part.xy + qt_TexCoord0*part.zw; float a = 1.;
    for (int y = -5; y <= 5; y++) for (int x = -5; x <= 5; x++) { vec2 q = (px + vec2(x, y)*2. - rTown.xy)/rTown.zw; a = min(a, any(lessThan(q, vec2(0.))) || any(greaterThan(q, vec2(1.))) ? 0. : textureLod(townS, q, 0.).r); }
    float g = 0.; for (int y = 0; y <= 7; y++) for (int x = -2; x <= 2; x++) { vec2 q = (px + vec2(float(x)*2., 4. - float(y)*3.) - rTown.xy)/rTown.zw; if (!(any(lessThan(q, vec2(0.))) || any(greaterThan(q, vec2(1.))))) g = max(g, textureLod(townS, q, 0.).r); }
    fragColor = vec4(step(.995, a), step(.4, g), 0., 1.);
}
