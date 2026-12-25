#version 440
// A picture that somebody has chosen, over the whole screen (windows/ui/Egna.qml): cut to the screen, or whole on itself out of focus; darker under the words when it is bright.
layout(location=0) in vec2 qt_TexCoord0; layout(location=0) out vec4 fragColor;
layout(std140, binding=0) uniform buf { mat4 qt_Matrix; float qt_Opacity; float aspect; float pic; float hel; float sloja; vec4 ruta; vec4 ord; vec4 drift; };      // aspect, pic: width/height of the screen and of the picture; hel: 1 = whole; ruta: middle and height of a whole one; ord: x, y, width, height of the words, share of the screen; drift: aside, up, how much larger
layout(binding=1) uniform sampler2D source;
layout(binding=2) uniform sampler2D liten;      // the same picture, 96 points wide
vec3 mjuk(vec2 uv) {      // the small one without its squares: a cubic B-spline in four looks
    vec2 n = vec2(textureSize(liten, 1)), p = uv*n - .5, f = fract(p); p -= f;
    vec2 a = f*f, b = a*f, w0 = (1. - 3.*f + 3.*a - b)/6., w1 = (4. - 6.*a + 3.*b)/6., w3 = b/6., w2 = 1. - w0 - w1 - w3, s0 = w0 + w1, s1 = w2 + w3, t0 = (p - .5 + w1/s0)/n, t1 = (p + 1.5 + w3/s1)/n;
    return s0.y*(s0.x*textureLod(liten, t0, 1.).rgb + s1.x*textureLod(liten, vec2(t1.x, t0.y), 1.).rgb) + s1.y*(s0.x*textureLod(liten, vec2(t0.x, t1.y), 1.).rgb + s1.x*textureLod(liten, t1, 1.).rgb);
}
vec2 skuren(vec2 p) { if (pic > aspect) p.x *= aspect/pic; else p.y *= pic/aspect; return p; }
void main() {
    vec2 p = qt_TexCoord0 - .5, luft = vec2(.5)*(1. - 1./drift.z), uv = skuren(p/drift.z + drift.xy*luft) + .5, o = ord.xy + ord.zw*.5; vec3 c;
    if (hel < .5) c = texture(source, uv).rgb;
    else {
        float h = min(ruta.z, .94*aspect/pic); vec2 hh = vec2(h*pic, h)*.5, q = (qt_TexCoord0 - ruta.xy)*vec2(aspect, 1.), d = abs(q) - hh + .008;
        float e = length(max(d, 0.)) + min(max(d.x, d.y), 0.) - .008, inne = clamp(.5 - e/max(fwidth(e), 1e-5), 0., 1.);
        c = mjuk(uv)*.5*(1. - .55*exp(-max(e - .004, 0.)*26.));
        c = mix(c, texture(source, q/(2.*hh) + .5).rgb, inne);
    }
    if (sloja > .5) {      // white words on snow cannot be read
        vec3 l = textureLod(liten, skuren(o - .5) + .5, 3.).rgb*(hel > .5 ? .5 : 1.); vec2 d = (qt_TexCoord0 - o)/(ord.zw*.5); d *= d; d *= d;
        c *= 1. - .56*smoothstep(.20, .85, dot(l, vec3(.2126, .7152, .0722)))*(1. - smoothstep(.4, 3.4, sqrt(sqrt(d.x + d.y))));
    }
    c += (fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5)/255.;
    fragColor = vec4(clamp(c, 0., 1.), 1.)*qt_Opacity;
}
