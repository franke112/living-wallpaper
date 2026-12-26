#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// The land of a desert (tools/desert) in the light of now: sun or moon with their shadows, the sky, what the lit sand throws back, a fire. rgb = light times coverage, haze included; a = the share of it that comes straight from the sun.
layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix; float qt_Opacity; float sunH; float sunMix; float blur; vec4 rect; vec4 cam; vec4 pick; vec4 pickB; vec3 sunDir; float shade; vec3 sunIll; float foggy; vec3 fogCol; float fogUp;
    vec3 sand; float vis; vec3 stone; float hazeFrom; vec3 casing; float wet; vec4 lowPart; float burst; vec4 fire; vec3 fireCol; float dust; vec4 flood; float moonlit; float seed; vec2 fireAt2; vec3 starAmb; vec4 town;
};      // sunDir, sunIll: the sun, or the moon at night (moonlit 1). fire: x, y, z in metres, 1 when it burns. flood: colour of the lamps that light the stone, how strong
layout(binding = 1) uniform sampler2D normalT; layout(binding = 2) uniform sampler2D shapeT; layout(binding = 3) uniform sampler2D skyT; layout(binding = 4) uniform sampler2D lookT; layout(binding = 5) uniform sampler2D sunA; layout(binding = 6) uniform sampler2D sunB;
layout(binding = 7) uniform sampler2D skySH; layout(binding = 8) uniform sampler2D lowT;
#include "view.glsl"
#include "fog.glsl"
const float PI = 3.14159265;
vec3 hash(vec2 p) { vec3 q = fract(vec3(p.xyx)*vec3(.1031, .1030, .0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz)*q.zyx); }
vec3 low(float x) { return textureLod(lowT, (vec2(x, cam.z - 30.) - lowPart.xy)/lowPart.zw, 2.).rgb; }
vec3 horizon(float x) { vec3 c = low(x); return burst > .5 ? min(c, min(low(x - 260.), low(x + 260.))) : c; }      // the colour of the haze: the sky's just over the horizon, but not of a single rocket that rises there
void main() {
    ivec2 p = ivec2(qt_TexCoord0*vec2(textureSize(shapeT, 0))); vec4 sh = texelFetch(shapeT, p, 0); if (sh.r < .004) { fragColor = vec4(0.); return; }
    vec2 px = rect.xy + qt_TexCoord0*rect.zw; vec3 d = rayAt(px, cam), rn = hash(vec2(p)); float dist = 10.*exp2(sh.g*11.), kind = sh.b; vec2 go = normalize(d.xy); vec3 P = vec3(go*dist, cam.w + d.z/length(d.xy)*dist);
    vec3 n = normalize(texelFetch(normalT, p, 0).rgb*2. - 1. + (rn - .5)*.013); vec4 lk = texelFetch(lookT, p, 0); vec3 q = texture(skyT, qt_TexCoord0).rgb; float Y = q.r; vec2 lean = q.gb - .5;
    vec3 al = kind < .16 ? sand : kind < .5 ? stone*vec3(.92, .88, .86) : kind < .8 ? stone : casing; al *= .42 + 1.16*lk.r; al = mix(al, al*vec3(.52, .46, .42), wet*.8); if (kind < .16) al *= .93 + .14*rn.x*smoothstep(500., 30., dist);
    vec4 T = vec4(.282*Y, .3257*(n*Y + vec3(lean, 0.)*.7)); vec3 S0 = texelFetch(skySH, ivec2(0, 0), 0).rgb, amb = max(vec3(0.), T.x*S0 + T.y*texelFetch(skySH, ivec2(1, 0), 0).rgb + T.z*texelFetch(skySH, ivec2(2, 0), 0).rgb + T.w*texelFetch(skySH, ivec2(3, 0), 0).rgb);
    float ha = dot(texelFetch(sunA, p, 0).rgb, pick.xyz), hb = dot(texelFetch(sunB, p, 0).rgb, pickB.xyz); ha *= ha*90.; hb *= hb*90.; float nl = max(dot(n, sunDir), 0.), w = .8 + blur + .02*sunH + 5.*smoothstep(.30, .05, nl), m = mix(ha, hb, sunMix), lit = abs(ha - hb) < 9. ? smoothstep(m - w, m + w, sunH) : mix(smoothstep(ha - w, ha + w, sunH), smoothstep(hb - w, hb + w, sunH), sunMix);
    float up = max(sunDir.z, 0.); nl = pow(nl, .88);
    vec3 sun = al/PI*sunIll*nl*lit; float gleam = pow(max(dot(reflect(d, n), sunDir), 0.), 9.)*(kind > .8 ? .22 : .055); sun += sunIll*gleam*lit*smoothstep(0., .1, nl)*(1. - wet*.5);      // a sheen towards a low sun
    if (kind < .16 && dist < 90.) { vec3 g = hash(vec2(p) + 17.*floor(seed)); if (g.x > .997) sun += sunIll*lit*nl*pow(g.y, 5.)*.55*smoothstep(90., 15., dist)*(.25 + 3.*pow(max(dot(reflect(d, n), sunDir), 0.), 5.)); }                             // a grain here and there catches it
    float shut = 1. - Y; vec3 thrown = al*al*sunIll*(up + .05)*(.16 + shut*.95)*(.62 - .38*n.z)/PI*shade + al*al*S0*.282*shut*.8;                                                               // light from the sunlit sand round about: that is why a dune's shadow is warm
    vec3 c = al*amb + thrown;
    if (fire.w > 0.) { vec3 to = fire.xyz - P; float r2 = dot(to, to) + .5; c += al*fireCol*fire.w*max(dot(n, to/sqrt(r2)), 0.)/r2; }
    if (flood.a > 0. && dist > 420. && kind != .33) { float up_ = max(P.z - fireAt2.x, 0.), spot = .72 + .28*sin((P.y + P.x*.3)*.115)*exp(-up_/22.); c += al*flood.rgb*flood.a*(kind > .5 ? .07 + .48*exp(-up_/60.) + 1.05*exp(-up_/15.) : .42*exp(-pow((dist - 1000.)/330., 2.)))*spot*clamp(.80 - .55*n.x - .25*n.y, .06, 1.3); }                                // lamps on the ground, on the side towards us
    if (flood.a > 0. && kind < .8 && dist < 800.) c += al*flood.rgb*flood.a*.045*(.25 + .75*max(dot(n, vec3(sin(cam.y)*.94, cos(cam.y)*.94, .34)), 0.))*smoothstep(3., 700., dist);      // and what the lit stone throws back over the plain
    c += al*starAmb*(Y*(.55 + .45*n.z) + 1.1*pow(max(dot(n, normalize(vec3(sin(cam.y), cos(cam.y), .55))), 0.), 2.)*Y);                       // starlight: from all of the sky, most from the Milky Way ahead
    if (town.a > 0. && kind > .16 && kind < .5) { vec3 g = hash(floor(vec2(p)/vec2(3., 2.))); if (g.x < town.a) c += mix(vec3(1., .62, .28), vec3(.85, .93, 1.), step(.8, g.y))*town.rgb*(.3 + 2.4*pow(g.z, 6.)); }                // a town far away: its lamps
    vec3 tot = c + sun*shade; float share = dot(sun*shade, vec3(.3, .6, .1))/max(dot(tot, vec3(.3, .6, .1)), 1e-6);
    vec3 be = vec3(5.8e-6, 13.6e-6, 33.1e-6)*.8 + mix(vec3(.90, 1., 1.14), vec3(1.), foggy)*max(2e-6, 3.912/vis - 13.6e-6 + dust), tr = exp(-be*dist*dist/(dist + hazeFrom)); vec3 hz = mix(horizon(px.x), fogAt(px.x, abs(d.z)), foggy);
    tot = tot*tr + hz*(1. - tr); share *= dot(tr, vec3(.3333)); fragColor = vec4(tot*sh.r, share*sh.r);
}
