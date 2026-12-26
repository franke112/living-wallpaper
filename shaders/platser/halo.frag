#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// What is bright in the dark spreads a little in the lens and in the air: three round spreads of the city's light, an eighth of its size, made again only when the city is. Reaches over and under the city: part = its rectangle in pixels of the frame.
layout(std140, binding = 0) uniform buf { mat4 qt_Matrix; float qt_Opacity; vec4 rect; vec4 part; };
layout(binding = 1) uniform sampler2D cityT;
void main() {
    vec2 px = part.xy + qt_TexCoord0*part.zw; vec3 c = vec3(0.); float one = float(textureSize(cityT, 0).x)/rect.z;                    // pixels of the picture to one of the frame
    for (int k = 0; k < 3; k++) {
        float wide = k == 0 ? 13. : k == 1 ? 34. : 105., much = k == 0 ? .10 : k == 1 ? .11 : .16, lod = max(0., log2(wide*.55*one)); vec3 s = vec3(0.);
        for (int i = 0; i < 40; i++) {                                                   // equal shares of a round bell curve
            float r = wide*sqrt(-2.*log(1. - (float(i) + .5)/40.5)), a = float(i)*2.39996 + float(k); vec2 q = (px + r*vec2(cos(a), sin(a)) - rect.xy)/rect.zw; q.x = clamp(q.x, .001, .999); if (rect.y + rect.w > 2159.) q.y = min(q.y, .999);
            if (q.y > 0. && q.y < 1.) s += textureLod(cityT, q, lod).rgb;
        }
        c += s/40.*much;
    }
    fragColor = vec4(c, 1.);
}
