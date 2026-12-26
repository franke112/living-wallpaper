#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// The stones along the water, read out of the photograph once: r: 0 deep between two stones .. 1 on top of one. Water runs in between them first (surge.frag). g: how much of the lamps' light falls there (the root of a quarter of it, in the bake's own measure)
layout(std140, binding = 0) uniform buf { mat4 qt_Matrix; float qt_Opacity; vec4 box; vec4 rTown; };
layout(binding = 1) uniform sampler2D albedoT;
layout(binding = 2) uniform sampler2D lampT;
float lum(vec2 px) { return dot(textureLod(albedoT, (px - rTown.xy)/rTown.zw, 0.).rgb, vec3(.3, .6, .1)); }
void main() {
    vec2 px = box.xy + qt_TexCoord0*box.zw; float m = 0., w = 0., la = 0., c = .4*lum(px) + .15*(lum(px + vec2(1., 0.)) + lum(px - vec2(1., 0.)) + lum(px + vec2(0., 1.)) + lum(px - vec2(0., 1.)));
    for (int y = -3; y <= 3; y++) for (int x = -3; x <= 3; x++) { float g = exp(-.12*float(x*x + y*y)); vec2 q = px + vec2(x, y)*vec2(4., 3.); vec3 l = textureLod(lampT, (q - rTown.xy)/rTown.zw, 0.).rgb; m += g*lum(q); la += g*dot(l*l, vec3(.3, .6, .1)); w += g; }
    fragColor = vec4(smoothstep(.45, 1.5, (c + .02)/(m/w + .02)), sqrt(clamp(.25*la/w/max(pow(m/w, 2.2), .03), 0., 1.)), 0., 1.);
}
