#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// The rain further off, where no drop can be told from the next: sheets of it that fall and sweep across with the gusts, and the spray it whips up from ground and sea. Small and soft, laid over the finished picture (Fall.qml). Premultiplied.
layout(std140, binding = 0) uniform buf { mat4 qt_Matrix; float qt_Opacity; float time; float much; float lean; float horizon; vec3 tint; float sweep; vec3 flash; vec3 balance; vec4 curve; vec4 colour; vec4 look; };      // much: 0..1; lean: sideways for each pixel down; sweep: how far the gusts have gone, turns of the noise; look: how thick, spray, how much a flash lights, -
layout(binding = 1) uniform sampler2D cnoise;
#include "film.glsl"
vec4 nz(vec3 p) {
    float z = fract(p.z)*64. - .5, i = floor(z); vec2 l = fract(p.xy)*128. + 1.; float a = mod(i + 64., 64.), b = mod(i + 65., 64.);
    return mix(textureLod(cnoise, (vec2(mod(a, 8.), floor(a/8.))*130. + l)/1040., 0.), textureLod(cnoise, (vec2(mod(b, 8.), floor(b/8.))*130. + l)/1040., 0.), z - i);
}
void main() {
    vec2 px = qt_TexCoord0*vec2(3840., 2160.); float t = time/1800., u = px.x - lean*px.y, v = px.y, down = px.y - horizon;
    // gusts: broad bands that travel; in them the rain is several times as thick
    vec4 g = nz(vec3(u/5200. - sweep, v/9000., t*30.)); float gust = smoothstep(.36, .66, g.b*.65 + nz(vec3(u/1900. - sweep*2.2, v/5200. - t*90., t*44. + .3)).b*.35);
    // three curtains, one behind the other: long threads that fall, the nearer the faster and the wider apart
    float a = nz(vec3(u/760. - sweep*3., v/7600. - t*360., .11)).b, b = nz(vec3(u/330. - sweep*4., v/5200. - t*420. + (a - .5)*.05, .47)).g, c = nz(vec3(u/118., v/2900. - t*560., .81)).b;
    float d = smoothstep(.40, .74, a)*.50 + smoothstep(.42, .78, b)*.34 + smoothstep(.45, .8, c)*.22; d *= .25 + .95*gust;
    float air = .10 + .22*gust;                                                         // what hangs between the threads
    float low = exp(-abs(down)/170.), ground = down > 0. ? 1. : low; float spray = low*(.45 + .8*gust)*(.7 + .6*nz(vec3(px.x/900. - sweep*5., v/420., t*140.)).b)*look.y;
    float k = clamp((d*(down < 0. ? .85 : .6) + air + spray)*look.x*much*much, 0., .82); vec3 l = tint*(.72 + .55*d) + flash*look.z*(.35 + 1.3*d + .5*gust);
    fragColor = vec4(calm(srgb(film(l*balance, curve)), colour), 1.)*k*qt_Opacity;
}
