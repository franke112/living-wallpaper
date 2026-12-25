#version 440
// The words over a picture (Vader.qml, plain): dark on a bright sky, light on a dark one, the whole block alike. `behind` is the finished picture, as shown.
layout(location=0) in vec2 qt_TexCoord0; layout(location=0) out vec4 fragColor;
layout(std140, binding=0) uniform buf { mat4 qt_Matrix; float qt_Opacity; vec4 area; vec3 dark; vec3 light; vec2 limits; };      // area: x, y, width, height of the words, share of the picture. limits: brightness where light turns to dark
layout(binding=1) uniform sampler2D source;
layout(binding=2) uniform sampler2D behind;
void main() {
    float a = texture(source, qt_TexCoord0).a; if (a <= 0.) { fragColor = vec4(0.); return; }
    float y = 0.; for (int i = 0; i < 20; i++) y += dot(textureLod(behind, area.xy + area.zw*(vec2(i % 5, i/5) + .5)/vec2(5., 4.), 0.).rgb, vec3(.2126, .7152, .0722));
    fragColor = vec4(mix(light, dark, smoothstep(limits.x, limits.y, y/20.)), 1.)*a*qt_Opacity;
}
