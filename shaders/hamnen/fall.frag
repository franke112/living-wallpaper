#version 440
// A raindrop's streak (kind 0) or a flake (kind 1), over the finished picture: the light it sends goes through the same film curve as the picture.
layout(location=0) in vec2 qt_TexCoord0;
layout(location=0) out vec4 fragColor;
layout(std140, binding=0) uniform buf {
    mat4 qt_Matrix; float qt_Opacity; float n; float share; float seed; float kind; float time; float horizon; float skyShare;
    vec2 off; vec2 dir; vec4 size; vec4 place; vec4 wave; vec3 tint; vec3 balance; vec4 curve; vec4 colour; vec3 flash;
};
#include "film.glsl"
void main() {
    float k = floor(qt_TexCoord0.x*.25), x = qt_TexCoord0.x - 4.*k - 1., y = qt_TexCoord0.y, a = size.z*k/255.;
    if (kind < .5) a *= max(0., 1. - (2.*x - 1.)*(2.*x - 1.))*smoothstep(0., .6, y)*smoothstep(1., .82, y);
    else if (kind > 1.5) { float w = abs(x*2. - 1.), rim = 1. - y; a *= smoothstep(1., .6, w)*(smoothstep(.55, .0, abs(rim - w*.9))*.9 + .35*smoothstep(1., .2, length(vec2(w, rim)))); }
    else { vec2 q = vec2(x, y)*2. - 1.; a *= smoothstep(1., .25, length(q)); }
    fragColor = vec4(calm(srgb(film((tint + flash)*balance, curve)), colour), 1.)*a*qt_Opacity;
}
