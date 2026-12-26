#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// A city as it was photographed (tools/city/photo.py): the two photographs nearest this hour, melted together. They are left as they are; only the weather's haze, the windows that go out late and the greyness of an overcast day are laid on them. Out: light as the screen shows it, times coverage; a: how light it is by day, for the lightning.
layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix; float qt_Opacity; float odd; float burst; float foggy; vec4 rect; vec4 cam; vec4 lowPart; vec4 curve; vec4 colour; vec3 balance; float vis; vec3 fogCol; float fogUp; vec3 grade; float grey; float seen; float mist; float windows; float wet; float bounce; float late; float side; float early; float first; float signs; vec3 dusk; float lit; float evening;
};      // odd: how much of the photograph with an odd number. seen: how far one saw when they were taken (m). windows: share of the windows that are lit (win.png: r a number for each, g how surely it is a lamp, b the red lamps on the roofs, which place.frag draws). bounce: the city's own light in the haze. side: how much of photograph 0 or 1 (first: 0 or 1) is hour-side.jpg instead: no sun on the houses (clouds, a morning). signs: 0 puts out what otherwise burns all night. early: how much is seen of a photograph 0 with an outline of its own (shape.b)
layout(binding = 1) uniform sampler2D evenT; layout(binding = 2) uniform sampler2D oddT; layout(binding = 3) uniform sampler2D dayT; layout(binding = 4) uniform sampler2D shapeT; layout(binding = 5) uniform sampler2D winT; layout(binding = 6) uniform sampler2D lowT; layout(binding = 7) uniform sampler2D sideT; layout(binding = 8) uniform sampler2D unlitT;
#include "view.glsl"
#include "film.glsl"
#include "fog.glsl"
vec3 lin(vec3 c) { return mix(c/12.92, pow((c + .055)/1.055, vec3(2.4)), step(.04045, c)); }
vec3 low(float x) { return textureLod(lowT, (vec2(x, cam.z - 30.) - lowPart.xy)/lowPart.zw, 2.).rgb; }
vec3 horizon(float x) { vec3 c = low(x); return burst > .5 ? min(c, min(low(x - 260.), low(x + 260.))) : c; }
void main() {
    ivec2 p = ivec2(qt_TexCoord0*vec2(textureSize(shapeT, 0))); vec3 sh = texelFetch(shapeT, p, 0).rgb; sh.r = mix(sh.r, sh.b, early); if (sh.r < .004) { fragColor = vec4(0.); return; }
    vec3 c = vec3(0.); vec3 other = side > .001 ? lin(texelFetch(sideT, p, 0).rgb) : vec3(0.); if (odd < .999) c += mix(lin(texelFetch(evenT, p, 0).rgb), other, first < .5 ? side : 0.)*(1. - odd); if (odd > .001) c += mix(lin(texelFetch(oddT, p, 0).rgb), other*(evening > 0. ? evening : 1.), first > .5 || evening > 0. ? side : 0.)*odd;          // evening: the photograph of the sunset has no sun either under clouds, it is the grey day and this much darker
   
    vec3 day = lin(texture(dayT, qt_TexCoord0).rgb), w = texelFetch(winT, p, 0).rgb; c *= 1. - .8*w.b*late; float id = w.r*255.; if (id > .5) { float off = id < 254.5 ? 1. - smoothstep(-.01, .01, windows*1.02 - id/251.) : 1. - signs; off *= 1. - smoothstep(.65, .71, sh.g); if (off > .001) { vec3 r = texture(unlitT, qt_TexCoord0).rgb; c = mix(c, min(c, r*r*clamp(1. + dot(day, vec3(.2126, .7152, .0722)), 1., 1.3) + max(day, vec3(.10))*dusk), off*lit*w.g); } }      // a window that is out has the light of the wall round it, and beyond 2 km none goes out: there a number is a whole block
    float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(c, l*vec3(.93, 1., 1.08), grey)*grade; c *= 1. - .16*wet;
    vec2 px = rect.xy + qt_TexCoord0*rect.zw; vec3 d = rayAt(px, cam); float dist = 10.*exp2(sh.g*11.), more = max(3.912/vis - 3.912/seen, 0.);
    if (more > 1e-7) { vec3 tr = exp(-more*dist*mix(vec3(.92, 1., 1.10), vec3(1.), foggy)*(1. - .80*late)*(1. - .45*foggy)); tr = max(tr, vec3(mix(mix(.94, .50, smoothstep(300., 6000., dist)), .58*foggy, late))); vec3 hz = lin(calm(srgb(film(mix(horizon(px.x), fogAt(px.x, abs(d.z)), foggy)*balance, curve)), colour)); float lamp = late*smoothstep(.06, .45, dot(c, vec3(.2126, .7152, .0722))); c = c*mix(tr, pow(tr, vec3(.45)), lamp) + hz*(1. - tr); }      // fog is a veil over what is far, the town is always seen through it; after dark a lamp is seen through rain and fog long after its wall is gone
    fragColor = vec4(c, dot(day, vec3(.2126, .7152, .0722)))*sh.r;
}
