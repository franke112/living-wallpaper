#version 440
// Somebody on the walk along the water, about 14 pixels tall: legs, arms, coat, head; a runner, a bicycle, an umbrella, a dog. Worked out in metres, so it stays sharp at any size.
layout(location=0) in vec2 qt_TexCoord0;
layout(location=0) out vec4 fragColor;
layout(std140, binding=0) uniform buf {
    mat4 qt_Matrix; float qt_Opacity; float phase; float go; float kind; vec2 size; float m; float scale; vec4 body; vec3 coat; vec3 legs; vec3 sky; vec3 sun; vec3 lamp; vec3 balance; vec4 curve; vec4 colour; vec4 rTown; vec4 box4; vec2 far;
};
layout(binding=1) uniform sampler2D townS;      // size: the quad in m, the feet at 0 in its middle.  m: pixels per metre.  scale: how tall against 1.75 m.  body: hat, width, umbrella, dog.  go: 1 walks, 0 stands
#include "film.glsl"
float line(vec2 p, vec2 a, vec2 b, float r0, float r1) { vec2 d = b - a; float h = clamp(dot(p - a, d)/max(dot(d, d), 1e-6), 0., 1.); return length(p - a - d*h) - mix(r0, r1, h); }
void put(inout vec4 c, vec3 col, float d) { float a = clamp(.5 - d*m, 0., 1.); c = vec4(mix(c.rgb, col, a), a + c.a*(1. - a)); }
vec4 leg(float ph, vec2 hip, float swing, float bend) { float t = sin(ph)*swing, b = max(0., cos(ph))*bend + .08*go; vec2 knee = hip + .45*vec2(sin(t), -cos(t)), foot = knee + .45*vec2(sin(t - b), -cos(t - b)); return vec4(knee, foot); }
void main() {
    { vec2 u = vec2(far.y < 0. ? 1. - qt_TexCoord0.x : qt_TexCoord0.x, qt_TexCoord0.y), q = (box4.xy + u*box4.zw - rTown.xy)/rTown.zw; if (all(greaterThan(q, vec2(0.))) && all(lessThan(q, vec2(1.)))) { vec2 s = textureLod(townS, q, 0.).rg; if (s.r > .5 && 100.*exp2(s.g*8.) < far.x*.93) discard; } }      // behind the hill and the bushes
    vec2 q = vec2((qt_TexCoord0.x - .5)*size.x, (1. - qt_TexCoord0.y)*size.y - .25), p = q/scale; vec4 c = vec4(0.); float run = kind > .5 && kind < 1.5 ? 1. : 0., w = body.y;
    vec3 skin = vec3(.34, .22, .16), shoe = vec3(.03);
    if (kind > 1.5) {                                                                    // on a bicycle
        for (int i = 0; i < 2; i++) { vec2 o = vec2(i == 0 ? -.52 : .52, .34); float r = length(p - o); put(c, vec3(.03), abs(r - .32) - .022); }
        put(c, vec3(.05), line(p, vec2(-.52, .34), vec2(-.12, .80), .02, .02)); put(c, vec3(.05), line(p, vec2(-.12, .80), vec2(.42, .78), .02, .02)); put(c, vec3(.05), line(p, vec2(.42, .95), vec2(.52, .34), .02, .02)); put(c, vec3(.05), line(p, vec2(-.05, .34), vec2(.42, .78), .02, .02));
        vec2 hip = vec2(-.18, .98); for (int i = 0; i < 2; i++) { float a = phase + 3.1416*float(i); vec2 foot = vec2(-.03, .34) + .17*vec2(sin(a), cos(a)), mid = (hip + foot)*.5 + vec2(.21, .07); put(c, legs*(i == 0 ? .7 : 1.), line(p, hip, mid, .085, .065)); put(c, legs*(i == 0 ? .7 : 1.), line(p, mid, foot, .06, .05)); }
        put(c, coat, line(p, hip, vec2(.12, 1.42), .15*w, .16*w)); put(c, coat*.8, line(p, vec2(.12, 1.40), vec2(.40, 1.02), .055, .05)); put(c, body.x > .5 ? coat*.5 + .02 : skin, length(p - vec2(.22, 1.62)) - .115);
    } else {
        float lean = .03*go + .13*run, bob = .025*go*abs(cos(phase)); vec2 hip = vec2(0., .88 + bob - .02*go), neck = vec2(lean + .02, 1.40 + bob); float swing = mix(.44, .75, run)*go, bend = mix(.55, 1.5, run)*go;
        vec4 l1 = leg(phase, hip, swing, bend), l2 = leg(phase + 3.1416, hip, swing, bend); float arm = mix(.42, .7, run)*go, elbow = mix(.25, 1.5, run);
        for (int i = 0; i < 2; i++) { vec4 l = i == 0 ? l2 : l1; vec3 col = legs*(i == 0 ? .7 : 1.); put(c, col, line(p, hip, l.xy, .095, .07)); put(c, col, line(p, l.xy, l.zw, .068, .05)); put(c, shoe, line(p, l.zw + vec2(-.03, -.02), l.zw + vec2(.13, -.03), .045, .04)); if (i == 0) { float t = sin(phase)*arm; vec2 e = neck + vec2(-.02, -.06) + .29*vec2(sin(t), -cos(t)); put(c, coat*.65, line(p, neck - vec2(.02, .06), e, .062, .055)); } }
        put(c, coat, line(p, hip + vec2(0., .02), neck - vec2(0., .10), .155*w, .165*w));
        { float t = -sin(phase)*arm; vec2 s = neck - vec2(.02, .07), e = s + .29*vec2(sin(t), -cos(t)), h = e + .27*vec2(sin(t + elbow), -cos(t + elbow)); if (body.z > .5) { e = s + vec2(.14, -.18); h = s + vec2(.22, .05); } put(c, coat*.82, line(p, s, e, .065, .055)); put(c, coat*.82, line(p, e, h, .052, .045)); }
        put(c, body.x > .5 ? mix(coat, vec3(.05), .6) : vec3(.05, .035, .025), length(p - neck - vec2(.02, .235)) - .118); put(c, skin, length(p - neck - vec2(.075, .205)) - .068);
        if (body.z > .5) { vec2 u = p - neck - vec2(.20, .42); put(c, vec3(.05), line(p, neck + vec2(.20, -.02), neck + vec2(.20, .62), .012, .012)); float d = max(length(u*vec2(1., 1.55)) - .56, -u.y); put(c, coat.bgr*.6 + .015, d); }
    }
    if (body.w > .5) { vec2 g = q - vec2(1.15, 0.); float s = sin(phase*1.7)*.10*go; put(c, vec3(.06, .045, .03), line(g, vec2(-.24, .40), vec2(.20, .42), .10, .11)); put(c, vec3(.06, .045, .03), line(g, vec2(.26, .52), vec2(.40, .50), .085, .05)); for (int i = 0; i < 4; i++) { float x = i < 2 ? -.24 : .20, d = (i & 1) == 0 ? s : -s; put(c, vec3(.05, .038, .026), line(g, vec2(x, .34), vec2(x + d, .03), .035, .028)); } put(c, vec3(.06, .045, .03), line(g, vec2(-.32, .46), vec2(-.46, .62), .022, .015)); }
    if (c.a <= .004) discard;
    float up = clamp(q.y/1.8, 0., 1.);
    vec3 l = c.rgb*(sky*(.42 + .40*up) + sun*(.55 + .45*smoothstep(-.12, .12, q.x)) + lamp*(.45 + .55*up)), o = calm(srgb(film(l*balance, curve)), colour);
    fragColor = vec4(o*c.a, c.a)*qt_Opacity;
}
