.pragma library
.import "../gemensamt/himlen.js" as H
.import "../../settings/look.js" as K
// The light and weather of this minute, as numbers. Used by Light.qml only. Light is in lux and cd/m2 here; Light.qml multiplies by the exposure.
var L = K.look, R = Math.PI/180;
function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }
function mix(a, b, k) { return a + (b - a)*k; }
function smooth(a, b, x) { x = clamp((x - a)/(b - a), 0, 1); return x*x*(3 - 2*x); }
function table(xs, ys, x) { if (x <= xs[0]) return ys[0]; for (var i = 1; i < xs.length; i++) if (x <= xs[i]) return mix(ys[i - 1], ys[i], (x - xs[i - 1])/(xs[i] - xs[i - 1])); return ys[ys.length - 1]; }

// ---- sun and moon: unit vectors east, north, up, refraction included
function direction(what, d, P) {
    var a = H.hojd(H.geo(what, d), P), h = a[1];
    if (what === "manen") h -= .95*Math.cos(h*R);                                                   // seen from the ground, not from the middle of the Earth
    return bent(a[0], h);
}
function bent(az, h) {
    var b = Math.max(h, -1); h += 1.02/Math.tan((b + 10.3/(b + 5.11))*R)/60*clamp((h + 6)/5, 0, 1);      // the air bends the light; less and less below the horizon, so that no height is jumped over
    return {az: az, h: h, v: [Math.sin(az*R)*Math.cos(h*R), Math.cos(az*R)*Math.cos(h*R), Math.sin(h*R)]};
}
// Another town than Malmö. The harbour lies where it lies, and its houses are only made ready for the ways the sun takes over it. So the sun gets the way over Malmö that has a day exactly as long as the town's,
// and stands as far along it as over the town: it rises, stands highest and goes down when it does there, summer in the south and the nights of the tropics too. Where it does not rise or go down at all, it stands as far below or above the horizon at noon, or at midnight, as there.
function borrowed(d, ort) {
    var a = H.hojd(H.geo("solen", d), H.plats(d, ort.lat, ort.lon)), az = a[0]*R, h = a[1]*R, f = clamp(ort.lat, -85, 85)*R, F = L.place.lat*R, sin = Math.sin, cos = Math.cos, low = -.833*R;
    var dec = Math.asin(clamp(sin(f)*sin(h) + cos(f)*cos(h)*cos(az), -1, 1)), turn = Math.atan2(-sin(az)*cos(h), (sin(h) - sin(f)*sin(dec))/cos(f));      // the sun's own height over the equator, and its angle from noon
    var c = (sin(low) - sin(f)*sin(dec))/(cos(f)*cos(dec)), D;
    if (c >= 1) D = Math.asin(cos(f - dec)) - (Math.PI/2 - F);                                       // it never rises
    else if (c <= -1) D = Math.asin(-cos(f + dec)) + (Math.PI/2 - F);                                // it never goes down
    else { var q = cos(F)*c; D = Math.atan2(sin(F), q) - Math.acos(sin(low)/Math.sqrt(sin(F)*sin(F) + q*q)); }
    return bent(((Math.atan2(-cos(D)*sin(turn), sin(D)*cos(F) - cos(D)*cos(turn)*sin(F))/R) + 360) % 360, Math.asin(clamp(sin(F)*sin(D) + cos(F)*cos(D)*cos(turn), -1, 1))/R);
}
function heavens(ms, ort) {
    var d = H.dagar(ms), P = H.plats(d, L.place.lat, ort ? ort.lon : L.place.lon), sun = ort ? borrowed(d, ort) : direction("solen", d, P), moon = direction("manen", d, P), f = H.fas(d);
    var lit = .5 - .5*Math.cos(2*Math.PI*f), a = Math.abs(f - .5)*360;                               // phase angle, 0 = full
    return {sun: sun, moon: moon, phase: f, lit: lit, moonLux: L.light.moonLux*Math.pow(10, -.4*(.026*a + 4e-9*Math.pow(a, 4))), P: P};
}
// The same with the sun where a chosen great moment wants it (settings/wonders.js), swinging slowly; the moon is down
function staged(h, s, clock) {
    var sun = bent(s.at ? s.at[0] : s.sun[0] + L.place.heading - 224, (s.at ?? s.sun)[1] + s.sway[0]*Math.sin(clock/1000/s.sway[1]*2*Math.PI)); return Object.assign({}, h, {sun: sun, moon: {az: 20, h: -40, v: bent(20, -40).v}, moonLux: 0});
}
// What comes by itself. n: number of the day (or night), clear 0..1; each answers 0..1
function luck(n, salt, chance) { return smooth(1 - chance, 1 - chance*.35, noise(n*1.37 + salt)); }
// How much of the light from outside gets through the air to the ground in that direction (same air as shaders/hamnen/air.glsl)
function through(sinh, vis) {
    var RG = 6360000, RT = 6460000, r = RG + 25, out = [0, 0, 0], N = 32, total = 3.912/Math.max(vis, L.air.skyVisMin), ms = Math.max(2e-6, total - 13.558e-6)*.92*1.087;
    if (sinh < -.012) return [0, 0, 0];
    sinh = Math.max(sinh, .0005);
    var len = -r*sinh + Math.sqrt(r*r*(sinh*sinh - 1) + RT*RT), last = 0;
    for (var i = 0; i < N; i++) {
        var t = len*Math.pow((i + 1)/N, 2), m = (t + last)/2, dt = t - last, h = Math.sqrt(r*r + m*m + 2*r*sinh*m) - RG; last = t;
        var a = Math.exp(-h/8000), b = ms*Math.exp(-h/1200), o = Math.max(0, 1 - Math.abs(h - 25000)/15000);
        out[0] += (5.802e-6*a + b*.84 + 2.05e-6*o)*dt; out[1] += (13.558e-6*a + b + 1.66e-6*o)*dt; out[2] += (33.1e-6*a + b*1.24 + .10e-6*o)*dt;
    }
    return out.map(x => Math.exp(-x));
}

// ---- what the weather report means for the picture
function noise(n) { var x = Math.sin(n*127.1 + 11.7)*43758.5453; return x - Math.floor(x); }
// The day of the year as the trees know it (settings/look.js, seasons, is for Malmö): half a year later south of the equator, and always summer in the tropics
function dayOfYear(date, ort) { var lat = ort ? ort.lat : 55, y = (date.getTime() - new Date(date.getFullYear(), 0, 1).getTime())/864e5; return Math.abs(lat) < 23 ? 185 : lat < 0 ? (y + 182.5) % 365 : y; }
function weather(v, prov, ms) {                                                                      // v: lab.vader from the collector
    var c = clamp(prov.moln ?? v.moln ?? .3, 0, 1), rain = v.regn ?? 0, snow = v.sno ?? 0, wind = v.vind ?? 4, gust = Math.max(v.byar ?? wind*1.4, wind*1.12);
    if (prov.regn > 0 && !(rain > 0)) rain = prov.regn*3; if (prov.sno > 0 && !(snow > 0)) snow = prov.sno*2;
    var fog = clamp(prov.dimma ?? v.dimma ?? 0, 0, 1), A = L.air, C = L.clouds, vis = mix(A.visClear, A.visCloudy, c);
    if (v.sikt > 0) { vis = Math.min(v.sikt*1000, 60000); if (!(snow > 0) && prov.dimma === undefined) fog = Math.max(fog, smooth(1.6, .6, v.sikt)); }
    else { if (rain > 0) vis = 1/(1/vis + Math.pow(rain/4, .6)/A.visRain); if (snow > 0) vis = 1/(1/vis + Math.pow(snow, .7)/A.visSnow); }
    if (fog > .02 && !(v.sikt > 0)) vis = Math.min(vis, mix(A.visFogMax, A.visFogMin, Math.pow(fog, .35)));
    vis = Math.max(vis, mix(A.visLeast, A.visFogMin, fog));                                          // the picture never closes completely, whatever the report says
    var storm = smooth(10, 19, wind)*smooth(.45, .8, c), wet = rain > 0 ? smooth(0, .5, rain) : 0;
    if (rain > 0 || snow > 0) c = Math.max(c, .6 + .4*smooth(0, 1, rain + snow));
    var period = Math.floor(ms/10800000), k = ms/10800000 - period, high = noise(period)*(1 - k) + noise(period + 1)*k;
    return {
        cover: c, rain: 1 - Math.exp(-rain/2), snow: 1 - Math.exp(-snow/1.2), fog: fog, vis: vis, wind: wind, gust: gust, from: v.fran ?? 240, temp: v.temp ?? 8, storm: storm,
        cloudBase: mix(mix(mix(C.baseFew, C.baseMany, smooth(.3, .7, c)), C.baseCovered, smooth(.75, .97, c)), C.baseRain, Math.max(wet, storm*.8)),
        cloudThick: mix(mix(mix(C.thickFew, C.thickMany, smooth(.3, .7, c)), C.thickCovered, smooth(.75, .97, c)), C.thickStorm, storm),
        stratus: smooth(.80, .97, c)*(1 - .55*storm), cirrus: smooth(1 - C.cirrusShare, 1, high)*(1 - smooth(.55, .8, c))*smooth(.03, .2, c + .1),
        thunder: v.aska ?? 0
    };
}
function lux(h) { return Math.pow(10, table(L.light.sunHeight, L.light.logLux, h)); }
function exposure(h, az, w, moonlight) {                                                                 // one number for the whole picture, like a photographer who sets it by hand and never blinks. Fog is as grey as a covered sky
    var E = L.exposure, fog = smooth(.05, .45, w.fog), cover = Math.max(w.cover, fog*table([-2, 4, 12], [1, .68, .82], h)), c = Math.pow(cover, 2.5), clear = table(E.sunHeight, E.clearLog, h) - .43*Math.log(1 + moonlight*2.2), cloudy = Math.log10(table(E.sunHeight, E.cloudy, h)/(lux(h)*(1 - L.light.cloudDims*c) + moonlight*.5 + L.light.nightLux));
    return Math.pow(10, mix(clear, cloudy, smooth(.35, .95, cover)))*mix(1, E.storm, w.storm*smooth(-10, 0, h))*(1 - E.sunInView*smooth(75, 25, Math.abs(((az - L.place.heading)%360 + 540)%360 - 180))*smooth(-7, 1, h)*smooth(46, 24, h)*(1 - cover*cover));
}
// How many of the windows are lit, by kind. The windows have random numbers of their own, so they come on one by one as the share grows.
// Homes follow what was measured: awake and at home (settings/look.js, homes), and only when it is dark enough outside.
function free(date) {                                                                                    // Saturday, Sunday and the days Sweden has off
    var y = date.getFullYear(), m = date.getMonth() + 1, d = date.getDate(), w = date.getDay(); if (w % 6 === 0) return 1;
    if ([101, 106, 501, 606, 1224, 1225, 1226, 1231].indexOf(m*100 + d) >= 0 || (m === 6 && w === 5 && d >= 19 && d <= 25)) return 1;      // the last one: Midsummer Eve
    var a = y % 19, b = Math.floor(y/100), c = y % 100, h = (19*a + b - Math.floor(b/4) - Math.floor((b - Math.floor((b + 8)/25) + 1)/3) + 15) % 30, l = (32 + 2*(b % 4) + 2*Math.floor(c/4) - h - c % 4) % 7, k = h + l - 7*Math.floor((a + 11*h + 22*l)/451) + 114;
    var easter = new Date(y, Math.floor(k/31) - 1, k % 31 + 1, 12), off = Math.round((new Date(y, m - 1, d, 12) - easter)/864e5); return off === -2 || off === 1 || off === 39 ? 1 : 0;
}
function evening(date, light) {
    var T = L.town, x = date.getHours() + date.getMinutes()/60 + date.getSeconds()/3600, dark = 1 - smooth(Math.log10(T.windowsFullLux), Math.log10(T.windowsOnLux), Math.log10(light + 1e-6));
    var next = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1, 12), today = free(date), rest = mix(today, free(next), smooth(15, 18, x)), H = T.homes, at = x < H.hour[0] ? x + 24 : x;      // whether one may sleep tomorrow decides the evening
    var hours = H.hour.concat([H.hour[0] + 24]), day = c => table(hours, c.concat([c[0]]), at), home = mix(day(H.work), day(H.free), rest);
    var office = T.officeEvening*mix(1, .7, rest) + T.officeDay*(1 - today)*smooth(6.5, 8.5, x)*(1 - smooth(16, 19.5, x));
    return {home: T.homeMost*home*dark, office: office*dark, stairs: mix(T.stairsNight, T.stairs, smooth(5, 7, x)*(1 - smooth(22, 24, x)))*dark, shop: mix(T.shopNight, T.shopDay, smooth(6, 9, x)*(1 - smooth(20, 22.5, x)))*dark, tower: T.towerMost*home*dark,
            lamps: 1 - smooth(Math.log10(T.lampsFullLux), Math.log10(T.lampsOnLux), Math.log10(light + 1e-6))};
}

// ---- gusts: a field of wind over the ground, carried along by the wind. The same numbers as gust.glsl: g(p) from -1 to 1, mean 0; wind there = wind + (gust - wind)*g
function cell(i, j, s) { var h = Math.imul((i & 255) + (j & 255)*57 + s*131 + 1, 374761393); h ^= h >>> 13; h = Math.imul(h, 1274126177); h ^= h >>> 16; return (h & 65535)/65535; }
function value(x, y, s) { var i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j; a = a*a*a*(a*(a*6 - 15) + 10); b = b*b*b*(b*(b*6 - 15) + 10); return mix(mix(cell(i, j, s), cell(i + 1, j, s), a), mix(cell(i, j + 1, s), cell(i + 1, j + 1, s), a), b); }
function gustAt(x, y, to, drift) {
    var a = x*to[0] + y*to[1], b = -x*to[1] + y*to[0], G = L.sea.gustLengths, n = L.sea.gustNarrow;
    return clamp((.38*value(a/G[0] - drift[0], b/(G[0]*n), 0) + .34*value(a/G[1] - drift[1], b/(G[1]*n), 1) + .28*value(a/G[2] - drift[2], b/(G[2]*n), 2) - .5)*3.2, -1, 1);
}
function fetch(from) { var F = L.sea.fetch, x = (((from % 360) + 360) % 360)/45, i = Math.floor(x) % 8; return mix(F[i], F[(i + 1) % 8], x - Math.floor(x)); }
