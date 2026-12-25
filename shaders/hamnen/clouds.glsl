// The clouds as a density in space: density() = the heaps of the day, veil() = the thin field that is left when the sun is low and at night. Needs uniforms: cloud = (cover, base m, thickness m, stratus), drift (m), age. q = position minus drift; everything repeats every 32768 m.
vec4 n3(sampler2D t, vec3 p) {
    float z = fract(p.z)*64. - .5, i = floor(z); vec2 l = fract(p.xy)*128. + 1.; float a = mod(i + 64., 64.), b = mod(i + 65., 64.);
    return mix(textureLod(t, (vec2(mod(a, 8.), floor(a/8.))*130. + l)/1040., 0.), textureLod(t, (vec2(mod(b, 8.), floor(b/8.))*130. + l)/1040., 0.), z - i);
}
// The heaps live on the warmth of the ground. When the sun goes down they dissolve, and a thin field twice as high is left: 0 day .. 1 evening and night. A complete cover and a storm stay as they are.
float evening() { return smoothstep(.16, .03, sunDir.z)*(1. - smoothstep(.72, .90, cloud.x))*(1. - storm); }
#ifdef RICH
float crisp() { float e = evening(); return max(RICH*.55*(1. - storm), high.w*smoothstep(0., .15, e))*(1. - smoothstep(.85, 1., e)); }
#else
float crisp() { float e = evening(); return high.w*smoothstep(0., .15, e)*(1. - smoothstep(.85, 1., e)); }      // the heaps' edges while they dissolve: as fine as the thin field's
#endif
float localCover(sampler2D t, vec2 q) {
    float n = n3(t, vec3(q/32768., .13 + age)).b, c = cloud.x*(1. - evening()), k = .75*(1. - smoothstep(.75, 1., c))*smoothstep(0., .12, c);
    return clamp(c + (n - .5)*k*1.6, 0., 1.);
}
float density(sampler2D t, vec3 p, float fine) {                      // p.z from 0 at the base to 1 at the top; fine: 0 = only the large forms, 1 = with the smallest
    if (p.z < 0. || p.z > 1.) return 0.;
    vec4 a = n3(t, vec3(p.xy/8192., p.z*cloud.z/5200. + age*2.)); vec2 w2 = a.gb - .5;               // bends the other sizes, so that no outline follows the noise's own squares
    float c = localCover(t, p.xy + w2*1500.); if (c < .02) return 0.;
    float many = smoothstep(.45, .8, c), s = a.r*.62 + n3(t, vec3((p.yx + w2*900.)/4096., p.z*cloud.z/3100. + age*3.)).r*.38;
    float top = mix(.45 + .55*c, 1., many), h = p.z/top; if (h > 1.) return 0.;
    float prof = smoothstep(0., .10, h)*mix(sqrt(max(0., 1. - h*h)), 1. - smoothstep(.6, 1., h), many);
    float lim = mix(.86, .30, pow(c, .75)), d = clamp((s*mix(.82, 1., prof)*step(.001, prof) - lim)/(1. - lim), 0., 1.)*prof;
    if (d <= 0. || fine <= 0.) return d;
    vec4 e = n3(t, vec3(p.xy/2048., p.z*cloud.z/1900. + age*4.)); float g = n3(t, vec3(p.yx/712.348, p.z*cloud.z/900. + age*8.)).g; if (fine > .05) g = mix(g, .55*g + .45*n3(t, vec3((p.xy + w2.yx*200.)/202.27, p.z*cloud.z/260. + age*16.)).g, fine);
    float w = (mix(e.a*.8 + .1, e.g, smoothstep(.05, .5, h))*.55 + g*.27)*mix(.62, .40, many);                                        // torn edges
    float cr = crisp(); if (cr > 0. && fine > .05) w = clamp(w + cr*.45*fine*(n3(t, vec3((p.yx + w2*260.)/409.6, p.z*cloud.z/480. + age*12.)).g - .52), 0., .9);
#ifdef RICH
    if (RICH > 0. && fine > .05) {                                    // All out: three sizes more, down to a few metres, each much weaker than the one before (more, and it looks like spray). A calmer underside, and calmer in the evening, when the edges are sharp already
        vec2 l = (e.gb - .5)*70.; float n1 = n3(t, vec3((p.xy + w2*200. - l)/140.0342, p.z*cloud.z/170. + age*20.)).g, n2 = n3(t, vec3((p.yx + w2*120. + l)/61.0205, p.z*cloud.z/75. + age*32.)).g, n4 = n3(t, vec3((p.xy + l.yx)/21.6863, p.z*cloud.z/28. + age*64.)).g;
        w = clamp(w + RICH*fine*mix(.3, 1., smoothstep(.05, .35, h))*((n1 - .5)*.32 + (n2 - .5)*.10 + (n4 - .5)*.03*fine)*(1. - .85*smoothstep(0., .25, evening())), 0., .92); }
#endif
    return smoothstep(0., mix(.32, .55, many)*(1. - cr), (d - w*(1. - d))/(1. - w));
}
// The thin field. p: m from the drifted origin, p.z 0..1 through the layer; c: cover; fine 0..1: the smallest wisps. Cells of 200-800 m in long rows, some thick, most of them so thin that the sky shows.
float veil(sampler2D t, vec3 p, float c, float fine, vec2 lean) {       // lean = how far the ray moves sideways through the field: the fine detail follows it, or it would be averaged away
    vec4 a = n3(t, vec3(p.xy/8192., .23 + age*2.)); vec2 w = a.gb - .5;
    float big = n3(t, vec3((p.yx + w*1400.)/32768., .41 + age)).b, F = smoothstep(.55 - .36*c, .74 - .36*c, big + (a.a - .5)*.35); if (F <= .001) return 0.;
    float z = p.z*thin.x, r1 = n3(t, vec3((p.xy + w*700.)/3276.8, z/2600. + age*4.)).r, r2 = n3(t, vec3((p.yx + w.yx*500.)/1724.632, z/1500. + age*6.)).r;
    float row = .5 + .5*sin(6.2831853*(dot(p.xy, vec2(28., -8.))/32768. + w.x*1.6 + w.y*.8)), s = r1*.50 + r2*.28 + row*.22;
    float lim = .98 - .66*F, h = p.z, d = (s*(1. - .55*h*h) - lim)/(1. - min(lim, .8)); d = clamp(d, 0., 1.)*smoothstep(0., .22, h)*(1. - smoothstep(.55, 1., h));
    if (d <= 0.) return 0.;
    if (fine > 0.) {
        vec2 u = n3(t, vec3(p.yx/2978.909, z/2100. + age*5.)).ba - .5, m = p.xy - lean*(p.z - .4); float e = smoothstep(.30, .70, n3(t, vec3((m + u*420.)/885.622, z/900. + age*9.)).a), g = n3(t, vec3((m.yx + u*160.)/289.982, z/420. + age*17.)).g, f = n3(t, vec3((m + u.yx*160.)/99.902, z/260. + age*31.)).g;
        float w3 = mix(e, 1. - (g*.62 + f*.38), .50*fine); w3 = clamp((w3 - .5)*1.35 + .5, 0., 1.); d = smoothstep(0., thin2.z, d - (1. - d)*w3*thin2.y)*mix(1.15, 1.15 - thin2.w, w3);      // torn edges, and holes and tufts inside
    }
    return d*mix(.16, 1., smoothstep(.36, .66, n3(t, vec3(p.xy/16384., .67 + age)).b + (r1 - .6)*.3));      // whole parts of the field are thinner than others
}
