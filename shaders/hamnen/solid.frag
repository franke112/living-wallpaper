#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// Where the town hides the sea wholly: 1 in blocks of 8 pixels of the frame that are solid town, with some pixels to spare (leaves sway). No sea is made there. +2 in r: some town just above: the waterline. For the waves that come in (water.glsl), from the shore as it really runs (coast.frag): g: which way is straight out from it, radians from the way towards us; b: how far off it is m (< 0 in on the land, 900: far in or none); a: where along it
layout(std140, binding = 0) uniform buf { mat4 qt_Matrix; float qt_Opacity; vec4 part; vec4 rTown; vec4 cam; };
layout(binding = 1) uniform sampler2D townS;
layout(binding = 2) uniform sampler2D coastT;
vec3 shoreOf(vec2 P) {
    float best = 1e9; vec3 r = vec3(0., 900., 0.);
    for (int i = 0; i < 120; i++) {
        vec4 a = texelFetch(coastT, ivec2(i, 0), 0), b = texelFetch(coastT, ivec2(i + 1, 0), 0); if (a.w < .5 || b.w < .5) continue;
        if (i == 0) { a.xy += normalize(a.xy - b.xy)*80.; a.z += 80.; }              // it goes on outside the picture
        vec2 v = b.xy - a.xy; float L = max(length(v), .01), t = clamp(dot(P - a.xy, v)/(L*L), 0., 1.); vec2 q = P - a.xy - v*t, n = vec2(v.y, -v.x)/L; float d = length(q); if (d >= best) continue;
        best = d; bool tip = t >= 1. && (i == 119 || texelFetch(coastT, ivec2(i + 2, 0), 0).w < .5); float side = dot(q, n); vec2 o = d > 1.5 && (side > 0. || tip) ? q/d : n;      // round the outermost point the waves bend
        r = vec3(atan(o.x, o.y), tip ? d*(1. + 8.*max(-dot(o, n), 0.)) : side >= 0. ? d : d < 14. ? -d : 900., mix(a.z, b.z, t));
    }
    r.x = mod(r.x - cam.y - 3.14159265 + 9.42477796, 6.2831853) - 3.14159265; return r;
}
void main() {
    vec2 px = part.xy + qt_TexCoord0*part.zw; float a = 1.;
    for (int y = -5; y <= 5; y++) for (int x = -5; x <= 5; x++) { vec2 q = (px + vec2(x, y)*2. - rTown.xy)/rTown.zw; a = min(a, any(lessThan(q, vec2(0.))) || any(greaterThan(q, vec2(1.))) ? 0. : textureLod(townS, q, 0.).r); }
    float g = 0.; for (int y = 0; y <= 7; y++) for (int x = -2; x <= 2; x++) { vec2 q = (px + vec2(float(x)*2., 4. - float(y)*3.) - rTown.xy)/rTown.zw; if (!(any(lessThan(q, vec2(0.))) || any(greaterThan(q, vec2(1.))))) g = max(g, textureLod(townS, q, 0.).r); }
    vec3 s = vec3(0., 900., 0.); if (px.y > cam.z + 20.) { float h = atan((px.x - 1920.)/cam.x), d = cam.w*cam.x/((px.y - cam.z)*cos(h)); s = shoreOf(d*vec2(sin(cam.y + h), cos(cam.y + h))); }
    fragColor = vec4(step(.995, a) + 2.*step(.4, g), s);
}
