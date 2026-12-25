// What the things on the water share (vessel, rotor, train): the air between, and who stands in front.
// Needs: float vis, foggy, horizonY; vec4 lowPart; vec3 fogCol; sampler2D skyLow.
// the air between: how much is left of the light c (premultiplied by a) at dist m, and the colour the rest has become
vec3 haze(vec3 c, float a, float x, float dist) {
    vec3 be = vec3(5.8e-6, 13.6e-6, 33.1e-6)*.8 + mix(vec3(.84, 1., 1.24), vec3(1.), foggy)*max(2e-6, 3.912/vis - 13.6e-6), tr = exp(-be*dist);
    vec3 hz = mix(textureLod(skyLow, (vec2(x, horizonY - 40.) - lowPart.xy)/lowPart.zw, 2.).rgb, fogCol, foggy);
    return c*tr + hz*(1. - tr)*a;
}
// 0 where something of a baked layer (its shape picture, its rectangle) stands in front of dist
float behind(sampler2D shape, vec4 r, vec2 px, float dist) {
    vec2 uv = (px - r.xy)/r.zw;
    if (any(lessThan(uv, vec2(0.))) || any(greaterThan(uv, vec2(1.)))) return 1.;
    vec2 s = textureLod(shape, uv, 0.).rg;
    return 1. - s.r*step(100.*exp2(s.g*8.), dist - 60.);
}
