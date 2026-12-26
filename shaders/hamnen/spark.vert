#version 440
// Fireworks: one shell. Every star is a strip of its own (a GridMesh of 4n-1 x 10 cells: four columns a star; the outer two are single points, so that the cell between two stars is a line, and the thin fans they make with a curved strip lie outside the light) along the way it has flown: the last row is the star, the first where it was a moment ago. Before the burst (at.w < 0) a few of them are the comet that climbs.
layout(location=0) in vec4 qt_Vertex; layout(location=1) in vec2 qt_MultiTexCoord0; layout(location=0) out vec4 light_; layout(location=1) out vec4 where_; layout(location=2) out vec4 tail_;
layout(std140, binding=0) uniform buf { mat4 qt_Matrix; float qt_Opacity; float n; float wind; float open; vec4 place; vec4 at; vec4 make; vec4 form; vec4 colA; vec4 colB; vec4 rTown; };
// at: x, y of the burst and its radius (pixels of the frame), s since.  make: tail s, gravity px/s2, life s, drag 1/s.  form: half width px, kind, share of glitter in the tail, seed.  colA.w: x of the ground it left, colB.w: s it climbs.  open: how long the shutter is, s
// kind: 0 chrysanthemum with a heart, 1 peony that changes colour, 2 crown of gold that hangs to the ground, 3 ring, 4 palm, 5 crackling, 6 strobe, 7 stars that split in four, 8 a fan of comets from the ground
vec3 hash3(float i, float s) { vec3 p = fract(vec3(i, i, i)*vec3(.1031, .1030, .0973) + s*vec3(.317, .571, .829)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx)*p.zyx); }
vec2 fly(vec3 d, float speed, float t) { float k = make.w, g = 1. - exp(-k*t); return at.xy + d.xz*vec2(1., -1.)*at.z*speed*g*1.06 + vec2(wind*(t - g/k), make.y*(t/k - g/(k*k))); }
vec3 dirOf(float fk, int k, int kind, vec3 h, out float sp) {
    float z = 1. - 2.*(fk + .5)/n, phi = fk*2.39996 + form.w; vec3 d = normalize(vec3(sqrt(1. - z*z)*vec2(cos(phi), sin(phi)), z) + (h - .5)*.26); sp = .88 + .20*h.x*h.y; float lean = form.w*.7;
    if (kind == 0 && k%4 == 0) sp *= .50;
    if (kind == 3) { float e = fk/n*6.2831853*2., tilt = .30 + .9*fract(form.w*.37); vec3 r = vec3(cos(e), sin(e)*sin(tilt), sin(e)*cos(tilt)); if (k%3 == 0) { sp = .48 + .06*h.x; } else { d = normalize(vec3(r.x*cos(lean) - r.z*sin(lean), r.y, r.x*sin(lean) + r.z*cos(lean)) + (h - .5)*.035); sp = 1.; } }
    if (kind == 4) { float arm = floor(fk/15.); vec3 r = hash3(arm + 60., form.w); float az = arm*2.39996 + r.z, up = min(-.35 + 1.32*r.x, .97); d = normalize(vec3(vec2(cos(az), sin(az))*sqrt(1. - up*up), up) + (h - .5)*.075); sp = .78 + .34*r.y - .16*h.y; }
    if (kind == 8) { float arm = floor(fk/26.), many = floor(n/26.), a = ((arm + .5)/many - .5)*1.25 + (h.x - .5)*.03; d = vec3(sin(a), 0., cos(a)); sp = 1. - .05*abs(a) - .30*h.y*h.y; }
    return d;
}
void main() {
    int i = int(qt_MultiTexCoord0.x*(4.*n - 1.) + .5), k = i/4, c = i - 4*k, kind = int(form.y + .5); float row = qt_MultiTexCoord0.y, fk = float(k), t = at.w, w = form.x; float side = c < 2 ? -1. : 1.; if (c == 0) row = 0.; if (c == 3) row = 1.;
    vec3 h = hash3(fk + 1., form.w), g = hash3(fk + 301., form.w + 2.); gl_Position = vec4(2., 2., 2., 1.); light_ = vec4(0.); where_ = vec4(0.); tail_ = vec4(0.);
    vec2 a, b; float power, len, glit = form.z, burst = 0.; vec3 col;
    float pad = 2.6*w, s = clamp((row*10. - 1.)/8., 0., 1.);                         // the first and the last row are the rounded ends
    if (t < 0.) {
        if (k > 0 || kind == 8) return; len = .42; float u = clamp((-t + len*(1. - s))/colB.w, 0., 1.), u2 = u + .012; vec2 from = vec2(colA.w, 1452.); a = mix(at.xy, from, u*u) + vec2(3.*sin(u*31.), 0.)*u; b = mix(at.xy, from, u2*u2) + vec2(3.*sin(u2*31.), 0.)*u2; power = .85*smoothstep(0., .22, -t); col = vec3(1., .70, .36); w *= .9; glit = .85;
    } else {
        float sp; vec3 d = dirOf(fk, k, kind, h, sp); float life = make.z*(.76 + .36*h.y*(.5 + .5*g.x)), x = t/life; if (x > 1.) return;
        len = max(make.x*(.7 + .5*h.z), open); if (kind == 6 && t > .45) len = 0.; if (kind == 5 && x > .5) len = 0.; float then = max(0., t - len*(1. - s)); a = fly(d, sp, then); b = fly(d, sp, max(0., then - .012)); if (then < .004) b = a - d.xz*vec2(1., -1.);
        power = (1. - x*x*x*x)*(1.05 + 2.2*exp(-t*8.)); col = mix(colA.rgb, colB.rgb, kind == 0 && k%4 == 0 || kind == 3 && k%3 == 0 ? 1. : kind == 1 || kind == 5 ? smoothstep(.40, .50, x + (h.z - .5)*.07) : 0.); col = mix(col, vec3(1., .95, .88), exp(-t*9.)); col = mix(col, col*vec3(1., .50, .28), smoothstep(.72, 1., x)*.75);
        if (kind == 2) power *= 1.15 - .5*x; if (kind == 4) power *= .75;
        if (kind == 5 && x > .50) { float own = .50 + .42*g.x, q = (x - own)*life; power *= smoothstep(own + .02, own, x); if (q > 0.) { float f = floor(q*26.); vec3 r = hash3(fk + f*7., form.w + 9.); a += (r.xy - .5)*(26. + 60.*q); b = a - vec2(1., 0.); power = q < .40 ? step(.42, r.z)*2.6 : 0.; col = vec3(1., .94, .80); burst = 1.; len = 0.; } }
        if (kind == 6) { float per = .15 + .13*g.x, ph = fract(t/per + g.y*7.), on = smoothstep(.0, .04, ph)*smoothstep(.30, .16, ph)*smoothstep(.10, .22, t/make.z + .06*g.z); power = power*exp(-t*5.) + on*4.2*(1. - x*x*x); col = mix(col, colB.rgb, smoothstep(.0, .2, t)); burst = on > .02 ? 1. : 0.; if (t > .7 && on < .02) return; w *= 1.15; }
        if (kind == 7) { float ts = .46 + .06*hash3(floor(fk/4.), form.w).x, gr = floor(fk/4.); vec3 hh = hash3(gr + 1., form.w); float s7; vec3 dd = dirOf(gr*4., int(gr)*4, 0, hh, s7); s7 = .72; vec2 o = vec2(k%4 == 0 || k%4 == 3 ? 1. : -1., k%4 < 2 ? 1. : -1.); float turn = hh.z*3.; o = vec2(o.x*cos(turn) - o.y*sin(turn), o.x*sin(turn) + o.y*cos(turn));
            float q = max(0., then - ts), q2 = max(0., then - .012 - ts), kq = 3.2; a = fly(dd, s7, then) + o*at.z*.30*(1. - exp(-kq*q)); b = fly(dd, s7, max(0., then - .012)) + o*at.z*.30*(1. - exp(-kq*q2)); if (t < ts && k%4 != 0) return; power = (t < ts ? 1.0 : (1. - x*x*x)*(.8 + 1.8*exp(-(t - ts)*10.))); }
        if (kind == 8) { power *= .8; }
    }
    vec2 u = a - b; float L = length(u); u = L > .001 ? u/L : vec2(0., -1.); vec2 e = u*(row < .05 ? -pad : row > .95 ? pad : 0.), nn = vec2(-u.y, u.x), p = a + e + nn*pad*side;
    light_ = vec4(col, power); where_ = vec4(p, side*(c == 0 || c == 3 ? 900. : 2.6), row < .05 ? -2.6 : row > .95 ? 2.6 : 0.); tail_ = vec4(s, glit, t - len*(1. - s), burst + 2.*fk); gl_Position = qt_Matrix*vec4(p*place.x + place.yz, 0., 1.);
}
