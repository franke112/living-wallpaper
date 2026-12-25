float h31(vec3 p){ p = fract(p*.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y)*p.z); }
float h21(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y)*q.z); }
float h11(float p){ p = fract(p*.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float vn(vec3 p){
    vec3 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6. - 15.) + 10.);
    return mix(mix(mix(h31(i), h31(i+vec3(1,0,0)), f.x), mix(h31(i+vec3(0,1,0)), h31(i+vec3(1,1,0)), f.x), f.y),
               mix(mix(h31(i+vec3(0,0,1)), h31(i+vec3(1,0,1)), f.x), mix(h31(i+vec3(0,1,1)), h31(i+vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p, int n){
    float s = 0., a = .5, t = 0.;
    for (int k = 0; k < n; k++){ s += a*vn(p); t += a; a *= .5; p = p*2.03 + vec3(17.1, 9.2, 5.7); }
    return s/t;
}
vec3 h33(vec3 p){ p = fract(p*vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx)*p.zyx); }
float gn(vec3 p){                                   // gradient noise, about -1..1: crisper than vn
    vec3 i = floor(p), f = fract(p), u = f*f*f*(f*(f*6. - 15.) + 10.);
    #define G(o) dot(h33(i + o)*2. - 1., f - o)
    return 1.35*mix(mix(mix(G(vec3(0,0,0)), G(vec3(1,0,0)), u.x), mix(G(vec3(0,1,0)), G(vec3(1,1,0)), u.x), u.y),
                    mix(mix(G(vec3(0,0,1)), G(vec3(1,0,1)), u.x), mix(G(vec3(0,1,1)), G(vec3(1,1,1)), u.x), u.y), u.z);
    #undef G
}
float fb(vec3 p, int n){ float s = 0., a = .55; for (int k = 0; k < n; k++){ s += a*gn(p); a *= .52; p = p.yzx*2.03 + vec3(17.1, 9.2, 5.7); } return s; }
float rid(vec3 p, int n){                           // ridges, 0..1
    float s = 0., a = .5, w = 1., t = 0.;
    for (int k = 0; k < n; k++){ float r = 1. - abs(gn(p)); r *= r; s += a*r*w; t += a; w = clamp(r*1.6, 0., 1.); a *= .52; p = p.zxy*2.07 + vec3(3.3, 11.9, 7.1); }
    return s/t;
}
mat2 vrid(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
