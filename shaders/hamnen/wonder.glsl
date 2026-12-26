// The sky's great moments (Wonders.qml): a burning sunset, the northern lights, lightning, a rainbow. Everything is a function of the direction, so that the picture (wonder.frag) and the dome that lights the town (wonderdome.frag) have the same sky.
// Uniforms: cam, sunDir, time (s, wraps at 1800), kinds = (burning, sunbeams, northern lights, rainbow: 0..1 each), strike = (azimuth from the middle of the picture, height, strength, width: radians), strike2 the same, bowTo = the middle of the rainbow, moods = (how dark the sky goes behind beams, behind a bow, light of the bow, height of the northern lights). Samplers: cnoise, auroraT
const float TAU = 6.2831853;
vec4 nz(vec3 p) {      // the clouds' noise: repeats every 1 in all three
    float z = fract(p.z)*64. - .5, i = floor(z); vec2 l = fract(p.xy)*128. + 1.; float a = mod(i + 64., 64.), b = mod(i + 65., 64.);
    return mix(textureLod(cnoise, (vec2(mod(a, 8.), floor(a/8.))*130. + l)/1040., 0.), textureLod(cnoise, (vec2(mod(b, 8.), floor(b/8.))*130. + l)/1040., 0.), z - i);
}
float sideOf(vec3 d) { return mod(atan(d.x, d.y) - cam.y + 3.*3.14159265, TAU) - 3.14159265; }      // azimuth from the middle of the picture
// ---- the burning sunset: what colour the sky and the two sides of a cloud have, by the distance from the place where the sun goes down
float fromSun(vec3 d) { float a = acos(clamp(dot(normalize(d.xy + 1e-5), normalize(sunDir.xy + 1e-5)), -1., 1.)), e = max(d.z, 0.); return sqrt(a*a*.20 + e*e*2.4); }
vec3 ramp(float r, vec3 a, vec3 b, vec3 c, vec3 d, vec3 e) { return mix(mix(mix(mix(a, b, smoothstep(0., .10, r)), c, smoothstep(.08, .24, r)), d, smoothstep(.22, .46, r)), e, smoothstep(.45, .95, r)); }
vec3 fireSky(float r) { return ramp(r, vec3(2.10, 1.02, .26), vec3(1.55, .54, .12), vec3(.86, .25, .13), vec3(.30, .125, .20), vec3(.085, .085, .19)); }
vec3 fireLit(float r) { return ramp(r, vec3(2.30, .98, .20), vec3(1.95, .52, .09), vec3(1.55, .27, .075), vec3(.98, .15, .12), vec3(.36, .13, .22)); }
vec3 fireShade(float r) { return ramp(r, vec3(.62, .19, .07), vec3(.36, .095, .055), vec3(.17, .052, .055), vec3(.082, .040, .066), vec3(.050, .040, .080)); }
// ---- the northern lights: the curtains of aurora.frag where the picture is, elsewhere only their mean light, and everywhere the soft light between them
vec3 northern(vec3 d) {
    float x = sideOf(d), e = asin(clamp(d.z, 0., 1.)); vec2 q = (pxOf(d, cam) - part.xy)/part.zw; float inside_ = smoothstep(.62, .42, abs(x))*smoothstep(-.08, -.005, q.y);
    vec3 c = vec3(0.); if (inside_ > 0.) { for (int i = -3; i <= 3; i++) c += textureLod(auroraT, clamp(q + vec2(float(i)*.0021, 0.), .003, .997), 0.).rgb*(4. - abs(float(i)))/16.; c *= inside_; } vec3 soft = vec3(.004, .019, .010)*smoothstep(.0, .14, e)*(.25 + 1.1*nz(vec3(x*.3, e*.5, time/1800.*4.)).b);
    return (c + soft*(1. + 1.2*(1. - inside_)))*moods.w;
}
// ---- the bank of cloud before the sun that the beams fall out of: 0 none .. 1 thick
float bank(float x, float e) {
    float t = time/1800., sx = sideOf(sunDir), se = asin(clamp(sunDir.z, -1., 1.)); vec2 v = vec2((x - sx)/.46, (e - se - .012)/.105); vec4 a = nz(vec3(x*1.7 - t*6., e*3.6, t*9. + .21)), b = nz(vec3(x*5.3 - t*18., e*10. + (a.g - .5)*.4, t*16. + .47)), c = nz(vec3(x*15. - t*54., e*27. + (b.g - .5)*.5, t*30. + .77));
    return smoothstep(.02, .30, a.b*.50 + b.b*.34 + c.b*.16 - .50 + .42*exp(-dot(v, v)) - .10*smoothstep(1., 2.6, length(v)));
}
// ---- lightning inside the clouds
float glowing(vec3 d, vec4 s) { if (s.z <= .001) return 0.; float x = sideOf(d) - s.x, y = asin(clamp(d.z, -1., 1.)) - s.y; float n = nz(vec3(x*2.1 + s.x*3., y*2.8, s.w*7.)).b; x += (n - .5)*s.w*1.3; y += (n - .5)*s.w*.9; return s.z*(exp(-(x*x + y*y*3.2)/(s.w*s.w))*(.45 + 1.3*n) + .17*exp(-abs(x)*1.1)); }
const vec3 BOLT = vec3(.80, .86, 1.28);
// ---- the rainbow: 42 degrees round the point straight opposite the sun, the second 51, with its colours the other way round; between them the sky is darker, inside the first lighter
vec3 hues(float t) {      // t: 0 violet .. 1 red; the sun is half a degree wide, so the colours run into each other
    float r = smoothstep(.42, .74, t)*smoothstep(1.22, .92, t) + .34*exp(-pow((t - .04)/.13, 2.)), g = smoothstep(.12, .44, t)*smoothstep(.93, .60, t), b = smoothstep(-.12, .14, t)*smoothstep(.56, .28, t); return vec3(r, .80*g, .95*b);
}
vec4 bow(vec3 d) {      // light, and how much of the sky behind is left
    float a = degrees(acos(clamp(dot(d, bowTo), -1., 1.))), one = (a - 40.45)/1.85, two = (53.5 - a)/3.1, k = smoothstep(.26, .62, nz(vec3(sideOf(d)*.7 + .2, d.z*1.1, time/1800.*8.)).b)*.75 + .45;
    vec3 c = hues(one)*k + hues(two)*.26*k + vec3(.10, .10, .095)*smoothstep(41., 38., a)*(.35 + .65*smoothstep(20., 40., a));
    return vec4(c*moods.z, 1. - .20*smoothstep(42.2, 43.2, a)*smoothstep(51.2, 49., a));
}
