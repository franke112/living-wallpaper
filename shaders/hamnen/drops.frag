#version 440
// A drop on the glass is a small wide lens: it shows what is behind it upside down. The eye looks at the sea far behind it, so the drop is a soft round smear, a little darker at the top and
// brighter at the bottom. A drop of 3 mm on a window 0.7 m away is 20 pixels, and the blur of a 3 mm pupil as wide again: hence the radii in settings/motion.js.
layout(location=0) in vec2 qt_TexCoord0;
layout(location=0) out vec4 fragColor;
layout(std140, binding=0) uniform buf {
    mat4 qt_Matrix; float qt_Opacity; float n; float wet; float seed; vec2 area; vec2 radii; vec4 place;
    vec4 run0; vec4 run1; vec4 run2; vec4 run3; vec4 tail0; vec4 tail1; vec4 tail2; vec4 tail3;
};
layout(binding=1) uniform sampler2D behind;
void main() {
    vec2 centre = floor(qt_TexCoord0*.25), l = qt_TexCoord0 - 4.*centre - 1., p = l*2. - 1.;
    float px = place.x; vec2 uv = (centre*px + place.yz)/area, one = vec2(px)/area;      // one frame pixel, as a share of the item
    bool trail = mod(centre.x, 2.) > .5;
    if (trail) {                                                            // the wet track of a running drop: thin, bends the picture a little sideways
        float a = max(0., 1. - p.x*p.x)*smoothstep(0., .5, l.y)*.20;
        vec2 s = vec2(uv.x - p.x*14.*one.x, uv.y + (l.y - .5)*.02);
        fragColor = vec4(textureLod(behind, s, .5).rgb*1.04, 1.)*a*qt_Opacity; return;
    }
    float d = length(p*vec2(1., 1. + .12*p.y));                              // a little fuller below
    float a = smoothstep(1., 0., d)*.60; if (a <= 0.) discard;                 // no edge at all: the glass is far too near to be sharp
    // the lens takes in much of the view and turns it over: from the sea and the town at its top to the sky at its bottom, wherever the drop sits
    vec2 s = clamp(vec2(uv.x - p.x*.05, mix(uv.y, place.w, .8) - p.y*.16), 0., 1.);
    vec3 far = vec3(0.);                                                    // five heights averaged: the turned horizon must not be a ruled line across the drop
    for (int i = -2; i <= 2; i++) far += textureLod(behind, vec2(s.x, s.y + .06*float(i)), 3.5).rgb;
    vec3 bg = textureLod(behind, uv, 3.).rgb; far /= 5.;
    vec3 c = mix(bg, far, far.g < bg.g ? .32 : .6);                            // a dark drop on a bright sky reads as dust on the screen: half as strong
    c *= 1. + .07*smoothstep(-.4, .8, p.y);                                    // the light it gathers lies low in it
    fragColor = vec4(c, 1.)*a*qt_Opacity;
}
