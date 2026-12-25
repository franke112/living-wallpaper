#version 440
// The words over a picture (Vader.qml, plain): dark on a bright sky, light on a dark one, the whole block alike. Which one it is, is in `meter` (inkmeter.frag).
// Neither stands out well from a sky that is grey in the middle, so there the words get a soft edge of the other kind.
layout(location=0) in vec2 qt_TexCoord0; layout(location=0) out vec4 fragColor;
layout(std140, binding=0) uniform buf { mat4 qt_Matrix; float qt_Opacity; vec3 dark; vec3 light; vec2 texel; float edge; };      // texel: one unit of length for the edge, share of the words' own picture. edge: the most it covers
layout(binding=1) uniform sampler2D source;
layout(binding=2) uniform sampler2D meter;
void main() {
    vec4 m = textureLod(meter, vec2(.5), 0.); float a = texture(source, qt_TexCoord0).a, k = edge*(1. - smoothstep(.07, .19, abs(m.b - .545))), h = 0.;
    if (k > .004) {
        for (int i = 0; i < 16; i++) { float w = 6.2832*float(i)/8. + (i > 7 ? .3927 : 0.), r = i > 7 ? 5.5 : 2.4; h += texture(source, qt_TexCoord0 + vec2(cos(w), sin(w))*r*texel).a*(i > 7 ? .6 : 1.); }
        h = min(1., (h + a*2.)/7.)*k;
    }
    if (a + h <= 0.) { fragColor = vec4(0.); return; }
    vec3 ink = mix(light, dark, m.r), other = mix(dark, light, m.r);
    fragColor = vec4(ink*a + other*h*(1. - a), a + h*(1. - a))*qt_Opacity;
}
