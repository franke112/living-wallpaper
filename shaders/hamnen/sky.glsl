#ifndef FIRST      // the steps towards the sun from a point in a cloud: the first in m, how the next ones grow, and how much detail the two nearest see
#define FIRST 45.
#define LONGER 1.9
#define NEAR .01
#endif
float cityAt(vec2 a) { return .12 + 1.45*pow(max(dot(normalize(a + 1e-5), vec2(-.087, -.996)), 0.), 4.); }      // the city lies behind the houses to the left; out over the sea it is dark
vec3 lidLamps(vec3 d) { return glow*vec3(1.22, .95, .66)*(.16 + exp(-max(d.z, 0.)*5.)*(.95*cityAt(d.xy) + .30*pow(max(dot(normalize(d.xy + 1e-5), vec2(-.966, .259)), 0.), 6.))); }      // the lamps of Malmö and Copenhagen on low clouds: a covered night is lighter than a clear one
// Clear sky + clouds for one direction. Uniforms: sunDir, moonDir, moonOn, sunTop, moonTop, vis, cloud, drift, age, cirrus, storm, grey, glow, glowUp, airglow, windTo, look (horizonLight, topLight, structure, cirrusHeight)
vec3 clearSky(vec3 d, bool disc) {
    vec3 c = oneLight(skyS, d, sunDir, disc);
    if (band.w > .001) {                                                                          // a low sun: the last band of the evening goes on down to the horizon in its own colour, the haze does not grey it
        float z = max(d.z, 0.), to = max(.5 + .5*dot(normalize(d.xy + 1e-5), normalize(sunDir.xy + 1e-5)), 0.), w = band.w*exp(-z/band.z)*pow(to, bandHue.w);
        c = mix(c, bandHue.rgb*dot(oneLight(skyS, vec3(d.xy, max(z, band.x)), sunDir, false), vec3(.2126, .7152, .0722))*band.y, w);
    }
    if (moonOn > .001) c += oneLight(skyM, d, moonDir, disc)*moonOn;
    float z = max(d.z, 0.); c *= mix(vec3(1.), vec3(1.02, 1.10, 1.17), exp(-z*8.)*smoothstep(.1, .35, sunDir.z)); c *= mix(vec3(1.), vec3(.72, 1.0, 1.24), smoothstep(.05, .38, z)*smoothstep(-.07, .0, sunDir.z)*smoothstep(.34, .10, sunDir.z));      // a low sun: the upper sky keeps its blue grey
    float dusk = smoothstep(.22, .08, sunDir.z), Y = dot(c, vec3(.2126, .7152, .0722)), top = mix(sunset.y, sunset.z, smoothstep(0., .06, z)), knee = .6*top;
    if (dusk > 0. && Y > knee) { float y = knee + (top - knee)*(1. - exp((knee - Y)/(top - knee))); c = mix(c, mix(c*y/Y, vec3(1.33, .95, .52)*y, sunset.w*(1. - y/Y)), dusk); }      // round a low sun: gold that rolls off softly, and no white hole in the haze over the land
    if (blueUp.w > .001) {                                                                        // the blue hour: the ozone colours all of the sky but the last band over the place where the sun went down
        float to = max(.5 + .5*dot(normalize(d.xy + 1e-5), normalize(sunDir.xy + 1e-5)), 0.), west = pow(to, blueLow.w)*exp(-z/blueBand.x);
        c *= mix(vec3(1.), mix(mix(blueLow.rgb, blueUp.rgb, smoothstep(0., .30, z)), vec3(1.), west), blueUp.w);
        c = mix(c, dot(c, vec3(.2126, .7152, .0722))*blueLow.rgb/dot(blueLow.rgb, vec3(.2126, .7152, .0722)), blueBand.y*(1. - west)*blueUp.w*exp(-z/blueBand.z));      // between the last band and the deep blue: pale blue, no olive
    }
    return c + airglow + mix(glowUp, glow*cityAt(d.xy), exp(-z*13.)) + glow*1.5*exp(-z*15.)*pow(max(dot(normalize(d.xy + 1e-5), vec2(-.966, .259)), 0.), 6.);                  // the night sky itself and the city's light in the haze
}
float shellAt(float s, float h) { float r = 7.43e6; return r*(sqrt(max(0., s*s + 2.*h/r)) - s); }   // distance to height h along a ray that leaves with sine s
vec3 cloudSun(float h) { vec3 s = trans(airT, h, sunDir.z)*sunTop; return mix(dot(s, vec3(.2126, .7152, .0722))*vec3(1.22, .97, .74), s, .30 + .70*smoothstep(.03, .22, sunDir.z)); }      // the last sun is gold on the clouds, not red spots
float lid(float z) { return mix(look.x*(1. - .20*storm), look.y*(1. - .66*storm), smoothstep(.10*storm, .34 + .02*storm, z)); }      // how light a complete cover is at height z; a storm is dark above and light at the horizon
vec3 stratusLight(vec3 d, float t) {                                                              // an even cover: lighter towards the horizon, soft large forms
    vec2 q = d.xy/max(length(d.xy), 1e-4)*t - drift; float z = max(d.z, 0.), lod = exp(-t/60000.);
    float a = n3(cnoise, vec3(q/32768., .5 + age)).b, b = n3(cnoise, vec3(q*vec2(1., 1.)/8192., .2 + age)).b, e = n3(cnoise, vec3(q/3000., .7 + age*2.)).a;
    float s = ((a - .5)*1.5 + (b - .5)*.9 + (e - .5)*.25*exp(-t/9000.))*lod;
    float k = look.z*(1. + 2.6*storm); vec3 lamps = lidLamps(d);      // the lamps of Malmö and Copenhagen on the low clouds
    return lamps + grey*lid(z)*(1. + clamp(s, -.6, .6)*2.*k);
}
vec4 cirrusAt(vec3 d) {
    float t = shellAt(max(d.z, 0.), look.w); vec2 q = d.xy/max(length(d.xy), 1e-4)*t - drift; vec2 w = normalize(windTo + vec2(.35, -.2)), l = vec2(dot(q, w), dot(q, vec2(-w.y, w.x)));
    // the pattern repeats only along the world's axes, so it is stretched by warping, not by turning
    vec3 a = n3(cnoise, vec3(q/32768., .31 + age)).rgb; vec2 o = w*(a.b - .5)*9000. + (a.r - .5)*2600.;
    float big = n3(cnoise, vec3((q + o)/32768., .77 + age)).b, f = 0., sum = 0.;
    for (int i = -3; i <= 3; i++) { vec4 n = n3(cnoise, vec3((q + o + w*float(i)*620.)/16384., .4 + age)); f += n.a*.6 + n.b*.4; sum += 1.; }
    f /= sum; float m = smoothstep(.70 - .20*cirrus, 1.06 - .12*cirrus, big*.75 + f*.48)*smoothstep(0., .25, cirrus);
    float c = dot(d, sunDir), dist = exp(-t/160000.);
    vec3 s = trans(airT, look.w, sunDir.z)*sunTop; s = mix(vec3(dot(s, vec3(.2126, .7152, .0722)))*vec3(.96, 1., 1.05), s, .22 + .30*smoothstep(.80, 1., c)); s = s*(.27*hg(c, .70) + .45/(4.*PI)*1.6) + clearSky(normalize(vec3(d.xy, .6)), false)*.75;
    float al = clamp(m*.36, 0., .6)*smoothstep(260000., 120000., t); return vec4(mix(clearSky(vec3(d.xy, max(d.z, .004)), false), s, dist)*al, al);
}
// the thin field of the evening and the night, seen in direction d. It lies at twice the base and moves twice as fast: then it moves over the picture just like the low clouds (drift.glsl).
vec4 veilAt(vec3 d, int n, float j, float ev) {
    float z = max(d.z, .0), t0 = shellAt(z, cloud.y*2.), t1 = shellAt(z, cloud.y*2. + thin.x), seen = smoothstep(125000., 55000., t0), c = cloud.x*ev; if (seen <= 0. || c < .02) return vec4(0.);
    vec2 dir = d.xy/max(length(d.xy), 1e-4); float dt = (t1 - t0)/float(n), T = 1., tm = 0., wm = 0.; vec3 S = vec3(0.);
    vec3 behind = clearSky(vec3(d.xy, max(d.z, .002)), false), up = (clearSky(vec3(0., 0., 1.), false) + clearSky(normalize(vec3(-sunDir.xy, .5)), false))*.5;
    float dark = smoothstep(-.14, -.20, sunDir.z), moonS = dark*moonOn; vec2 az = normalize(sunDir.xy + 1e-5); vec3 west = clearSky(normalize(vec3(az, .05)), false)*(1. - dark), sun = cloudSun(cloud.y*2. + thin.x*.5), moon = trans(airT, cloud.y*2., moonDir.z)*moonTop*moonOn;
    moon = mix(moon, dot(moon, vec3(.2126, .7152, .0722))*vec3(.84, 1., 1.22), .8);      // the eye sees moonlight as silver
    float rose = 1. + sunset.x*smoothstep(-.02, -.09, sunDir.z);
    sun = mix(dot(sun, vec3(.2126, .7152, .0722))*vec3(1.24, .97, .70), sun, .15 + .85*smoothstep(.02, .12, sunDir.z))*mix(.72, 1., smoothstep(.0, .10, sunDir.z));
    vec3 sdir = dark < .5 ? vec3(az, max(sunDir.z, .02)) : vec3(moonDir.xy, max(moonDir.z, .03)); float cs = dot(d, sunDir), cw = dot(dir, az), cm = dot(d, moonDir);
    float p1 = .75*hg(cs, .65) + .25*hg(cs, -.1), p2 = hg(cs, .3), pw = .30 + .70*pow(max(.5 + .5*cw, 0.), 3.), pm = .75*hg(cm, .7) + .25/(4.*PI);
    float against = smoothstep(back.z, back.w, cs)*smoothstep(-.005, .03, sunDir.z);                     // seen against a sun that is up: dark bodies, thin bright rims
    float soft = dark*nightC.z, fine = exp(-t0/30000.), dens = thin.y*mix(high.x, 1., smoothstep(high.y, high.z, ev)); vec2 lean = dir*(t1 - t0)*.8;                       // while the heaps are still there the field is only a veil: the sky is seen through it
    for (int i = 0; i < n; i++) {
        float h = (float(i) + j)/float(n), t = t0 + dt*(float(i) + j); vec3 p = vec3(dir*t - drift*2., h); float de = veil(cnoise, p, c, max(.02, fine), lean); de *= mix(1., de, soft); if (de <= .002) continue;
        float od = 0., st = 45.; vec3 q = p; for (int k = 0; k < 3; k++) { q += vec3(sdir.xy*st, sdir.z*st/thin.x); if (q.z > 1.) break; od += veil(cnoise, q, c, k == 0 ? .3 : 0., lean)*dens*st; st *= 2.3; }
        float over = de*dens*thin.x*(1.2 - h) + od*.5*dark, Tu = 1./(1. + .55*over);                                // how much of the sky's light comes down through the cloud above this point
        vec3 L = up*mix(.30, 1.15, Tu) + (behind*.20 + glow*thin.w*mix(1., nightC.y, dark)*(.15 + 1.15*de))*(1. - .75*Tu*h) + west*thin.z*rose*pw*(.25 + 1.0*exp(-od*.45))*(1.25 - .5*h) + sun*(p1*exp(-od) + .55*p2*exp(-od*.35) + .30/(4.*PI)*exp(-od*.1));
        L *= mix(1., mix(back.y, back.x, smoothstep(.06, .50, de + od*.12)), against);
        L += moon*thin2.x*mix(1., nightC.x, dark)*mix(.04, pm*exp(-od*nightC.w) + .05*exp(-od*.22), moonS);
        float a = exp(-de*dens*min(dt, 260.)); S += T*(1. - a)*L; tm += T*(1. - a)*t; wm += T*(1. - a); T *= a; if (T < .01) { T = 0.; break; }
    }
    float A = 1. - T; if (wm > 0.) { vec3 beta = BR + AN*max(2e-6, 3.912/vis - BR.y); float t = tm/wm, k = exp(-z*t/1800.); vec3 F = exp(-beta*t*k*.62); S = S*F + behind*(1. - F)*A; }
    return vec4(S, A)*seen;
}
// light and coverage (premultiplied) of all clouds in direction d; n = steps through the low layer (the thin field takes six tenths of them), j = 0..1 start
vec4 cloudsAt(vec3 d, int n, int ns, float j) {
    float z = max(d.z, 0.), ev = evening(); vec4 o = vec4(0.);
    float t0 = shellAt(z, cloud.y), t1 = shellAt(z, cloud.y + cloud.z); vec3 behind = mix(clearSky(vec3(d.xy, max(d.z, .002)), false), grey*lid(z), storm);
    vec3 beta = BR + AN*max(2e-6, 3.912/vis - BR.y); 
    float seen = smoothstep(62000., 24000., t0);                                                     // beyond this the haze has them
    if (cloud.w < .995 && cloud.x*(1. - ev) > .02 && seen > 0.) {
        vec2 dir = d.xy/max(length(d.xy), 1e-4); float dt = (t1 - t0)/float(n), T = 1.; vec3 S = vec3(0.); float tm = 0., wm = 0.; vec3 sd = sunDir; float c = dot(d, sd);
        vec3 sun = cloudSun(cloud.y + cloud.z*.6); sun = mix(dot(sun, vec3(.2126, .7152, .0722))*vec3(1.10, 1., .84), sun, .55 + .45*smoothstep(.04, .22, sd.z)); vec3 moon = trans(airT, cloud.y, moonDir.z)*moonTop*moonOn; vec3 up = (clearSky(vec3(0., 0., 1.), false) + clearSky(normalize(vec3(-sd.xy, .5)), false))*.55 + grey*.35*cloud.x;
        vec3 low = (behind*.55 + sun*max(sd.z, 0.)*.02 + glow*1.6);
        float ph1 = .75*hg(c, .62) + .25*hg(c, -.15), ph2 = .8*hg(c, .32) + .2*hg(c, -.1), ph3 = 1./(4.*PI), cm = dot(d, moonDir), pm = .7*hg(cm, .6) + .3/(4.*PI);
        for (int i = 0; i < n; i++) {
            float t = t0 + dt*(float(i) + j); vec3 p = vec3(dir*t - drift, (float(i) + j)/float(n)); float de = density(cnoise, p, max(.01, exp(-t/(7000.*(1. + 2.*crisp()))))); if (de <= 0.) continue;
            float sg = de*mix(.045, .028, cloud.x)*(1. + crisp()), od = 0., st = FIRST; vec3 q = p; vec3 sdir = normalize(mix(vec3(sd.xy, max(sd.z, .03)), vec3(0., 0., 1.), storm));
            for (int k = 0; k < ns; k++) { q += vec3(sdir.xy*st, sdir.z*st/cloud.z); od += density(cnoise, q, k < 2 ? NEAR : 0.)*mix(.045, .028, cloud.x)*st; st *= LONGER; }
            float h = p.z; vec3 L = sun*(ph1*exp(-od) + .55*ph2*exp(-od*.35) + .32*ph3*exp(-od*.10)) + moon*(pm*exp(-od*.5) + .3*ph3);
            L += mix(low, up, .25 + .75*h)*mix(1., .55, de)*mix(1., mix(.45, 1.35, exp(-od*.22)), smoothstep(.02, -.10, sunDir.z)); L = mix(L, grey*look.y*mix(.34, 1.02, exp(-od*.17))*mix(.88, 1.1, h), storm);      // in a storm: torn scud, dark under a lighter cover
            float a = exp(-sg*min(dt, 260.)); S += T*(1. - a)*L; tm += T*(1. - a)*t; wm += T*(1. - a); T *= a; if (T < .01) { T = 0.; break; }
        }
        float A = 1. - T; if (wm > 0.) { float t = tm/wm, k = exp(-z*t/1800.); vec3 F = exp(-beta*t*k*mix(.62, .34, storm)); S = S*F + behind*(1. - F)*A; }
        o = vec4(S, A)*seen;
    }
    if (ev > .02) o += veilAt(d, n*6/10, j, ev)*(1. - o.a);
    if (cirrus > .01) { vec4 c = cirrusAt(vec3(d.xy, z)); o += c*(1. - o.a); }
    if (cloud.w > .005 || storm > .005) { vec3 s = stratusLight(vec3(d.xy, z), t0), F = exp(-beta*t0*.12); s = mix(grey*mix(look.x, lid(z), storm), s, F); o = mix(o, vec4(s, 1.), cloud.w*(1. - storm)); o += vec4(s, 1.)*(1. - o.a)*storm; }
    return o;
}
