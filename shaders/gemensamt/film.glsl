// The last thing that happens to light before the screen: exposure is already in it (1.0 is about white). Film curve, a little less colour in the brightest parts, sRGB, dither.
// curve: x toe, y where the shoulder begins, z the light that becomes white, w saturation
vec3 film(vec3 c, vec4 curve) {
    float l = dot(c, vec3(.2126, .7152, .0722)); c = max(mix(vec3(l), c, curve.w), 0.);
    vec4 x = vec4(c, max(c.r, max(c.g, c.b))); x = mix(x*x/(x + curve.x), x*(x.a/(x.a + curve.x)), .6);                             // toe: the deepest shadows a little deeper, never a hard black
    float s = curve.y, w = curve.z; vec4 t = max(x - s, 0.)/(1. - s); float m = (w - s)/(1. - s);
    vec4 y = mix(x, s + (1. - s)*t*(1. + t/(m*m))/(1. + t), step(s, x));                          // straight up to s, then rolls off to 1 at w
    vec3 r = mix(y.rgb, x.rgb*(y.a/max(x.a, 1e-5)), .6);                                          // mostly with the hue kept: a red sky does not turn yellow where it is bright
    float b = smoothstep(.75, 3.5, l); float u = smoothstep(2.5, 7., x.a);
    return mix(r, vec3(mix(dot(r, vec3(.2126, .7152, .0722)), y.a, u)), .35*b + .35*u);          // the sun itself burns out to white
}
// No strong colours on large things: colour strength (max-min)/max above a knee is pressed into the room above it, warm hues harder than cool ones. After srgb(). lim: warm knee, warm room, cool knee, cool room
vec3 calm(vec3 c, vec4 lim) {
    float a = max(c.r, max(c.g, c.b)), b = min(c.r, min(c.g, c.b)), s = (a - b)/max(a, 1e-4), w = smoothstep(-.05, .15, (c.r - b)/max(a, 1e-4) - .12*step(c.r, c.b)), k = mix(lim.z, lim.x, w), m = mix(lim.w, lim.y, w), pink = w*clamp((c.b - c.g)/max(a - b, 1e-4)*2.5, 0., 1.); k *= 1. - .5*pink; m *= 1. - .5*pink;
    if (s <= k) return c; float f = (k + m*(1. - exp(-(s - k)/m)))/s; vec3 o = a - (a - c)*f;
    if (c.r >= c.g && c.g >= c.b) { float q = (a - c.g)/max(a - b, 1e-4); o.g = a - (a - b)*f*mix(q, min(q, .52), clamp(2.2*(1. - f), 0., 1.)*smoothstep(1., .72, q)); }       // a pale orange, not a salmon pink
    return o;
}
vec3 srgb(vec3 c) { c = clamp(c, 0., 1.); return mix(12.92*c, 1.055*pow(max(c, vec3(1e-6)), vec3(1./2.4)) - .055, step(.0031308, c)); }
float dhash(vec2 p, float s) { vec3 q = fract(vec3(p.xyx)*.1031 + s*vec3(.137, .311, .713)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y)*q.z); }
vec3 dither(vec2 px, float s) {                                                                   // triangular, one step of 8 bits, a pattern of its own for each colour
    return (vec3(dhash(px, s) + dhash(px + 71.3, s), dhash(px + 13.7, s) + dhash(px + 113.1, s), dhash(px + 37.9, s) + dhash(px + 171.7, s)) - 1.)/255.;
}
