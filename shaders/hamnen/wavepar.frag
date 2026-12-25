#version 440
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;
// Pass 5a: the waves of this moment, 97 x 3 numbers: x, y whole waves per tile, z amplitude m, w phase; the last column: x how high (m), y how steep, z how sharply bent (1/m) the tile is, standard deviations. Row = tile (311 m, 47 m, 9.7 m).
// Every wave keeps its place on the tile for ever; only its amplitude follows the wind (JONSWAP for the open water to windward). Frequencies: whole turns in 1800 s.
layout(std140, binding = 0) uniform buf { mat4 qt_Matrix; float qt_Opacity; float time; float wind; float fetch; vec2 windTo; vec4 tiles; vec4 rmin; vec4 rmax; float spread; };      // spread: 0..1, how much the short waves run in all directions
float h1(float n) { return fract(sin(n*12.9898 + 4.1)*43758.5453); }
vec4 wave(int i, int t) {
    float L = t == 0 ? tiles.x : t == 1 ? tiles.y : tiles.z, r0 = t == 0 ? rmin.x : t == 1 ? rmin.y : rmin.z, r1 = t == 0 ? rmax.x : t == 1 ? rmax.y : rmax.z;
    float id = float(i + t*96), f = (float(i) + h1(id))/96., r = r0*pow(r1/r0, f), a = float(i)*2.39996 + float(t)*1.3; vec2 n = floor(r*vec2(cos(a), sin(a)) + .5); if (dot(n, n) < .5) n = vec2(1., 0.);
    float rot = float(t)*.73, c = cos(rot), s = sin(rot); vec2 kw = 6.2831853/L*vec2(c*n.x - s*n.y, s*n.x + c*n.y); float k = length(kw), g = 9.81, w = sqrt(g*k);
    float U = max(wind, .4), al = .076*pow(U*U/(fetch*g), .22), wp = 22.*pow(g*g/(U*fetch), 1./3.), q = (w - wp)/((w < wp ? .07 : .09)*wp), S = al*g*g*pow(w, -5.)*exp(-1.25*pow(wp/w, 4.))*pow(3.3, exp(-.5*q*q));
    float ct = dot(kw/k, windTo), D = .85*.6366*max(ct, 0.)*max(ct, 0.) + .15*.159; if (ct < 0.) D *= .3; D = mix(D, (1. + ct)*.159, spread*smoothstep(1.05, 2.6, w/wp));      // short waves run in all directions
    float E = S*g/(2.*w)*D*k*log(r1/r0)*6.2831853/96., amp = sqrt(max(0., 2.*E)*min(-log(max(h1(id + 900.), .02)), 3.))*smoothstep(.5, 2.5, wind);      // some waves are stronger than others: no pattern
    float q0 = 6.2831853/1800., wq = floor(w/q0 + .5)*q0; return vec4(n, amp, mod(h1(id + 500.)*6.2831853 - wq*time, 6.2831853));
}
void main() {
    int i = int(qt_TexCoord0.x*97.), t = int(qt_TexCoord0.y*3.); if (i < 96) { fragColor = wave(i, t); return; }
    float L = t == 0 ? tiles.x : t == 1 ? tiles.y : tiles.z, a = 0., b = 0., e = 0.; for (int j = 0; j < 96; j++) { vec4 w = wave(j, t); float k = 6.2831853/L*length(w.xy); a += w.z*w.z*.5; b += w.z*w.z*k*k*.5; e += w.z*w.z*k*k*k*k*.5; } fragColor = vec4(sqrt(a), sqrt(b), sqrt(e), 1.);
}
