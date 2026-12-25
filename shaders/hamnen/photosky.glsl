// The clouds: photographs of real skies (tools/skies), taken apart into coverage and lightness, lit here by our own sun, moon and haze, and moved by the wind (Clouds.qml).
// A photograph: r = coverage, g = lightness (0 the darkest underside, 1 full sun), b = coverage, very soft: what a change goes by. A deck (complete cover): r = 1, g = lightness round .5, b = lightness, very soft.
// Uniforms: cam, skyPart; slotA, slotB = (azimuth of its middle, shear, 1/zoom with the sign of its mirroring, share of holes in a deck); slotK = (how much of A, of B, 1 if A is a deck, B); live = (age, bend in radians, forms per radian, 1 if A lies on top)
// Samplers: clearT (clearpic.frag: above the clear sky, below the colour of a cloud in full sun and in shade), cloudA, cloudB, cnoise
vec3 clearAt(vec2 q) { return texture(clearT, vec2(q.x, clamp(q.y, .002, .997)*.5)).rgb; }
vec4 noiseAt(vec3 p) {      // the same noise as n3() in clouds.glsl
    float z = fract(p.z)*64. - .5, i = floor(z); vec2 l = fract(p.xy)*128. + 1.; float a = mod(i + 64., 64.), b = mod(i + 65., 64.);
    return mix(textureLod(cnoise, (vec2(mod(a, 8.), floor(a/8.))*130. + l)/1040., 0.), textureLod(cnoise, (vec2(mod(b, 8.), floor(b/8.))*130. + l)/1040., 0.), z - i);
}
vec3 crispAt(sampler2D t, vec2 uv) {      // Catmull-Rom in five looks: sharper than the card's own filter, and still when the picture glides by parts of a pixel
    vec2 s = vec2(textureSize(t, 0)), p = uv*s, c = floor(p - .5) + .5, f = p - c, w0 = f*(-.5 + f*(1. - .5*f)), w1 = 1. + f*f*(-2.5 + 1.5*f), w2 = f*(.5 + f*(2. - 1.5*f)), w3 = f*f*(-.5 + .5*f), w = w1 + w2, m = (c + w2/w)/s, a = (c - 1.)/s, b = (c + 2.)/s;
    vec4 k = vec4(textureLod(t, m, 0.).rgb, 1.)*w.x*w.y + vec4(textureLod(t, vec2(m.x, a.y), 0.).rgb, 1.)*w.x*w0.y + vec4(textureLod(t, vec2(m.x, b.y), 0.).rgb, 1.)*w.x*w3.y + vec4(textureLod(t, vec2(a.x, m.y), 0.).rgb, 1.)*w0.x*w.y + vec4(textureLod(t, vec2(b.x, m.y), 0.).rgb, 1.)*w3.x*w.y;
    return clamp(k.rgb/k.a, 0., 1.);
}
vec4 photoAt(sampler2D t, vec4 slot, float much, float deck, vec2 at, vec4 lit, vec4 shade) {
    if (much <= .001) return vec4(0.);
    vec2 q = vec2((at.x - slot.x - slot.y*(at.y - .14))*slot.z, at.y*abs(slot.z) + .035);                      // radians in the photograph; its lowest two degrees are left out
    vec4 n = noiseAt(vec3(q*live.z, live.x)); q += (n.gb - .5)*live.y*smoothstep(.02, .12, at.y);
    vec3 c = crispAt(t, vec2(.5 + q.x/1.91986, 1. - q.y/.436332)); float a, l;
    if (deck > .5) { l = c.g; a = slot.w > .005 ? 1. - smoothstep(-.10, .10, c.b + (c.g - .5)*.5 + (n.r - .5)*.3 - (1.35 - 1.5*slot.w)) : 1.; a *= smoothstep(0., .4, much*1.4 - c.b); }
    else { a = max(c.r - .03, 0.)/.97*smoothstep(0., .45, much*1.45 - (1. - c.b) + (n.r - .5)*.3*(1. - much)); l = c.g; float thick = smoothstep(.20, .95, c.b); l = mix(l, l*mix(1., .30, thick) + .25*(1. - thick), shade.a); }      // against a low sun: the light comes through where they are thin, the thick bodies are dark
    a *= lit.a; return vec4(mix(shade.rgb, lit.rgb, l)*a, a);
}
vec4 cloudsNow(vec2 px) {      // light (premultiplied) and coverage
    if (slotK.x + slotK.y <= .002) return vec4(0.);
    vec2 q = clamp((px - skyPart.xy)/skyPart.zw, vec2(.0011, .0015), vec2(.9989, .9985)); vec4 lit = texture(clearT, vec2(q.x*.5, .5 + q.y*.5)), shade = texture(clearT, vec2(.5 + q.x*.5, .5 + q.y*.5)); if (lit.a <= .001) return vec4(0.);
    float x = (px.x - 1920.)/cam.x; vec2 at = vec2(atan(x), atan((cam.z - px.y)/cam.x/sqrt(1. + x*x)));
    vec4 A = photoAt(cloudA, slotA, slotK.x, slotK.z, at, lit, shade), B = photoAt(cloudB, slotB, slotK.y, slotK.w, at, lit, shade); return live.w > .5 ? A + B*(1. - A.a) : B + A*(1. - B.a);
}
