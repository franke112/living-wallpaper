.pragma library
// Where everything is right now. Planets: JPL's approximate elements 1800-2050 (ssd.jpl.nasa.gov/planets/approx_pos.html, Table 1), Moon: the largest terms
// of Meeus ch. 47, axes and rotation: IAU WGCCRE 2015. Checked against JPL Horizons by prov-himlen.mjs. Vectors are [x,y,z]; ecliptic or equator of J2000.
var R = Math.PI/180;
var ELEM = {
  merkurius: [0.38709927, 0.20563593, 7.00497902, 252.25032350, 77.45779628, 48.33076593, 0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081],
  venus:     [0.72333566, 0.00677672, 3.39467605, 181.97909950, 131.60246718, 76.67984255, 0.00000390, -0.00004107, -0.00078890, 58517.81538729, 0.00268329, -0.27769418],
  jorden:    [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0.0, 0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0.0],
  mars:      [1.52371034, 0.09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891, 0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343],
  jupiter:   [5.20288700, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, -0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106],
  saturnus:  [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, -0.00125060, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794],
  uranus:    [19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.95427630, 74.01692503, -0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589],
  neptunus:  [30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574, 0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.00508664]
};
// r = equatorial radius km, f = flattening, tag = length of a day in hours, karta: colour map and its strength (tools/maps/bygg-kartor.sh)
var KROPP = {
  solen:     {namn: "Solen", r: 695700, f: 0},
  merkurius: {namn: "Merkurius", r: 2439.7, f: 0,      ord: 1, magn: 0},
  venus:     {namn: "Venus",     r: 6051.8, f: 0,      ord: 2},
  jorden:    {namn: "Jorden",    r: 6378.1, f: .00335, ord: 3},
  manen:     {namn: "Månen",     r: 1737.4, f: 0},
  mars:      {namn: "Mars",      r: 3396.2, f: .00589, ord: 4},
  jupiter:   {namn: "Jupiter",   r: 71492,  f: .06487, ord: 5},
  saturnus:  {namn: "Saturnus",  r: 60268,  f: .09796, ord: 6},
  uranus:    {namn: "Uranus",    r: 25559,  f: .0229,  ord: 7},
  neptunus:  {namn: "Neptunus",  r: 24764,  f: .0171,  ord: 8},
  io: {namn: "Io", r: 1821.6, f: 0}, europa: {namn: "Europa", r: 1560.8, f: 0}, ganymede: {namn: "Ganymedes", r: 2631.2, f: 0}, callisto: {namn: "Callisto", r: 2410.3, f: 0}
};
var PLANETER = ["merkurius", "venus", "jorden", "mars", "jupiter", "saturnus", "uranus", "neptunus"];
var AU = 149597870.7;

function dagar(ms) { return ms/86400000 + 2440587.5 - 2451545.0; }                // days from J2000 (UT); the planets get 69 s more (TT)
function mul(a, k) { return [a[0]*k, a[1]*k, a[2]*k]; }
function plus(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
function minus(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function dot(a, b) { return a[0]*b[0] + a[1]*b[1] + a[2]*b[2]; }
function kors(a, b) { return [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]]; }
function len(a) { return Math.sqrt(dot(a, a)); }
function norm(a) { return mul(a, 1/len(a)); }
function mix(a, b, k) { return a.map((x, i) => x + (b[i] - x)*k); }
function rad(v) { return [Math.atan2(v[1], v[0]), Math.asin(v[2]/len(v))]; }       // longitude, latitude
function vek(lon, lat) { return [Math.cos(lat)*Math.cos(lon), Math.cos(lat)*Math.sin(lon), Math.sin(lat)]; }
var EPS = 23.43928*R;
function ekv(v) { var c = Math.cos(EPS), s = Math.sin(EPS); return [v[0], v[1]*c - v[2]*s, v[1]*s + v[2]*c]; }      // ecliptic -> equator
function ekl(v) { var c = Math.cos(EPS), s = Math.sin(EPS); return [v[0], v[1]*c + v[2]*s, -v[1]*s + v[2]*c]; }

function bana(p, d) {                                                              // the ellipse of this century: semi-axis, eccentricity, and the frame of the orbit
    var e = ELEM[p], T = d/36525, g = k => e[k] + e[k + 6]*T, i = g(2)*R, w = (g(4) - g(5))*R, O = g(5)*R;
    var cw = Math.cos(w), sw = Math.sin(w), cO = Math.cos(O), sO = Math.sin(O), ci = Math.cos(i), si = Math.sin(i);
    return {a: g(0), e: g(1), M: (g(3) - g(4))*R, P: [cw*cO - sw*sO*ci, cw*sO + sw*cO*ci, sw*si], Q: [-sw*cO - cw*sO*ci, -sw*sO + cw*cO*ci, cw*si]};
}
function helio(p, d) {                                                             // from the Sun, AU, ecliptic
    var b = bana(p, d + 69/86400), M = b.M % (2*Math.PI), E = M + b.e*Math.sin(M);
    for (var k = 0; k < 8; k++) E -= (E - b.e*Math.sin(E) - M)/(1 - b.e*Math.cos(E));
    return plus(mul(b.P, b.a*(Math.cos(E) - b.e)), mul(b.Q, b.a*Math.sqrt(1 - b.e*b.e)*Math.sin(E)));
}
function manen(d) {                                                                // from the Earth, AU, ecliptic of J2000
    var T = (d + 69/86400)/36525, L = 218.3164477 + 481267.88123421*T, D = (297.8501921 + 445267.1114034*T)*R, M = (357.5291092 + 35999.0502909*T)*R, m = (134.9633964 + 477198.8675055*T)*R, F = (93.2720950 + 483202.0175233*T)*R;
    var s = Math.sin, c = Math.cos;
    var lon = L + 6.288774*s(m) + 1.274027*s(2*D - m) + .658314*s(2*D) + .213618*s(2*m) - .185116*s(M) - .114332*s(2*F) + .058793*s(2*D - 2*m) + .057066*s(2*D - M - m) + .053322*s(2*D + m) + .045758*s(2*D - M)
        - .040923*s(M - m) - .034720*s(D) - .030383*s(M + m) + .015327*s(2*D - 2*F) - .012528*s(m + 2*F) + .010980*s(m - 2*F) + .010675*s(4*D - m) + .010034*s(3*m) + .008548*s(4*D - 2*m);
    var lat = 5.128122*s(F) + .280602*s(m + F) + .277693*s(m - F) + .173237*s(2*D - F) + .055413*s(2*D - m + F) + .046271*s(2*D - m - F) + .032573*s(2*D + F) + .017198*s(2*m + F) + .009266*s(2*D + m - F) + .008822*s(2*m - F);
    var r = 385000.56 - 20905.355*c(m) - 3699.111*c(2*D - m) - 2955.968*c(2*D) - 569.925*c(2*m) + 246.158*c(2*D - 2*m) - 204.586*c(2*D - M) - 170.733*c(2*D + m) - 152.138*c(2*D - M - m);
    return mul(vek((lon - 1.396971*T)*R, lat*R), r/AU);                             // minus the precession since 2000
}
function axel(p, d) {                                                              // the body's own axes (x = its zero meridian, z = north pole) in the equator frame
    var T = d/36525, A, D, W;
    if (p === "merkurius") { A = 281.0103 - .0328*T; D = 61.4155 - .0049*T; W = 329.5988 + 6.1385108*d; }
    else if (p === "venus") { A = 272.76; D = 67.16; W = 160.20 - 1.4813688*d; }
    else if (p === "jorden") { A = -.641*T; D = 90 - .557*T; W = 190.147 + 360.9856235*d; }
    else if (p === "mars") { A = 317.269202 - .10927547*T; D = 54.432516 - .05827105*T; W = 176.049863 + 350.891982443297*d; }
    else if (p === "jupiter") { A = 268.056595 - .006499*T; D = 64.495303 + .002413*T; W = 284.95 + 870.5360000*d; }
    else if (p === "saturnus") { A = 40.589 - .036*T; D = 83.537 - .004*T; W = 38.90 + 810.7939024*d; }
    else if (p === "uranus") { A = 257.311; D = -15.175; W = 203.81 - 501.1600928*d; }
    else if (p === "neptunus") { var N = (357.85 + 52.316*T)*R; A = 299.36 + .70*Math.sin(N); D = 43.46 - .51*Math.cos(N); W = 249.978 + 541.1397757*d - .48*Math.sin(N); }
    else if (p === "manen") { var e1 = (125.045 - .0529921*d)*R, e2 = (250.089 - .1059842*d)*R, e3 = (260.008 + 13.0120009*d)*R, e4 = (176.625 + 13.3407154*d)*R;
        A = 269.9949 + .0031*T - 3.8787*Math.sin(e1) - .1204*Math.sin(e2) + .0700*Math.sin(e3); D = 66.5392 + .0130*T + 1.5419*Math.cos(e1) + .0239*Math.cos(e2) - .0278*Math.cos(e3);
        W = 38.3213 + 13.17635815*d + 3.5610*Math.sin(e1) + .1208*Math.sin(e2) - .0642*Math.sin(e3) + .0158*Math.sin(e4); }
    else { A = 286.13; D = 63.87; W = 84.176 + 14.1844*d; }
    A *= R; D *= R; W = (W % 360)*R;
    var z = vek(A, D), n = [-Math.sin(A), Math.cos(A), 0], m = kors(z, n);          // n = where the body's equator rises through ours
    return {x: plus(mul(n, Math.cos(W)), mul(m, Math.sin(W))), y: plus(mul(n, -Math.sin(W)), mul(m, Math.cos(W))), z: z};
}
function iram(v, A) { return [dot(v, A.x), dot(v, A.y), dot(v, A.z)]; }             // a direction as the body sees it
function siderisk(d, lon) { return ((280.46061837 + 360.98564736629*d + lon) % 360)*R; }
// Rows of the matrix that turns an equator vector into east, north, up at a place. The precession since 2000 (0.4 degrees) is part of it.
function plats(d, lat, lon) {
    var h = siderisk(d, lon), f = lat*R, T = d/36525, z = .6406*T*R, t = .5567*T*R, o = [-Math.sin(h), Math.cos(h), 0], u = [Math.cos(f)*Math.cos(h), Math.cos(f)*Math.sin(h), Math.sin(f)], n = kors(u, o);
    var P = v => { var a = [v[0]*Math.cos(z) + v[1]*Math.sin(z), -v[0]*Math.sin(z) + v[1]*Math.cos(z), v[2]], b = [a[0]*Math.cos(t) + a[2]*Math.sin(t), a[1], -a[0]*Math.sin(t) + a[2]*Math.cos(t)]; return [b[0]*Math.cos(z) + b[1]*Math.sin(z), -b[0]*Math.sin(z) + b[1]*Math.cos(z), b[2]]; };
    return {o: P(o), n: P(n), u: P(u)};
}
function hojd(v, P) { var e = dot(v, P.o), n = dot(v, P.n), u = dot(v, P.u)/len(v); return [Math.atan2(e, n)/R, Math.asin(u)/R]; }     // azimuth (0 = north, 90 = east), altitude
function geo(p, d) {                                                               // as seen from the Earth: equator, AU, light time included
    if (p === "manen") return ekv(manen(d));
    var j = helio("jorden", d); if (p === "solen") return ekv(mul(j, -1));
    var v = minus(helio(p, d), j); return ekv(minus(helio(p, d - len(v)*.0057755), j));
}
function fas(d) { var s = rad(ekl(geo("solen", d)))[0], m = rad(manen(d))[0]; return (((m - s)/(2*Math.PI)) % 1 + 1) % 1; }           // 0 new, .5 full
// ---- how the bodies are drawn. karta/hojd/natt: files in ~/.local/share/hemmabild/bilder. skala: colour strength in the file (tools/maps/bygg-kartor.sh, must match).
var UTSEENDE = {
  merkurius: {sort: "sten", karta: "merkurius", hojd: "merkurius-relief", skala: 8,   relief: 1.7, lager: 0,   luft: [0, 0, 0],        ton: [1.32, 1.22, 1.10], matt: .9,  expo: 1.35},
  venus:     {sort: "gas",  karta: "venus",                               skala: 2.2, lager: 1.3, luft: [1.0, .90, .68],  ton: [1.02, .98, .92],   matt: .8,  expo: 1.0,  flode: .010, disig: 0},
  jorden:    {sort: "jord", karta: "jorden", hojd: "moln", natt: "natt",  skala: 2,   lager: 1,   luft: [.3, .5, 1],      ton: [1, 1, 1],          matt: 1.12, expo: 1.25},
  manen:     {sort: "sten", karta: "manen", hojd: "manen-relief",         skala: 8,   relief: 1.25, lager: 0,  luft: [0, 0, 0],        ton: [1.12, 1.08, 1.02], matt: .9,  expo: 1.30},
  mars:      {sort: "sten", karta: "mars", hojd: "mars-relief",           skala: 1.3, relief: 1.9, lager: .62, luft: [.86, .66, .48],  ton: [1.02, 1.02, .82],  matt: .72, expo: 1.22},
  jupiter:   {sort: "gas",  karta: "jupiter",                             skala: 2.2, lager: .35, luft: [.80, .74, .66],  ton: [1.05, 1.0, .93],   matt: 1.04, expo: .82, flode: .0045, disig: 0},
  saturnus:  {sort: "ring", karta: "saturnus", hojd: "ringar",            skala: 3,   lager: .4,  luft: [.80, .72, .52],  ton: [1.06, 1.02, .94],  matt: 1.0, expo: .98},
  uranus:    {sort: "gas",  karta: "uranus",                              skala: 0,   lager: 1.2, luft: [.52, .80, .86],  ton: [.86, 1.0, 1.02],   matt: .85, expo: 1.05, flode: 0,    disig: .7},
  neptunus:  {sort: "gas",  karta: "neptunus",                            skala: 0,   lager: 1.0, luft: [.34, .58, .92],  ton: [1.05, 1.02, .92],  matt: .82, expo: 1.15, flode: 0,    disig: 1.2}
};
function kamera(fram, upp) { var f = norm(fram), h = norm(kors(f, upp)); return {h: h, u: kors(h, f), f: f}; }
function rulla(K, a) { var c = Math.cos(a), s = Math.sin(a); return {h: plus(mul(K.h, c), mul(K.u, s)), u: plus(mul(K.u, c), mul(K.h, -s)), f: K.f}; }
function vridaxel(A, a) { var c = Math.cos(a), s = Math.sin(a); return {x: plus(mul(A.x, c), mul(A.y, s)), y: plus(mul(A.y, c), mul(A.x, -s)), z: A.z}; }
function lugnt(x) { x = Math.max(0, Math.min(1, x)); return x*x*x*(x*(x*6 - 15) + 10); }
// ---- words
function avstand(au) { var km = au*AU; return km < 2e6 ? Math.round(km/1000).toLocaleString(Qt.locale("sv_SE"), "f", 0) + " 000 km" : Math.round(km/1e6).toLocaleString(Qt.locale("sv_SE"), "f", 0) + " miljoner km"; }
function ljustid(au) { var s = au*499.005; return s < 90 ? s.toFixed(1).replace(".", ",") + " sekunder" : s < 5400 ? Math.round(s/60) + " minuter" : Math.floor(s/3600) + " tim " + Math.round(s%3600/60) + " min"; }
