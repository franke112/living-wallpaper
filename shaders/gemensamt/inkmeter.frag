#version 440
// One pixel that remembers which ink the words have (Vader.qml): r = the ink now, 0 light, 1 dark; g = the one it is going to. It changes its mind only when the picture behind has become clearly brighter or darker, and is then quick about it: half way is grey on grey.
layout(location=0) in vec2 qt_TexCoord0; layout(location=0) out vec4 fragColor;
layout(std140, binding=0) uniform buf { mat4 qt_Matrix; float qt_Opacity; vec4 area; vec2 limits; float pace; };      // area: x, y, width, height of the words, share of the picture. limits: darker than the first the ink is light, brighter than the second it is dark
layout(binding=1) uniform sampler2D behind;
layout(binding=2) uniform sampler2D before;
void main() {
    float y = 0.; for (int i = 0; i < 20; i++) y += dot(textureLod(behind, area.xy + area.zw*(vec2(i % 5, i/5) + .5)/vec2(5., 4.), 0.).rgb, vec3(.2126, .7152, .0722))/20.;
    vec4 was = textureLod(before, vec2(.5), 0.); bool first = was.a < .5;
    float to = y > limits.y ? 1. : y < limits.x ? 0. : first ? step((limits.x + limits.y)*.5, y) : step(.5, was.g);
    fragColor = vec4(first ? to : was.r + clamp(to - was.r, -pace, pace), to, y, 1.);
}
