// Reading the maps (tools/maps/kartor.cpp): colour as brightness in alpha + colour difference in r,g; or the compact ones (kompakt.sh), plain pictures. Sharp at the edge of a globe: several reads along the long axis of the pixel's footprint.
const float PI = 3.14159265;
bool platt(sampler2D s){ ivec2 z = textureSize(s, 0); return z.x*2 > z.y*3; }      // a compact map is 2:1; a .ktx is 4:3, its smaller copies below it
#ifdef RGB
vec3 farg(sampler2D s, vec4 t, float sk){ return t.rgb; }
#else
vec3 farg(sampler2D s, vec4 t, float sk){ if (platt(s)) return t.rgb; float Y = t.a, o = (t.r - .5)/sk, g = (t.g - .5)/sk; return max(vec3(Y + o - g, Y + g, Y - o - g), 0.); }
#endif
vec2 lutning(sampler2D s, vec4 t){ return platt(s) ? t.rg : t.ag; }               // a relief map: slope to the east, to the north, root coded
vec2 molnhav(sampler2D s, vec4 t){ return platt(s) ? t.rg : t.ar; }               // the clouds' map: clouds, sea
#ifdef RGB
vec2 stor(sampler2D s){ return vec2(textureSize(s, 0)); }
vec4 niv(sampler2D s, vec2 uv, float l){ return textureLod(s, uv, l); }
#else
vec2 stor(sampler2D s){ return vec2(textureSize(s, 0))*(platt(s) ? vec2(1.) : vec2(1., 2./3.)); }       // the smaller copies lie below the map in the same picture (kartor.cpp: Qt reads only one level of a compressed file)
vec4 niv1(sampler2D s, vec2 uv, float k){ vec2 T = vec2(textureSize(s, 0)), S = T*vec2(1., 2./3.), z = S*exp2(-k); return textureLod(s, (clamp(uv*z, vec2(.5), z - .5) + (k < .5 ? vec2(0.) : vec2(S.x*(1. - exp2(1. - k)), S.y)))/T, 0.); }
vec4 niv(sampler2D s, vec2 uv, float l){ if (platt(s)) return textureLod(s, uv, l); l = clamp(l, 0., 8.); float k = floor(l), f = l - k; return f < .02 ? niv1(s, uv, k) : mix(niv1(s, uv, k), niv1(s, uv, k + 1.), f); }
#endif
vec4 mjuk(sampler2D s, vec2 uv){                                              // Catmull-Rom, for when one map point is larger than a pixel
    vec2 sz = stor(s), q = uv*sz, m = floor(q - .5) + .5, f = q - m;
    vec2 w0 = f*(-.5 + f*(1. - .5*f)), w1 = 1. + f*f*(-2.5 + 1.5*f), w2 = f*(.5 + f*(2. - 1.5*f)), w3 = f*f*(-.5 + .5*f), w12 = w1 + w2;
    vec2 a = (m - 1.)/sz, b = (m + w2/w12)/sz, c = (m + 2.)/sz; vec4 r = vec4(0.); float W = 0.;
    #define L(U, V, w) { float k = (w); r += niv(s, vec2(fract(U), V), 0.)*k; W += k; }
    L(b.x, a.y, w12.x*w0.y) L(a.x, b.y, w0.x*w12.y) L(b.x, b.y, w12.x*w12.y) L(c.x, b.y, w3.x*w12.y) L(b.x, c.y, w12.x*w3.y)
    #undef L
    return clamp(r/W, 0., 1.);
}
vec4 las(sampler2D s, vec2 uv, vec2 gx, vec2 gy){
    vec2 sz = stor(s); float a = dot(gx*sz, gx*sz), b = dot(gy*sz, gy*sz); vec2 g = gx; if (a < b){ g = gy; float c = a; a = b; b = c; }
    a = sqrt(a); b = sqrt(b); uv.x = fract(uv.x);
    if (a < .8) return mjuk(s, uv);
    float n = clamp(ceil(a/max(b, 1.)), 1., 8.), l = log2(max(max(b, a/n), 1.)*.82); vec4 r = vec4(0.);
    for (float i = 0.; i < n; i++){ vec2 q = uv + g*((i + .5)/n - .5); r += niv(s, vec2(fract(q.x), clamp(q.y, 0., 1.)), l); }
    return r/n;
}
vec3 film(vec3 c){ c = max(c, 0.); c = (c*(2.51*c + .03))/(c*(2.43*c + .59) + .14); return pow(clamp(c, 0., 1.), vec3(1./2.2)); }      // light -> picture, the curve of film stock
vec3 korn(vec3 c, vec2 q){ return c + (h21(q) + h21(q + 71.3) - 1.)/255.; }                                                        // hides the steps between 8-bit tones
