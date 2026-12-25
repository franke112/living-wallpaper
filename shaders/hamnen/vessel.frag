#version 440
// One ship in the picture on the water (linear light, premultiplied): kind 0 the ship and its mirror image, 1 the wake, 2 a navigation light.
// px = pixels of the 3840x2160 frame. The ship is hidden where the bridge or the far shore is nearer than it, and sinks behind the horizon.
layout(location=0) in vec2 qt_TexCoord0;
layout(location=0) out vec4 fragColor;
layout(std140, binding=0) uniform buf {
    mat4 qt_Matrix; float qt_Opacity; float kind; float dist; float mixAB; float thin; float time; float ripple; float fade; float windows; float lamps; float foggy;
    vec4 box; vec2 foot; float horizonY; float windowLight; float deckLight; float vis; float reflection; vec4 mapA; vec4 mapB; vec4 rBridge; vec4 rFar; vec4 lowPart; vec4 line;
    vec3 sun; vec3 moon; vec3 sunIll; vec3 moonIll; vec3 skyAmb; vec3 fogCol; vec3 tint;
};      // box: the quad in frame px.  foot: midships on the waterline.  map: sprite uv of the foot, and uv per frame px (x negative = mirrored).  line: the wake from, to
layout(binding=1) uniform sampler2D albA; layout(binding=2) uniform sampler2D nrmA; layout(binding=3) uniform sampler2D shpA; layout(binding=4) uniform sampler2D lifA;
layout(binding=5) uniform sampler2D albB; layout(binding=6) uniform sampler2D nrmB; layout(binding=7) uniform sampler2D shpB; layout(binding=8) uniform sampler2D lifB;
layout(binding=9) uniform sampler2D skyLow; layout(binding=10) uniform sampler2D bridgeS; layout(binding=11) uniform sampler2D farS;

vec3 linear(vec3 c) { return mix(c/12.92, pow((c + .055)/1.055, vec3(2.4)), step(vec3(.04045), c)); }
// one aspect: premultiplied light of the ship at p (frame px from the foot)
vec4 look(sampler2D alb, sampler2D nrm, sampler2D shp, sampler2D lif, vec4 m, vec2 p) {
    vec2 uv = m.xy + p*m.zw, dx = dFdx(qt_TexCoord0*box.zw)*m.zw, dy = dFdy(qt_TexCoord0*box.zw)*m.zw;
    vec4 s = textureGrad(shp, uv, dx, dy);
    float a = s.r*step(0., uv.x)*step(uv.x, 1.)*step(0., uv.y)*step(uv.y, 1.);
    if (a < .003) return vec4(0.);
    vec3 al = linear(textureGrad(alb, uv, dx, dy).rgb), n = textureGrad(nrm, uv, dx, dy).rgb*2. - 1., l = textureGrad(lif, uv, dx, dy).rgb;
    n = normalize(n*vec3(sign(m.z), 1., 1.));
    vec3 sn = vec3(sun.x, sun.y, sun.z), mn = moon;
    vec3 c = al*.3183099*(sunIll*(max(dot(n, sn), 0.) + thin*max(-dot(n, sn), 0.)) + moonIll*max(dot(n, mn), 0.)) + al*skyAmb*s.g;
    // lit windows and the deck's own lamps, kept from burning out
    vec3 own = windows*l.r*step(l.g, .45)*windowLight*mix(vec3(1., .72, .42), vec3(.92, .95, 1.), step(.33, l.g))*(.6 + .8*fract(l.g*7.3)) + lamps*l.b*l.b*deckLight*al*vec3(1., .86, .66)*4.;
    c += own/(1. + .45*max(max(own.r, own.g), own.b));
    return vec4(c*a, a);
}
vec4 ship(vec2 p) {
    vec4 a = look(albA, nrmA, shpA, lifA, mapA, p);
    if (mixAB > .002) a = mix(a, look(albB, nrmB, shpB, lifB, mapB, p), mixAB);
    return a;
}
#include "life.glsl"
void main() {
    vec2 px = box.xy + qt_TexCoord0*box.zw, p = px - foot;
    float open_ = behind(bridgeS, rBridge, px, dist)*behind(farS, rFar, px, dist)*fade*smoothstep(.8, -.8, px.y - horizonY);
    if (open_ <= .001) discard;
    vec4 o;
    if (kind < .5) {
        if (p.y < .5) o = ship(p);
        else o = vec4(0.);
        if (p.y > -.5) {                                                     // the mirror image: drawn out downwards and broken by the ripples
            float r = sin(p.y*1.9 + time*2.30034) + .6*sin(p.y*.73 - time*1.39975 + px.x*.05) + .5*sin(p.y*3.7 + time*3.09970 + px.x*.13);
            vec2 q = vec2(p.x + r*ripple, -p.y/1.45 - .5);
            vec4 m = ship(q)*reflection*(.75 + .25*sin(p.y*2.6 - time*1.89892 + px.x*.02))*(1. - smoothstep(.5, 1., p.y/max(1., box.y + box.w - foot.y)));
            o = o + m*(1. - o.a);
        }
        o.rgb = haze(o.rgb, o.a, px.x, dist);
    } else if (kind < 1.5) {                                                 // the wake: a paler line that fades over some ship lengths
        vec2 d = line.zw - line.xy; float l2 = max(dot(d, d), 1.), t = clamp(dot(px - line.xy, d)/l2, 0., 1.);
        vec2 e = px - line.xy - d*t;
        float half_ = .7 + 1.1*t, n = .72 + .28*sin(t*length(d)*.21 + time*0.70162)*sin(t*length(d)*.057 - time*0.40143);
        float a = smoothstep(half_ + .7, half_ - .7, length(e*vec2(.6, 1.)))*(1. - t)*(1. - t)*n*reflection;
        o = vec4(haze(tint, 1., px.x, dist)*a, a);
    } else {                                                                 // a light: a point, and a broken streak of it on the water
        float r2 = dot(p, p);
        float point_ = exp(-r2*.55) + .05*exp(-r2*.05);
        float below = p.y - line.x;                                          // line.x = px down to the waterline
        float streak = below > -1. ? exp(-p.x*p.x*.35)*exp(-max(below, 0.)*.11)*smoothstep(-1., 1., below)*max(0., .5 + .5*sin(below*1.7 + time*2.60054 + foot.x))*.45 : 0.;
        o = vec4(tint*(point_ + streak), 0.);
    }
    fragColor = o*open_*qt_Opacity;
}
