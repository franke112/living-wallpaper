#version 440
// The bridge's traffic, into the picture on the water: kind 0 a train on the lower deck (a thin body, lit windows in the dark), kind 1 the lights of cars on the motorway above.
// The deck is a line of eight points: x in the frame, y of the deck, metres along it, metres from the camera.
layout(location=0) in vec2 qt_TexCoord0;
layout(location=0) out vec4 fragColor;
layout(std140, binding=0) uniform buf {
    mat4 qt_Matrix; float qt_Opacity; float kind; float vis; float foggy; float horizonY; float dark; float lamp; float focal; float density; float spacing; float exposure;
    vec4 box; vec4 xa; vec4 xb; vec4 ya; vec4 yb; vec4 sa; vec4 sb; vec4 da; vec4 db; vec4 lowPart; vec4 rFar; vec2 train; vec2 seen; vec2 gone; vec3 fogCol; vec3 tint;
};      // train: metres of its two ends.  seen: the x between which the deck is in sight.  gone: metres the cars of each direction have driven (mod spacing*256)
layout(binding=1) uniform sampler2D skyLow; layout(binding=2) uniform sampler2D farS;
#include "life.glsl"
float hash(float n) { return fract(sin(n*12.9898)*43758.5453); }
void main() {
    vec2 px = box.xy + qt_TexCoord0*box.zw;
    float X[8] = float[](xa.x, xa.y, xa.z, xa.w, xb.x, xb.y, xb.z, xb.w);
    int i = 0; for (int k = 1; k < 7; k++) if (px.x > X[k]) i = k;
    float t = clamp((px.x - X[i])/max(1., X[i + 1] - X[i]), 0., 1.);
    float Y[8] = float[](ya.x, ya.y, ya.z, ya.w, yb.x, yb.y, yb.z, yb.w), S[8] = float[](sa.x, sa.y, sa.z, sa.w, sb.x, sb.y, sb.z, sb.w), D[8] = float[](da.x, da.y, da.z, da.w, db.x, db.y, db.z, db.w);
    float y = mix(Y[i], Y[i + 1], t), s = mix(S[i], S[i + 1], t), d = mix(D[i], D[i + 1], t), ppm = (X[i + 1] - X[i])/max(1., S[i + 1] - S[i]);      // px per metre along the deck
    float inSight = smoothstep(seen.x, seen.x + 30., px.x)*smoothstep(seen.y + 1., seen.y - 30., px.x);
    if (kind < .5) {
        float h = max(1.4, 3.8*focal/d), over = y - px.y;                            // over: px above the rail
        float a = clamp(min(s - train.x, train.y - s)*ppm + .5, 0., 1.)*clamp(over + .5, 0., 1.)*clamp(h - over + .5, 0., 1.)*inSight*.9;
        a *= behind(farS, rFar, px, d);
        if (a <= .001) discard;
        float band = step(.3, over/h)*step(over/h, .8);                              // the row of windows
        float lit = dark*band*(.6 + .4*step(.25, fract((s - train.x)/3.3)))*step(.12, fract((s - train.x)/26.3));
        vec3 c = tint*(1. - .25*band) + vec3(1., .82, .55)*lit*lamp;
        fragColor = vec4(haze(c*a, a, px.x, d), a)*qt_Opacity;
        return;
    }
    // cars: each direction is a row of places, some of them taken
    vec3 c = vec3(0.);
    for (int w = 0; w < 2; w++) {
        float way = w == 0 ? 1. : -1., u = s - way*(w == 0 ? gone.x : gone.y), cell = floor(u/spacing), id = mod(cell, 256.) + float(w)*300.;
        if (hash(id) >= density) continue;
        float at = (cell + .15 + .7*hash(id + 1000.))*spacing, ex = (u - at)*ppm, ey = px.y - (y - 1.3 - float(w)*.5);
        float shape = exp(-(ex*ex + ey*ey)*.9);
        float cd = w == 0 ? 160. : 22.;                                               // towards us the head lights, away from us the rear ones
        float v = cd/(d*d)*focal*focal/5.*exposure*exp(-3.912/vis*d*.6); v = v/(1. + v/2.);
        c += (w == 0 ? vec3(1., .86, .62) : vec3(1., .16, .08))*v*shape;
    }
    c *= inSight*dark*behind(farS, rFar, px, d);
    if (dot(c, c) < 1e-7) discard;
    fragColor = vec4(c, 0.)*qt_Opacity;
}
