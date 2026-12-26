#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// The sand the wind takes along, half the size of the picture: snakes of it that run over the ground, and plumes from the crests (land-plume.jpg, tools/desert). Premultiplied light, a = how much of what is behind it hides.
layout(std140, binding = 0) uniform buf { mat4 qt_Matrix; float qt_Opacity; float gone; float much; float time; float vis; vec4 rect; vec4 cam; vec2 windTo; float blow; float night; vec3 sunDir; float shade; vec3 sunIll; float way; vec3 skyAmb; float haze; vec3 sand; };      // gone: metres, wraps at 256; much: 0..1
layout(binding = 1) uniform sampler2D shapeT; layout(binding = 2) uniform sampler2D lookT; layout(binding = 3) uniform sampler2D plumeT; layout(binding = 4) uniform sampler2D cnoise; layout(binding = 5) uniform sampler2D landT; layout(binding = 6) uniform sampler2D farT;
#include "view.glsl"
vec4 nz(vec3 p) {
    float z = fract(p.z)*64. - .5, i = floor(z); vec2 l = fract(p.xy)*128. + 1.; float a = mod(i + 64., 64.), b = mod(i + 65., 64.);
    return mix(textureLod(cnoise, (vec2(mod(a, 8.), floor(a/8.))*130. + l)/1040., 0.), textureLod(cnoise, (vec2(mod(b, 8.), floor(b/8.))*130. + l)/1040., 0.), z - i);
}
void main() {
    vec2 q = qt_TexCoord0, px = rect.xy + q*rect.zw; vec3 d = rayAt(px, cam), S = sunIll/3.14159*shade; float t = time/1800.; vec4 sh = texture(shapeT, q); vec3 pl = texture(plumeT, q).rgb; float a = 0., b = 0.;
    float glow = .55 + 3.2*pow(max(dot(d, sunDir), 0.), 7.);                                 // dust throws the light on ahead: against the sun it burns
    if (sh.r > .5) {
        vec2 fb = texelFetch(farT, ivec2(q*vec2(textureSize(farT, 0))), 0).rg; float dist = 10.*exp2((fb.r*65280. + fb.g*255.)/65535.*11.); vec2 P = normalize(d.xy)*dist; float u = dot(P, windTo), v = P.x*windTo.y - P.y*windTo.x; vec4 lk = texture(lookT, q);
        vec4 g = nz(vec3((u - gone)/256., v/170., t*9.)); float gust = smoothstep(.40, .62, g.b*.7 + g.g*.3), bend = (nz(vec3(u/90., v/60., t*20.)).b - .5)*7.;
        float A = nz(vec3((u - gone)/64., (v + bend)/6.5, t*46.)).g, B = nz(vec3((u - gone*2.)/64., (v + bend*.7)/2.4, t*90. + .4)).b, C = nz(vec3((u - gone)/128., (v + bend)/19., .7 + t*30.)).b;
        float fine = smoothstep(420., 60., dist), snake = smoothstep(.55, .74, A)*(.55 + .9*B)*mix(.55, 1., fine) + smoothstep(.56, .78, C)*.55;
        float out_ = .22 + 1.1*smoothstep(.42, .72, lk.g) + .8*lk.b; a = snake*(.18 + gust)*out_*much*min(1.4, .16/max(-d.z, .05))*smoothstep(6., 16., dist)*smoothstep(2600., 500., dist)*.52;
        a += much*gust*out_*.05*smoothstep(3000., 300., dist);
    }
    if (pl.r > .01) {
        float dist = 10.*exp2(pl.b*11.), up = (cam.z - px.y)/cam.x*dist, along = pl.g*20.; float x = px.x*dist/cam.x*way;
        float A = nz(vec3((along - gone)/32., up/10. + along*.02, dist*.0031 + t*60.)).b, B = nz(vec3((along - gone*2.)/64. , up/3.4, dist*.0073 + t*120. + .3)).g, G = nz(vec3(x/170., dist*.0011, t*70.)).b;
        b = pl.r*smoothstep(.22, .72, A*.62 + B*.38)*(.25 + 1.25*smoothstep(.36, .62, G))*much*1.15;
    }
    vec3 L = sand*(S*glow + skyAmb*1.15); vec3 lb = L*1.12; float under = sh.r > .5 ? clamp(texture(landT, q).a*1.6, 0., 1.) : 1.; vec3 la = sand*(S*glow*mix(.12, 1., under) + skyAmb*1.15);
    a = 1. - exp(-a*blow); b = 1. - exp(-b*blow); vec3 c = la*a; c = c*(1. - b) + lb*b; float k = a + b - a*b; fragColor = vec4(c, k);
}
