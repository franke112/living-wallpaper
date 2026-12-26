#version 440
// The light of the curtain: sharp and strongest at the lower edge, green, with rays of different height; pink under the edge where it is strong, and red to violet high up where the green has thinned out. Added to the others (a = 0).
layout(location=0) in vec4 on_; layout(location=0) out vec4 fragColor;
layout(std140, binding=0) uniform buf { mat4 qt_Matrix; float qt_Opacity; float time; vec4 cam; vec4 part; vec4 size; vec4 line; vec4 fold; vec4 look; };
layout(binding = 1) uniform sampler2D cnoise;
vec4 nz(vec3 p) {
    float z = fract(p.z)*64. - .5, i = floor(z); vec2 l = fract(p.xy)*128. + 1.; float a = mod(i + 64., 64.), b = mod(i + 65., 64.);
    return mix(textureLod(cnoise, (vec2(mod(a, 8.), floor(a/8.))*130. + l)/1040., 0.), textureLod(cnoise, (vec2(mod(b, 8.), floor(b/8.))*130. + l)/1040., 0.), z - i);
}
void main() {
    float u = on_.x, f = on_.y, t = time/1800., s = look.z, r = look.w;
    float n1 = nz(vec3(u*7.*r + s, s*3., t*30. + s)).b, n2 = nz(vec3(u*23.*r - s, s*5. + f*.03, t*70. + s)).b, n3 = nz(vec3(u*61.*r + s, s*7. + f*.05, t*110.)).b, rays = smoothstep(.24, .76, n1*.40 + n2*.36 + n3*.24);
    float part_ = smoothstep(.40, .66, nz(vec3(u*2.3 - t*5. + s, s*2., t*16. + s)).b*.75 + nz(vec3(u*.9 + s, s*6., t*9. + s)).b*.25), here = part_*(.25 + 1.1*rays*rays)*smoothstep(0., .07, u)*smoothstep(1., .93, u), tall = .55 + .75*rays;
    float edge = smoothstep(-.035, .045, f), g = edge*(exp(-max(f, 0.)*4.2/tall) + .55*exp(-pow(f/.075, 2.))), pink = smoothstep(-.085, -.02, f)*smoothstep(.03, -.025, f)*part_*rays, red = smoothstep(.18, .75, f)*exp(-max(f - .5, 0.)*3.2/tall);
    float air = exp(-max(on_.w - 4., 0.)*.055)*smoothstep(1.45, 1.05, f); vec3 c = here*on_.z*(g*mix(vec3(.13, 1., .27), vec3(.10, 1., .44), smoothstep(.0, .5, f)) + pink*vec3(.95, .22, .55)*.8 + red*vec3(.44, .07, .50)*.55);
    fragColor = vec4(c*look.x*air, 0.);
}
